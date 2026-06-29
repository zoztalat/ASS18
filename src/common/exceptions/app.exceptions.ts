export class AppException extends Error {
  constructor(
    message?: string,
    cause?: unknown,
    public statusCode?: number,
  ) {
    super(message, { cause });
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}
