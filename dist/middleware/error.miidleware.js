"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const errorHandler = (err, req, res, next) => {
    const status = err.statusCode || 500;
    res.status(status).json({
        error: err.message || "Internal Server Error",
        stack: err.stack,
        cause: err.cause,
        err: err,
    });
};
exports.errorHandler = errorHandler;
