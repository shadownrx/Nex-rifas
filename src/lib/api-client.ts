export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await res.json() : null;

  if (!res.ok) {
    throw new ApiError(body?.message ?? "Ocurrió un error", res.status, body?.details);
  }

  return body as T;
}

export const api = {
  get: <T,>(url: string) => apiFetch<T>(url),
  post: <T,>(url: string, data?: unknown) =>
    apiFetch<T>(url, { method: "POST", body: data !== undefined ? JSON.stringify(data) : undefined }),
  patch: <T,>(url: string, data?: unknown) =>
    apiFetch<T>(url, { method: "PATCH", body: data !== undefined ? JSON.stringify(data) : undefined }),
};
