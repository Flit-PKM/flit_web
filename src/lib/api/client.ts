/**
 * API Client
 *
 * Robust HTTP client for communicating with the FastAPI backend.
 * Handles authentication, error recovery, and request/response processing.
 */

import type {
	AccessCodeActivateRequest,
	AccessCodeActivateResponse,
	ApiConfig,
	ApiResponse,
	RequestOptions,
	User,
	UserCreate,
	UserUpdate,
	AuthToken,
	GoogleIdTokenLogin,
	VerifySendResponse,
	PasswordResetRequestResponse,
	PasswordResetConfirm,
	PasswordResetConfirmResponse
} from '../types/auth';
import type { ConnectRequestCodeResponse, ConnectedApp } from '../types/connect';
import { normalizeConnectedAppList } from '../types/connect';
import type {
	SpaceFileListItem,
	SpaceFilePatch,
	SpaceFileRead,
	SpaceImportResult,
	SpaceLinksRead,
	SpaceRead,
	SpaceSearchHit,
	SpaceSuggestionRead,
	SpaceSuggestionResult,
	SpaceTagCount
} from '../types/space';
import type {
	BillingCompleteRequest,
	BillingCompleteResponse,
	CheckoutSessionRequest,
	CheckoutSessionResponse,
	CustomerPortalResponse,
	PlanDetailResponse,
	SubscriptionStatusResponse
} from '../types/billing';
import type { FeedbackCreate, FeedbackRead } from '../types/feedback';
import type { McpApiKey, McpApiKeyCreate, McpApiKeyCreated, McpConnection } from '../types/mcp';
import {
	normalizeMcpApiKey,
	normalizeMcpApiKeyList,
	normalizeMcpConnectionList
} from '../types/mcp';
import { handleApiError } from '$lib/utils/error-handler';

/** Format FastAPI `detail` (string, object, or validation array) for display. */
export function formatApiDetail(detail: unknown, fallback: string): string {
	if (detail == null) return fallback;
	if (typeof detail === 'string') return detail || fallback;
	if (Array.isArray(detail)) {
		const parts = detail.map((item) => {
			if (typeof item === 'string') return item;
			if (item && typeof item === 'object' && 'msg' in item) {
				return String((item as { msg: unknown }).msg);
			}
			return JSON.stringify(item);
		});
		const joined = parts.filter(Boolean).join('; ');
		return joined || fallback;
	}
	if (typeof detail === 'object') {
		try {
			return JSON.stringify(detail);
		} catch {
			return fallback;
		}
	}
	return String(detail);
}

/**
 * Build query string from params (omits undefined and empty string).
 * Returns the query string without leading "?" (e.g. "skip=0&limit=10").
 */
function buildQueryString(params: Record<string, string | number | boolean | undefined>): string {
	const searchParams = new URLSearchParams();
	for (const [key, value] of Object.entries(params)) {
		if (value !== undefined && value !== '') {
			searchParams.append(key, String(value));
		}
	}
	return searchParams.toString();
}

/**
 * Return path with optional query string (e.g. "/notes" or "/notes?search=foo").
 */
function endpointWithQuery(
	path: string,
	params: Record<string, string | number | boolean | undefined>
): string {
	const query = buildQueryString(params);
	return query ? `${path}?${query}` : path;
}

const RETRY_SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Server origin (no /api suffix): VITE_API_BASE_URL, else production core host, else localhost.
 */
function getServerOrigin(): string {
	const configured = import.meta.env.VITE_API_BASE_URL?.trim();
	if (configured) return configured.replace(/\/$/, '');
	if (import.meta.env.PROD) return 'https://core.flit-pkm.com';
	return 'http://localhost:8000';
}

/**
 * Resolve API base URL. Production defaults to https://core.flit-pkm.com.
 * Backend is mounted at /api, so all requests go to baseUrl + endpoint (e.g. /api/auth/login-json).
 */
function getApiBaseUrl(): string {
	return `${getServerOrigin()}/api`;
}

/** MCP HTTP endpoint for agents and tools (server origin + /mcp). */
export function getMcpServerUrl(): string {
	return `${getServerOrigin()}/mcp`;
}

export class ApiClient {
	private config: ApiConfig;
	private token: string | null = null;

	constructor(config: Partial<ApiConfig> = {}) {
		this.config = {
			baseUrl: getApiBaseUrl(),
			timeout: 10000, // 10 seconds
			retries: 3,
			retryDelay: 1000, // 1 second
			...config
		};
	}

	/**
	 * Set the authentication token for subsequent requests
	 */
	setToken(token: string | null): void {
		this.token = token;
	}

	/**
	 * Get the current authentication token
	 */
	getToken(): string | null {
		return this.token;
	}

	/**
	 * Clear the authentication token
	 */
	clearToken(): void {
		this.token = null;
	}

	/**
	 * Make an authenticated HTTP request
	 */
	private async request<T>(
		endpoint: string,
		options: RequestOptions = {}
	): Promise<ApiResponse<T>> {
		const url =
			endpoint.startsWith('http://') || endpoint.startsWith('https://')
				? endpoint
				: `${this.config.baseUrl}${endpoint}`;
		const isFormData = options.body instanceof FormData;
		const isRawText = typeof options.body === 'string';

		const headers: Record<string, string> = {
			...options.headers
		};

		if (!isFormData && !headers['Content-Type']) {
			headers['Content-Type'] = isRawText ? 'text/markdown; charset=utf-8' : 'application/json';
		}

		// Add authorization header if token is available
		if (this.token) {
			headers['Authorization'] = `Bearer ${this.token}`;
		}

		let body: BodyInit | null | undefined = options.body as BodyInit | null | undefined;
		if (options.body && typeof options.body === 'object' && !isFormData) {
			body = JSON.stringify(options.body);
		}

		if (isRawText) {
			body = options.body as string;
		}

		const config: RequestInit = {
			method: options.method || 'GET',
			headers,
			body
		};

		let lastError: Error = new Error('Request failed');

		const method = (options.method || 'GET').toUpperCase();
		const maxAttempts = RETRY_SAFE_METHODS.has(method) ? this.config.retries : 0;

		// Retry only for safe/idempotent methods by default.
		for (let attempt = 0; attempt <= maxAttempts; attempt++) {
			let timeoutId: ReturnType<typeof setTimeout> | null = null;
			try {
				const controller = new AbortController();
				timeoutId = setTimeout(() => controller.abort(), options.timeout || this.config.timeout);

				const response = await fetch(url, {
					...config,
					signal: controller.signal
				});

				// Handle authentication errors
				if (response.status === 401) {
					this.clearToken();
					if (!options.skipAuthExpired && typeof window !== 'undefined') {
						window.dispatchEvent(new CustomEvent('auth:expired'));
					}
					throw new HttpError('Authentication required', response.status);
				}

				// Handle other HTTP errors
				if (!response.ok) {
					let errorMessage = `HTTP ${response.status}: ${response.statusText}`;

					try {
						const errorData: { detail?: unknown } = await response.json();
						errorMessage = formatApiDetail(errorData.detail, errorMessage);
					} catch {
						// If we can't parse the error response, use the default message
					}

					throw new HttpError(errorMessage, response.status);
				}

				// 204 No Content / 205 Reset Content have no body
				if (response.status === 204 || response.status === 205) {
					return {
						data: undefined as T,
						status: response.status,
						headers: response.headers
					};
				}

				// Parse successful response
				let data: T;
				const contentType = response.headers.get('content-type');

				if (options.responseType === 'blob') {
					data = (await response.blob()) as T;
				} else if (contentType?.includes('application/json')) {
					data = await response.json();
				} else {
					data = (await response.text()) as T;
				}

				return {
					data,
					status: response.status,
					headers: response.headers
				};
			} catch (error) {
				lastError = error instanceof Error ? error : new Error(String(error));

				// Don't retry on authentication errors or client errors
				if (
					error instanceof HttpError &&
					(error.status === 401 || (error.status >= 400 && error.status < 500))
				) {
					break;
				}

				// Don't retry on abort errors (timeout)
				if (error instanceof Error && error.name === 'AbortError') {
					break;
				}

				// Wait before retrying (except on last attempt)
				if (attempt < maxAttempts) {
					await new Promise((resolve) =>
						setTimeout(resolve, this.config.retryDelay * (attempt + 1))
					);
				}
			} finally {
				if (timeoutId) {
					clearTimeout(timeoutId);
				}
			}
		}

		// Re-throw the last error with proper handling
		const handledError = handleApiError(lastError, {
			component: 'ApiClient',
			operation: 'request',
			endpoint,
			method: options.method || 'GET'
		});
		throw handledError;
	}

	/**
	 * Authentication endpoints
	 */
	async login(email: string, password: string): Promise<AuthToken> {
		const response = await this.request<AuthToken>('/auth/login-json', {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json'
			},
			body: {
				email: email,
				password: password
			}
		});

		// Automatically set the token for future requests
		this.setToken(response.data.access_token);

		return response.data;
	}

	/**
	 * Sign in or register with a Google ID token (GIS credential JWT). POST /auth/login-google.
	 */
	async loginWithGoogle(idToken: string): Promise<AuthToken> {
		const body: GoogleIdTokenLogin = { id_token: idToken };
		const response = await this.request<AuthToken>('/auth/login-google', {
			method: 'POST',
			body
		});

		this.setToken(response.data.access_token);

		return response.data;
	}

	/**
	 * Slide the login JWT. POST /auth/refresh. Requires a still-valid Bearer login token.
	 */
	async refreshLogin(): Promise<AuthToken> {
		const response = await this.request<AuthToken>('/auth/refresh', {
			method: 'POST'
		});
		this.setToken(response.data.access_token);
		return response.data;
	}

	/**
	 * Revoke the current login JWT. POST /auth/logout.
	 * 401 does not dispatch auth:expired (caller is already leaving the session).
	 */
	async logout(): Promise<void> {
		await this.request<unknown>('/auth/logout', {
			method: 'POST',
			skipAuthExpired: true
		});
	}

	async register(userData: UserCreate): Promise<AuthToken> {
		const response = await this.request<AuthToken>('/auth/register', {
			method: 'POST',
			body: userData
		});

		this.setToken(response.data.access_token);

		return response.data;
	}

	/**
	 * Activate an access code for the current user. POST /access-codes/activate. Requires Bearer auth.
	 */
	async activateAccessCode(body: AccessCodeActivateRequest): Promise<AccessCodeActivateResponse> {
		const response = await this.request<AccessCodeActivateResponse>('/access-codes/activate', {
			method: 'POST',
			body
		});
		return response.data;
	}

	/**
	 * Request a connection code for linking an app to Flit Core.
	 * POST /connect/request-code with no body. Requires Bearer auth.
	 */
	async requestConnectCode(): Promise<ConnectRequestCodeResponse> {
		const response = await this.request<ConnectRequestCodeResponse>('/connect/request-code', {
			method: 'POST'
		});
		return response.data;
	}

	/**
	 * Send verification email to the current user.
	 * GET /verify. Requires Bearer auth.
	 */
	async sendVerificationEmail(): Promise<VerifySendResponse> {
		const response = await this.request<VerifySendResponse>('/verify', {
			method: 'GET'
		});
		return response.data;
	}

	/**
	 * Request password reset email. POST /password-reset/request. Public.
	 */
	/** Newsletter signup. POST /subscriptions/. Public. */
	async subscribeNewsletter(email: string, cfTurnstileResponse: string | null): Promise<void> {
		await this.request('/subscriptions/', {
			method: 'POST',
			body: { email, cf_turnstile_response: cfTurnstileResponse }
		});
	}

	async requestPasswordReset(
		email: string,
		cfTurnstileResponse?: string | null
	): Promise<PasswordResetRequestResponse> {
		const body: { email: string; cf_turnstile_response?: string | null } = { email };
		if (cfTurnstileResponse) {
			body.cf_turnstile_response = cfTurnstileResponse;
		}
		const response = await this.request<PasswordResetRequestResponse>('/password-reset/request', {
			method: 'POST',
			body
		});
		return response.data;
	}

	/**
	 * Confirm password reset with token. POST /password-reset/confirm. Public.
	 */
	async confirmPasswordReset(body: PasswordResetConfirm): Promise<PasswordResetConfirmResponse> {
		const response = await this.request<PasswordResetConfirmResponse>('/password-reset/confirm', {
			method: 'POST',
			body
		});
		return response.data;
	}

	/**
	 * Get all connected apps for the current user.
	 * GET /connected-apps. Requires Bearer auth.
	 */
	async getConnectedApps(): Promise<ConnectedApp[]> {
		const response = await this.request<unknown>('/connected-apps', {
			method: 'GET'
		});
		return normalizeConnectedAppList(response.data);
	}

	/**
	 * Revoke (delete) a connected app for the current user.
	 * DELETE /connected-apps/{connected_app_id}. Requires Bearer auth.
	 */
	async revokeConnectedApp(connectedAppId: number): Promise<void> {
		await this.request<void>(`/connected-apps/${connectedAppId}`, {
			method: 'DELETE'
		});
	}

	/**
	 * List MCP API keys for the current user (prefixes only). GET /mcp/api-keys. Requires Bearer auth.
	 */
	async getMcpApiKeys(): Promise<McpApiKey[]> {
		const response = await this.request<unknown>(`${getMcpServerUrl()}/api-keys`, {
			method: 'GET'
		});
		return normalizeMcpApiKeyList(response.data);
	}

	/**
	 * Create a user-managed MCP API key (plaintext shown once). POST /mcp/api-keys. Requires Bearer auth.
	 */
	async createMcpApiKey(body: McpApiKeyCreate): Promise<McpApiKeyCreated> {
		const response = await this.request<McpApiKeyCreated & { key_id?: number }>(
			`${getMcpServerUrl()}/api-keys`,
			{
				method: 'POST',
				body
			}
		);
		const created = response.data;
		const normalized = normalizeMcpApiKey(created, 0);
		if (!normalized) {
			throw new Error('API key was created but the response did not include an id.');
		}
		return { ...created, id: normalized.id, api_key: created.api_key };
	}

	/**
	 * Revoke an MCP API key by id. DELETE /mcp/api-keys/{key_id}. Requires Bearer auth.
	 */
	async deleteMcpApiKey(keyId: number): Promise<void> {
		await this.request<void>(`${getMcpServerUrl()}/api-keys/${keyId}`, { method: 'DELETE' });
	}

	/** Replace allowed spaces for an MCP API key. PUT /mcp/api-keys/{id}/spaces. */
	async updateMcpApiKeySpaces(keyId: number, spaceIds: string[]): Promise<string[]> {
		const response = await this.request<{ space_ids?: unknown }>(
			`${getMcpServerUrl()}/api-keys/${keyId}/spaces`,
			{ method: 'PUT', body: { space_ids: spaceIds } }
		);
		return Array.isArray(response.data?.space_ids)
			? response.data.space_ids.filter((id): id is string => typeof id === 'string')
			: spaceIds;
	}

	/**
	 * List active MCP OAuth sessions for the current user. GET /mcp/connections. Requires Bearer auth.
	 */
	async getMcpConnections(): Promise<McpConnection[]> {
		const response = await this.request<unknown>(`${getMcpServerUrl()}/connections`, {
			method: 'GET'
		});
		return normalizeMcpConnectionList(response.data);
	}

	/**
	 * Revoke an MCP OAuth session by id. DELETE /mcp/connections/{connection_id}. Requires Bearer auth.
	 */
	async deleteMcpConnection(connectionId: number): Promise<void> {
		await this.request<void>(`${getMcpServerUrl()}/connections/${connectionId}`, {
			method: 'DELETE'
		});
	}

	/** Replace allowed spaces for an MCP OAuth connection. PUT /mcp/connections/{id}/spaces. */
	async updateMcpConnectionSpaces(connectionId: number, spaceIds: string[]): Promise<string[]> {
		const response = await this.request<{ space_ids?: unknown }>(
			`${getMcpServerUrl()}/connections/${connectionId}/spaces`,
			{ method: 'PUT', body: { space_ids: spaceIds } }
		);
		return Array.isArray(response.data?.space_ids)
			? response.data.space_ids.filter((id): id is string => typeof id === 'string')
			: spaceIds;
	}

	/**
	 * List available subscription plans. GET /billing/plans. Public; no auth required.
	 * Returns plans with product_id, name, description, price, addons. Cached on backend.
	 */
	async getBillingPlans(): Promise<PlanDetailResponse[]> {
		const response = await this.request<PlanDetailResponse[]>('/billing/plans', {
			method: 'GET'
		});
		return response.data;
	}

	/**
	 * Create a Dodo checkout session. POST /billing/checkout. Requires Bearer auth.
	 * Pass product_id (required) and optional return_url. Redirect the user to checkout_url to complete payment.
	 */
	async createCheckoutSession(body: CheckoutSessionRequest): Promise<CheckoutSessionResponse> {
		const response = await this.request<CheckoutSessionResponse>('/billing/checkout', {
			method: 'POST',
			body
		});
		return response.data;
	}

	/**
	 * Get current user's subscription status. GET /billing/subscription. Requires Bearer auth.
	 * Returns status, current_period_end, dodo_subscription_id (all null when not subscribed).
	 */
	async getSubscription(): Promise<SubscriptionStatusResponse> {
		const response = await this.request<SubscriptionStatusResponse>('/billing/subscription', {
			method: 'GET'
		});
		return response.data;
	}

	/**
	 * Notify backend of subscription success after redirect from payment provider.
	 * POST /billing/complete. Requires Bearer auth.
	 */
	async postBillingComplete(body: BillingCompleteRequest): Promise<BillingCompleteResponse> {
		const response = await this.request<BillingCompleteResponse>('/billing/complete', {
			method: 'POST',
			body
		});
		return response.data;
	}

	/**
	 * Get Dodo customer portal URL for self-service subscription management.
	 * GET /billing/portal. Requires Bearer auth.
	 */
	async getCustomerPortal(): Promise<CustomerPortalResponse> {
		const response = await this.request<CustomerPortalResponse>('/billing/portal', {
			method: 'GET'
		});
		return response.data;
	}

	/**
	 * Submit feedback. POST /feedback. Public; no auth required.
	 */
	async submitFeedback(body: FeedbackCreate): Promise<FeedbackRead> {
		const response = await this.request<FeedbackRead>('/feedback', {
			method: 'POST',
			body
		});
		return response.data;
	}

	/**
	 * Get current user profile using the authentication token
	 * Calls GET /user/ endpoint which uses the Bearer token to identify the current user
	 */
	async getCurrentUser(): Promise<User> {
		const response = await this.request<User>('/user/', {
			method: 'GET'
		});

		return response.data;
	}

	/**
	 * Update current user profile using the authentication token
	 * Calls PATCH /user/ endpoint which uses the Bearer token to identify the current user
	 */
	async updateCurrentUser(userData: UserUpdate): Promise<User> {
		const response = await this.request<User>('/user/', {
			method: 'PATCH',
			body: userData
		});

		return response.data;
	}

	async listSpaces(): Promise<SpaceRead[]> {
		const response = await this.request<SpaceRead[]>('/v1/spaces', { method: 'GET' });
		return response.data;
	}

	async createSpace(name: string): Promise<SpaceRead> {
		const response = await this.request<SpaceRead>('/v1/spaces', {
			method: 'POST',
			body: { name }
		});
		return response.data;
	}

	async renameSpace(spaceId: string, name: string): Promise<SpaceRead> {
		const response = await this.request<SpaceRead>(`/v1/spaces/${spaceId}`, {
			method: 'PATCH',
			body: { name }
		});
		return response.data;
	}

	async deleteSpace(spaceId: string): Promise<void> {
		await this.request<void>(`/v1/spaces/${spaceId}`, { method: 'DELETE' });
	}

	async importSpace(spaceId: string, file: File): Promise<SpaceImportResult> {
		const formData = new FormData();
		formData.append('file', file);
		const response = await this.request<SpaceImportResult>(`/v1/spaces/${spaceId}/import`, {
			method: 'POST',
			body: formData
		});
		return response.data;
	}

	async exportSpace(spaceId: string): Promise<Blob> {
		const response = await this.request<Blob>(`/v1/spaces/${spaceId}/export`, {
			method: 'GET',
			responseType: 'blob',
			timeout: 60_000
		});
		return response.data;
	}

	async listFiles(
		params: { space_id?: string; tag?: string; pinned?: boolean } = {}
	): Promise<SpaceFileListItem[]> {
		const endpoint = endpointWithQuery('/v1/files', params);
		const response = await this.request<SpaceFileListItem[]>(endpoint, { method: 'GET' });
		return response.data.map(normalizeFileListItem);
	}

	async createFile(
		path: string,
		content: string,
		spaceId?: string,
		follows?: string
	): Promise<SpaceFileRead> {
		const endpoint = endpointWithQuery('/v1/files', { path, space_id: spaceId, follows });
		const response = await this.request<SpaceFileRead>(endpoint, {
			method: 'POST',
			body: content
		});
		return normalizeFileRead(response.data);
	}

	async getFile(fileId: string): Promise<SpaceFileRead> {
		const response = await this.request<SpaceFileRead>(`/v1/files/${fileId}`, { method: 'GET' });
		return normalizeFileRead(response.data);
	}

	async putFile(fileId: string, content: string, baseSha256?: string): Promise<SpaceFileRead> {
		const endpoint = endpointWithQuery(`/v1/files/${fileId}`, { base_sha256: baseSha256 });
		const response = await this.request<SpaceFileRead>(endpoint, {
			method: 'PUT',
			body: content
		});
		return normalizeFileRead(response.data);
	}

	async patchFile(fileId: string, body: SpaceFilePatch): Promise<SpaceFileRead> {
		const response = await this.request<SpaceFileRead>(`/v1/files/${fileId}`, {
			method: 'PATCH',
			body
		});
		return normalizeFileRead(response.data);
	}

	async deleteFile(fileId: string): Promise<void> {
		await this.request<void>(`/v1/files/${fileId}`, { method: 'DELETE' });
	}

	async getFileLinks(fileId: string): Promise<SpaceLinksRead> {
		const response = await this.request<SpaceLinksRead>(`/v1/files/${fileId}/links`, {
			method: 'GET'
		});
		return response.data;
	}

	async listSuggestions(fileId: string): Promise<SpaceSuggestionRead[]> {
		const response = await this.request<SpaceSuggestionRead[]>(`/v1/files/${fileId}/suggestions`, {
			method: 'GET'
		});
		return response.data;
	}

	async searchFiles(q: string, spaceId?: string, tag?: string): Promise<SpaceSearchHit[]> {
		const endpoint = endpointWithQuery('/v1/search', { q, space_id: spaceId, tag });
		const response = await this.request<SpaceSearchHit[]>(endpoint, { method: 'GET' });
		return response.data.map((hit) => ({
			...hit,
			tags: Array.isArray(hit.tags) ? hit.tags : []
		}));
	}

	async acceptSuggestion(suggestionId: string): Promise<SpaceSuggestionResult> {
		const response = await this.request<SpaceSuggestionResult>(
			`/v1/suggestions/${suggestionId}/accept`,
			{ method: 'POST' }
		);
		return response.data;
	}

	async rejectSuggestion(suggestionId: string): Promise<SpaceSuggestionResult> {
		const response = await this.request<SpaceSuggestionResult>(
			`/v1/suggestions/${suggestionId}/reject`,
			{ method: 'POST' }
		);
		return response.data;
	}

	async listTags(spaceId?: string): Promise<SpaceTagCount[]> {
		const endpoint = endpointWithQuery('/v1/tags', { space_id: spaceId });
		const response = await this.request<SpaceTagCount[]>(endpoint, { method: 'GET' });
		return response.data;
	}

	async renameTag(tag: string, name: string, spaceId?: string): Promise<SpaceTagCount> {
		const endpoint = endpointWithQuery(`/v1/tags/${encodeTagPath(tag)}`, { space_id: spaceId });
		const response = await this.request<SpaceTagCount>(endpoint, {
			method: 'PATCH',
			body: { name }
		});
		return response.data;
	}

	async deleteTag(tag: string, spaceId?: string): Promise<void> {
		const endpoint = endpointWithQuery(`/v1/tags/${encodeTagPath(tag)}`, { space_id: spaceId });
		await this.request<void>(endpoint, { method: 'DELETE' });
	}
}

function encodeTagPath(tag: string): string {
	return tag
		.split('/')
		.map((part) => encodeURIComponent(part))
		.join('/');
}

function normalizeFileListItem(item: SpaceFileListItem): SpaceFileListItem {
	return {
		...item,
		pinned: item.pinned === true,
		color: item.color ?? null,
		updated_at: item.updated_at ?? '',
		tags: Array.isArray(item.tags) ? item.tags : []
	};
}

function normalizeFileRead(item: SpaceFileRead): SpaceFileRead {
	return { ...normalizeFileListItem(item), content: item.content ?? '' };
}

/**
 * Custom API error class
 */
export class HttpError extends Error {
	public readonly status: number;

	constructor(message: string, status: number) {
		super(message);
		this.name = 'HttpError';
		this.status = status;
	}
}

/**
 * Singleton instance for the application
 */
export const apiClient = new ApiClient();
