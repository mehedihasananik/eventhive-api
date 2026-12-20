import type { Response } from "express";
import type { FieldError } from "./AppError.js";

type TResponse<T> = {
  statusCode: number;
  success: boolean;
  message: string;
  data?: T | undefined;
  errors?: FieldError[] | undefined;
};

const sendResponse = <T>(res: Response, payload: TResponse<T>) => {
  const body: {
    success: boolean;
    message: string;
    data?: T;
    errors?: FieldError[];
  } = {
    success: payload.success,
    message: payload.message,
  };

  if (payload.data !== undefined) {
    body.data = payload.data;
  }

  if (payload.errors !== undefined) {
    body.errors = payload.errors;
  }

  res.status(payload.statusCode).json(body);
};

export default sendResponse;