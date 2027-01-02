/**
 * @vitest-environment jsdom
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('$app/environment', () => ({ browser: true }));

import { ApiClient, formatApiDetail } from './client';

describe('formatApiDetail', () => {
	it('returns string detail', () => {
		expect(formatApiDetail('Nope', 'fallback')).toBe('Nope');
	});

	it('joins FastAPI validation array', () => {
		expect(formatApiDetail([{ loc: ['body', 'email'], msg: 'invalid email' }], 'fallback')).toBe(
			'invalid email'
		);
	});

	it('falls back for null', () => {
		expect(formatApiDetail(null, 'fallback')).toBe('fallback');
	});
});

describe('ApiClient', () => {
	let client: ApiClient;
	let fetchMock: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		vi.stubGlobal('console', {
			...console,
			error: vi.fn(),
			debug: vi.fn(),
			info: vi.fn(),
			warn: vi.fn()
		});
		fetchMock = vi.fn();
		vi.stubGlobal('fetch', fetchMock);
		client = new ApiClient({
			baseUrl: 'http://localhost:8000/api',
			timeout: 5000,
			retries: 1,
			retryDelay: 1
		});
		client.clearToken();
	});

	it('sends Authorization header when token is set', async () => {
		client.setToken('tok_abc');
		fetchMock.mockResolvedValue(
			new Response(JSON.stringify({ id: 1 }), {
				status: 200,
				headers: { 'Content-Type': 'application/json' }
			})
		);

		await client.getCurrentUser();

		expect(fetchMock).toHaveBeenCalled();
		const init = fetchMock.mock.calls[0][1] as RequestInit;
		expect((init.headers as Record<string, string>)['Authorization']).toBe('Bearer tok_abc');
	});

	it('dispatches auth:expired and clears token on 401', async () => {
		client.setToken('stale');
		const expired = vi.fn();
		window.addEventListener('auth:expired', expired);

		fetchMock.mockResolvedValue(new Response('Unauthorized', { status: 401 }));

		await expect(client.getCurrentUser()).rejects.toMatchObject({
			message: 'Authentication required',
			status: 401
		});
		expect(client['token']).toBeNull();
		expect(expired).toHaveBeenCalled();

		window.removeEventListener('auth:expired', expired);
	});

	it('uses the 402 detail string from paid-feature gates', async () => {
		fetchMock.mockResolvedValue(
			new Response(JSON.stringify({ detail: 'Agent connections need Flit Core' }), {
				status: 402,
				headers: { 'Content-Type': 'application/json' }
			})
		);

		await expect(client.createMcpApiKey({ name: 'Cursor', scope: 'read' })).rejects.toMatchObject({
			message: 'Agent connections need Flit Core',
			status: 402
		});
	});

	it('formats array detail on error responses', async () => {
		fetchMock.mockResolvedValue(
			new Response(JSON.stringify({ detail: [{ msg: 'field required' }] }), {
				status: 422,
				headers: { 'Content-Type': 'application/json' }
			})
		);

		await expect(client.getCurrentUser()).rejects.toMatchObject({
			message: 'field required'
		});
	});

	it('retries safe GET once on network failure then succeeds', async () => {
		fetchMock.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce(
			new Response(JSON.stringify({ id: 1 }), {
				status: 200,
				headers: { 'Content-Type': 'application/json' }
			})
		);

		const user = await client.getCurrentUser();
		expect(user).toEqual({ id: 1 });
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('does not retry POST on 500', async () => {
		fetchMock.mockResolvedValue(new Response('fail', { status: 500 }));

		await expect(client.login('a@b.com', 'Secret1!')).rejects.toBeInstanceOf(Error);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it('refreshLogin posts /auth/refresh and stores the new token', async () => {
		client.setToken('old_tok');
		fetchMock.mockResolvedValue(
			new Response(JSON.stringify({ access_token: 'new_tok', token_type: 'bearer' }), {
				status: 200,
				headers: { 'Content-Type': 'application/json' }
			})
		);

		const token = await client.refreshLogin();

		expect(token.access_token).toBe('new_tok');
		expect(client.getToken()).toBe('new_tok');
		const url = fetchMock.mock.calls[0][0] as string;
		expect(url).toContain('/auth/refresh');
		const init = fetchMock.mock.calls[0][1] as RequestInit;
		expect(init.method).toBe('POST');
		expect((init.headers as Record<string, string>)['Authorization']).toBe('Bearer old_tok');
	});

	it('logout posts /auth/logout and does not dispatch auth:expired on 401', async () => {
		client.setToken('tok');
		const expired = vi.fn();
		window.addEventListener('auth:expired', expired);
		fetchMock.mockResolvedValue(new Response('Unauthorized', { status: 401 }));

		await expect(client.logout()).rejects.toMatchObject({ status: 401 });
		expect(client['token']).toBeNull();
		expect(expired).not.toHaveBeenCalled();

		const url = fetchMock.mock.calls[0][0] as string;
		expect(url).toContain('/auth/logout');
		window.removeEventListener('auth:expired', expired);
	});

	it('lists files from /v1/files and normalizes tags', async () => {
		fetchMock.mockResolvedValue(
			new Response(
				JSON.stringify([
					{
						id: '01FILE',
						space_id: '01SPACE',
						path: 'Note.md',
						content_sha256: 'abc',
						rev: 1,
						byte_size: 4,
						pinned: true,
						color: 120,
						updated_at: '2027-01-01T00:00:00Z',
						tags: ['alpha']
					}
				]),
				{ status: 200, headers: { 'Content-Type': 'application/json' } }
			)
		);

		const files = await client.listFiles({ tag: 'alpha', pinned: true });
		expect(files[0]?.tags).toEqual(['alpha']);
		expect(files[0]?.pinned).toBe(true);
		const url = fetchMock.mock.calls[0][0] as string;
		expect(url).toContain('/v1/files?');
		expect(url).toContain('tag=alpha');
		expect(url).toContain('pinned=true');
	});

	it('creates a file with a raw markdown body', async () => {
		fetchMock.mockResolvedValue(
			new Response(
				JSON.stringify({
					id: '01FILE',
					space_id: '01SPACE',
					path: 'New note.md',
					content_sha256: 'abc',
					rev: 1,
					byte_size: 4,
					pinned: false,
					color: null,
					updated_at: '2027-01-01T00:00:00Z',
					tags: [],
					content: 'Note Content'
				}),
				{ status: 201, headers: { 'Content-Type': 'application/json' } }
			)
		);

		await client.createFile('New note.md', 'Note Content');
		const url = fetchMock.mock.calls[0][0] as string;
		expect(url).toContain('/v1/files?');
		expect(url).toContain('path=New+note.md');
		const init = fetchMock.mock.calls[0][1] as RequestInit;
		expect(init.method).toBe('POST');
		expect(init.body).toBe('Note Content');
		expect((init.headers as Record<string, string>)['Content-Type']).toContain('text/markdown');
	});

	it('creates a follow-up note with follows on POST /v1/files', async () => {
		fetchMock.mockResolvedValue(
			new Response(
				JSON.stringify({
					id: '01NEXT',
					space_id: '01SPACE',
					path: 'New note.md',
					content_sha256: 'abc',
					rev: 1,
					byte_size: 4,
					pinned: false,
					color: null,
					updated_at: '2027-01-01T00:00:00Z',
					tags: [],
					content: 'Note Content'
				}),
				{ status: 201, headers: { 'Content-Type': 'application/json' } }
			)
		);

		await client.createFile('New note.md', 'Note Content', undefined, '01FILE');
		const url = fetchMock.mock.calls[0][0] as string;
		expect(url).toContain('/v1/files?');
		expect(url).toContain('follows=01FILE');
		expect(url).not.toContain('/append');
	});

	it('lists spaces from /v1/spaces', async () => {
		fetchMock.mockResolvedValue(
			new Response(
				JSON.stringify([{ id: '01SPACE', name: 'Notes', last_seq: 0, created_at: '' }]),
				{
					status: 200,
					headers: { 'Content-Type': 'application/json' }
				}
			)
		);
		const spaces = await client.listSpaces();
		expect(spaces[0]?.name).toBe('Notes');
		expect(fetchMock.mock.calls[0][0] as string).toContain('/v1/spaces');
	});

	it('replaces MCP API key spaces with PUT', async () => {
		fetchMock.mockResolvedValue(
			new Response(JSON.stringify({ space_ids: ['01SPACE'] }), {
				status: 200,
				headers: { 'Content-Type': 'application/json' }
			})
		);
		const saved = await client.updateMcpApiKeySpaces(7, ['01SPACE']);
		expect(saved).toEqual(['01SPACE']);
		const url = fetchMock.mock.calls[0][0] as string;
		expect(url).toContain('/mcp/api-keys/7/spaces');
		const init = fetchMock.mock.calls[0][1] as RequestInit;
		expect(init.method).toBe('PUT');
		expect(init.body).toBe(JSON.stringify({ space_ids: ['01SPACE'] }));
	});

	it('posts newsletter signups to /subscriptions/', async () => {
		fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
		await client.subscribeNewsletter('a@example.com', 'token');
		const url = fetchMock.mock.calls[0][0] as string;
		expect(url).toContain('/subscriptions/');
		const init = fetchMock.mock.calls[0][1] as RequestInit;
		expect(init.method).toBe('POST');
		expect(init.body).toBe(
			JSON.stringify({ email: 'a@example.com', cf_turnstile_response: 'token' })
		);
	});

	it('encodes slash tags in tag manager paths', async () => {
		fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
		await client.deleteTag('project/flit');
		const url = fetchMock.mock.calls[0][0] as string;
		expect(url).toContain('/v1/tags/project/flit');
	});

	it('passes the tag filter to search', async () => {
		fetchMock.mockResolvedValue(
			new Response(
				JSON.stringify([
					{
						file_id: '01FILE',
						space_id: '01SPACE',
						space_name: 'Notes',
						path: 'Hello.md',
						content_sha256: 'sha',
						title: 'Hello',
						tags: ['alpha']
					}
				]),
				{ status: 200, headers: { 'Content-Type': 'application/json' } }
			)
		);
		const hits = await client.searchFiles('hello', '01SPACE', 'alpha');
		expect(hits[0]?.tags).toEqual(['alpha']);
		const url = fetchMock.mock.calls[0][0] as string;
		expect(url).toContain('/v1/search?');
		expect(url).toContain('q=hello');
		expect(url).toContain('space_id=01SPACE');
		expect(url).toContain('tag=alpha');
	});

	it('downloads a space export zip with the auth header', async () => {
		client.setToken('tok_abc');
		fetchMock.mockResolvedValue(
			new Response(new Blob(['zip-bytes']), {
				status: 200,
				headers: { 'Content-Type': 'application/zip' }
			})
		);
		const blob = await client.exportSpace('01SPACE');
		expect(blob).toBeInstanceOf(Blob);
		expect(blob.size).toBeGreaterThan(0);
		const url = fetchMock.mock.calls[0][0] as string;
		expect(url).toContain('/v1/spaces/01SPACE/export');
		const init = fetchMock.mock.calls[0][1] as RequestInit;
		expect((init.headers as Record<string, string>)['Authorization']).toBe('Bearer tok_abc');
	});
});
