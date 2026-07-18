/**
 * Defines the application error types that routes translate into HTTP responses.
 * Called by: services, auth middleware, and route handlers.
 * Calls: native `Error`.
 * Junior engineers often get this wrong by throwing plain strings or generic errors, which erases the difference between bad input, auth failures, and server bugs.
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string,
    public readonly details?: unknown
  ) {
    super(message);
  }
}

export class AuthenticationError extends AppError {
  constructor(message = "You must sign in to continue.") {
    super(message, 401, "AUTHENTICATION_REQUIRED");
  }
}

export class AuthorizationError extends AppError {
  constructor(message = "You do not have permission to perform this action.") {
    super(message, 403, "FORBIDDEN");
  }
}

export class NotFoundError extends AppError {
  constructor(message = "The requested resource was not found.") {
    super(message, 404, "NOT_FOUND");
  }
}

export class ConflictError extends AppError {
  constructor(message: string, details?: unknown) {
    super(message, 409, "CONFLICT", details);
  }
}
