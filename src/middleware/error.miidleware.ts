import type { NextFunction, Request, Response } from "express";

export interface IError extends Error {
  statusCode?: number;
}

export const errorHandler = (
  err: IError,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const status = err.statusCode || 500;
  res.status(status).json({
    error: err.message || "Internal Server Error",
    stack: err.stack,
    cause: err.cause,
    err: err,
  });
};
