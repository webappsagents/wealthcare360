export const COOKIE_NAME = "app_session_id";
export const SESSION_MS = 1000 * 60 * 60 * 24 * 30;
export const ONE_YEAR_MS = SESSION_MS;
export const AXIOS_TIMEOUT_MS = 30_000;
export const UNAUTHED_ERR_MSG = "Please login (10001)";
export const NOT_ADMIN_ERR_MSG = "You do not have required permission (10002)";
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number = 500,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function ForbiddenError(message: string) {
  return new AppError(message, 403);
}

export function NotFoundError(message: string) {
  return new AppError(message, 404);
}

export function BadRequestError(message: string) {
  return new AppError(message, 400);
}
