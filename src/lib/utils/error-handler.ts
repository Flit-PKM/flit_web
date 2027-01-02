/**
 * Centralized Error Handling System
 *
 * Provides consistent error handling, logging, and user feedback
 * across the entire application.
 */

import { HttpError } from '$lib/api/client';
import { browser } from '$app/environment';

/**
 * Error context for logging and debugging
 */
export interface ErrorContext {
	component?: string;
	operation?: string;
	userId?: string;
	noteId?: string;
	action?: string;
	timestamp?: number;
	[key: string]: unknown;
}

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'silent';

/**
 * Application error type with enhanced context
 */
export class AppError extends Error {
	constructor(
		message: string,
		public readonly code?: string,
		public readonly context?: ErrorContext,
		public readonly originalError?: Error
	) {
		super(message);
		this.name = 'AppError';
	}
}

/**
 * API error with status and response details
 */
export class ApiError extends AppError {
	constructor(
		message: string,
		public readonly status: number,
		public readonly response?: unknown,
		context?: ErrorContext,
		originalError?: Error
	) {
		super(message, 'API_ERROR', context, originalError);
		this.name = 'ApiError';
	}
}

/**
 * Validation error
 */
export class ValidationError extends AppError {
	constructor(
		message: string,
		public readonly field?: string,
		context?: ErrorContext,
		originalError?: Error
	) {
		super(message, 'VALIDATION_ERROR', context, originalError);
		this.name = 'ValidationError';
	}
}

/**
 * Network error
 */
export class NetworkError extends AppError {
	constructor(message: string, context?: ErrorContext, originalError?: Error) {
		super(message, 'NETWORK_ERROR', context, originalError);
		this.name = 'NetworkError';
	}
}

/**
 * Logger for consistent application error reporting
 */
export class ErrorLogger {
	private static instance: ErrorLogger;
	private logLevel: LogLevel = 'error';
	private readonly levelPriority: Record<LogLevel, number> = {
		debug: 10,
		info: 20,
		warn: 30,
		error: 40,
		silent: 100
	};

	private constructor() {}

	static getInstance(): ErrorLogger {
		if (!ErrorLogger.instance) {
			ErrorLogger.instance = new ErrorLogger();
		}
		return ErrorLogger.instance;
	}

	/**
	 * Set log level
	 */
	setLogLevel(level: LogLevel): void {
		this.logLevel = level;
	}

	/**
	 * Get active log level
	 */
	getLogLevel(): LogLevel {
		return this.logLevel;
	}

	private shouldLog(level: Exclude<LogLevel, 'silent'>): boolean {
		return this.levelPriority[level] >= this.levelPriority[this.logLevel];
	}

	/**
	 * Log an error with context
	 */
	logError(error: Error, context?: ErrorContext): void {
		const errorInfo = {
			timestamp: new Date().toISOString(),
			message: error.message,
			stack: error.stack,
			name: error.name,
			context,
			userAgent: browser ? navigator.userAgent : 'server',
			url: browser ? window.location.href : undefined
		};

		if (this.shouldLog('error')) {
			console.error('[ERROR]', errorInfo);
		}

		// Send to external error tracking service (if available)
		this.reportToExternalService(error, context);
	}

	/**
	 * Log a warning
	 */
	logWarning(message: string, context?: ErrorContext): void {
		const warningInfo = {
			timestamp: new Date().toISOString(),
			message,
			context,
			userAgent: browser ? navigator.userAgent : 'server',
			url: browser ? window.location.href : undefined
		};

		if (this.shouldLog('warn')) {
			console.warn('[WARNING]', warningInfo);
		}
	}

	/**
	 * Log informational events
	 */
	logInfo(message: string, context?: ErrorContext): void {
		if (this.shouldLog('info')) {
			const info = {
				timestamp: new Date().toISOString(),
				message,
				context,
				userAgent: browser ? navigator.userAgent : 'server',
				url: browser ? window.location.href : undefined
			};
			console.info('[INFO]', info);
		}
	}

	/**
	 * Log debug information
	 */
	logDebug(message: string, context?: ErrorContext): void {
		if (this.shouldLog('debug')) {
			const debugInfo = {
				timestamp: new Date().toISOString(),
				message,
				context,
				userAgent: browser ? navigator.userAgent : 'server',
				url: browser ? window.location.href : undefined
			};
			console.debug('[DEBUG]', debugInfo);
		}
	}

	/**
	 * Report error to external services (Sentry, etc.)
	 */
	private async reportToExternalService(error: Error, context?: ErrorContext): Promise<void> {
		// In a real application, this would integrate with Sentry, Rollbar, or similar
		// For now, we just log to console but this is where external reporting would go
		void error;
		void context;

		try {
			// Example integration (uncomment if using external service):
			// if (typeof Sentry !== 'undefined') {
			//   Sentry.captureException(error, {
			//     contexts: {
			//       errorContext: context,
			//       browser: browser ? {
			//         userAgent: navigator.userAgent,
			//         url: window.location.href
			//       } : undefined
			//     }
			//   });
			// }
		} catch (reportError) {
			// Don't let reporting errors break the app
			console.error('Failed to report error to external service:', reportError);
		}
	}
}

/**
 * Global error handler instance
 */
export const errorLogger = ErrorLogger.getInstance();

/**
 * Handle API errors consistently. Logs once for new errors; already-handled
 * AppError instances are returned without re-logging (avoids triple logs).
 */
export function handleApiError(error: unknown, context?: ErrorContext): AppError {
	if (error instanceof AppError) {
		return error;
	}

	if (error instanceof Error) {
		// Check if it's an HttpError from our API client
		if (error instanceof HttpError) {
			const apiError = new ApiError(error.message, error.status, undefined, context, error);
			errorLogger.logError(apiError, context);
			return apiError;
		}

		// Regular error
		const regularError = new AppError(error.message, undefined, context, error);
		errorLogger.logError(regularError, context);
		return regularError;
	}

	// Handle non-error cases
	const genericError = new AppError('An unknown error occurred', 'UNKNOWN_ERROR', context);
	errorLogger.logError(genericError, context);
	return genericError;
}

/**
 * Format error for user display
 */
export function formatErrorForUser(error: unknown): string {
	if (error instanceof ApiError) {
		// For API errors, return the specific message
		return error.message;
	}

	if (error instanceof ValidationError) {
		// For validation errors, return the specific field message
		return error.message;
	}

	if (error instanceof NetworkError) {
		// For network errors, provide a user-friendly message
		return 'Network error. Please check your connection and try again.';
	}

	if (error instanceof Error) {
		// For other errors, return a generic message but log the details
		errorLogger.logError(error);
		return 'An error occurred. Please try again.';
	}

	// For non-error values
	return 'An unexpected error occurred.';
}

/**
 * Handle API error, log it, and return a user-facing message.
 * Use in catch blocks to avoid repeating handleApiError + formatErrorForUser + logError.
 */
export function captureApiError(err: unknown, context?: ErrorContext): string {
	const handledError = handleApiError(err, context);
	return formatErrorForUser(handledError);
}

/** HTTP 402 from gated paid features (agent connections, app sync). */
export function isPaymentRequiredError(err: unknown): boolean {
	if (err instanceof ApiError) return err.status === 402;
	if (err instanceof HttpError) return err.status === 402;
	return false;
}
