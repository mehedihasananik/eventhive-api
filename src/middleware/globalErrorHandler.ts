import type { NextFunction, Request, Response } from "express";

const globalErrorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  const statusCode =
    typeof err?.statusCode === "number" ? err.statusCode : 500;
  const body: {
    success: boolean;
    message: string;
    errors?: unknown;
  } = {
    success: false,
    message: err?.message || "Internal Server Error",
  };

  if (err?.errors !== undefined) {
    body.errors = err.errors;
  }

  res.status(statusCode).json(body);
};

export default globalErrorHandler;