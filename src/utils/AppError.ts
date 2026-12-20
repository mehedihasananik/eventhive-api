export interface FieldError {
  field: string;
  message: string;
}

export interface AppError {
  name: "AppError";
  statusCode: number;
  message: string;
  errors?: FieldError[] | undefined;
}

export const createAppError = (
  statusCode: number,
  message: string,
  errors?: FieldError[] | undefined,
): AppError => ({
  name: "AppError",
  statusCode,
  message,
  ...(errors !== undefined ? { errors } : {}),
});