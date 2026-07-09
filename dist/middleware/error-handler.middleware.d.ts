/**
 * @fileoverview Secure Error Handler Middleware
 *
 * Global Express error handler that ensures NO raw stack traces,
 * internal error messages, or Google Cloud API error details are
 * ever leaked to the client.
 *
 * **Security model**: Internal errors are logged with full detail
 * for debugging, while external responses contain only safe,
 * generic messages. The mapping is deterministic — the same error
 * type always produces the same safe message — so error responses
 * can't be used to probe the system's internals.
 */
import { Request, Response, NextFunction } from 'express';
/**
 * Global error handler middleware.
 *
 * Express identifies error handlers by their 4-parameter signature.
 * This MUST be the last middleware registered on the app.
 *
 * **Logging**: In production, errors should be forwarded to a
 * structured logging service (e.g., Cloud Logging). The `console.error`
 * call here is a placeholder that captures the full error detail
 * for local development.
 *
 * **Security**: The response body NEVER contains:
 * - Stack traces
 * - Internal file paths
 * - Google API error details
 * - Environment variable names
 */
export declare function errorHandlerMiddleware(err: Error, _req: Request, res: Response, _next: NextFunction): void;
/**
 * 404 handler for unmatched routes.
 *
 * Registered before the error handler to catch requests to
 * non-existent endpoints.
 */
export declare function notFoundMiddleware(_req: Request, res: Response): void;
//# sourceMappingURL=error-handler.middleware.d.ts.map