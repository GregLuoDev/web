export type ErrorCode =
  | "BAD_REQUEST"
  | "DATABASE_UNAVAILABLE"
  | "INTERNAL_ERROR"
  | "NOT_FOUND"
  | "PAYLOAD_TOO_LARGE"
  | "VALIDATION_ERROR";

export interface ErrorResponse {
  error: {
    code: ErrorCode;
    message: string;
    details?: unknown;
  };
}
