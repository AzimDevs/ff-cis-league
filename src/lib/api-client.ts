// Shared client-side fetch helper with unified error handling.

export async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    // non-JSON response
  }
  if (!res.ok) {
    const message =
      (data as { error?: string } | null)?.error ?? `Ошибка запроса (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}
