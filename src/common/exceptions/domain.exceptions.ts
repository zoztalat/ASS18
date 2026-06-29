import { AppException } from "./app.exceptions";

export class BadRequestException extends AppException {
  constructor(message: string = "Bad Request", cause?: unknown) {
    super(message, cause, 400);
  }
}

export class ConflictRequestException extends AppException {
  constructor(message: string = "conflict Request", cause?: unknown) {
    super(message, cause, 409);
  }
}
export class NotFoundRequestException extends AppException {
  constructor(message: string = "NotFound Request", cause?: unknown) {
    super(message, cause, 404);
  }
}

export class UnAutheraizedException extends AppException {
  constructor(message: string = "Unauthorized Request", cause?: unknown) {
    super(message, cause, 401);
  }
}

export class ForbiddenException extends AppException {
  constructor(message: string = "Forbidden Request", cause?: unknown) {
    super(message, cause, 403);
  }
}
