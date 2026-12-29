import { AppError } from "@/errors/appError";

import { errorResponse } from "@/utils/api-response";

export function handleApiError(error: unknown) {
  if (process.env.NODE_ENV === "production") {
    console.error("API request failed:", error instanceof Error ? error.name : "UnknownError");
  } else {
    console.error(error);
  }

  if (error instanceof AppError) {
    return errorResponse(
      error.message,
      error.statusCode
    );
  }

  if (error instanceof SyntaxError) {
    return errorResponse(
      "Invalid JSON request body.",
      400
    );
  }

  return errorResponse("Internal Server Error", 500);
}
