"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ForbiddenException = exports.UnAutheraizedException = exports.NotFoundRequestException = exports.ConflictRequestException = exports.BadRequestException = void 0;
const app_exceptions_1 = require("./app.exceptions");
class BadRequestException extends app_exceptions_1.AppException {
    constructor(message = "Bad Request", cause) {
        super(message, cause, 400);
    }
}
exports.BadRequestException = BadRequestException;
class ConflictRequestException extends app_exceptions_1.AppException {
    constructor(message = "conflict Request", cause) {
        super(message, cause, 409);
    }
}
exports.ConflictRequestException = ConflictRequestException;
class NotFoundRequestException extends app_exceptions_1.AppException {
    constructor(message = "NotFound Request", cause) {
        super(message, cause, 404);
    }
}
exports.NotFoundRequestException = NotFoundRequestException;
class UnAutheraizedException extends app_exceptions_1.AppException {
    constructor(message = "Unauthorized Request", cause) {
        super(message, cause, 401);
    }
}
exports.UnAutheraizedException = UnAutheraizedException;
class ForbiddenException extends app_exceptions_1.AppException {
    constructor(message = "Forbidden Request", cause) {
        super(message, cause, 403);
    }
}
exports.ForbiddenException = ForbiddenException;
