export class AppError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 400, code = "bad_request") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Recurso no encontrado") {
    super(message, 404, "not_found");
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "No autenticado") {
    super(message, 401, "unauthorized");
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "No autorizado") {
    super(message, 403, "forbidden");
  }
}

export class ConflictError extends AppError {
  constructor(message = "Conflicto", public details?: unknown) {
    super(message, 409, "conflict");
  }
}

export function errorToResponse(error: unknown) {
  if (error instanceof AppError) {
    return Response.json(
      { error: error.code, message: error.message, details: (error as ConflictError).details },
      { status: error.status },
    );
  }
  if (isZodError(error)) {
    const firstIssue = error.issues[0];
    return Response.json(
      {
        error: "validation_error",
        message: firstIssue?.message ?? "Datos inválidos",
        details: error.issues,
      },
      { status: 422 },
    );
  }
  console.error(error);
  return Response.json(
    { error: "internal_error", message: "Ocurrió un error inesperado" },
    { status: 500 },
  );
}

function isZodError(error: unknown): error is { issues: { message: string }[] } {
  return (
    typeof error === "object" &&
    error !== null &&
    "issues" in error &&
    Array.isArray((error as { issues: unknown }).issues)
  );
}
