import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";
import { createAppError, type FieldError } from "../utils/AppError.js";

interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export const validate = (schemas: ValidationSchemas) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const errors: FieldError[] = [];

    if (schemas.params) {
      const parsed = schemas.params.safeParse(req.params);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push({
            field: issue.path.join(".") || "params",
            message: issue.message,
          });
        }
      } else {
        req.params = parsed.data as Request["params"];
      }
    }

    if (schemas.query) {
      const parsed = schemas.query.safeParse(req.query);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push({
            field: issue.path.join(".") || "query",
            message: issue.message,
          });
        }
      } else {
        res.locals.validatedQuery = parsed.data;
      }
    }

    if (schemas.body) {
      const parsed = schemas.body.safeParse(req.body);
      if (!parsed.success) {
        for (const issue of parsed.error.issues) {
          errors.push({
            field: issue.path.join(".") || "body",
            message: issue.message,
          });
        }
      } else {
        req.body = parsed.data;
      }
    }

    if (errors.length > 0) {
      return next(createAppError(400, "Validation Error", errors));
    }

    return next();
  };
};