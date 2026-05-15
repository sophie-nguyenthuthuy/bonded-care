import { getSession } from './auth';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? '/api/proxy';

export class ApiError extends Error {
  constructor(public status: number, public detail: string | string[]) {
    super(Array.isArray(detail) ? detail.join('; ') : detail);
  }
}

export async function api<T = unknown>(
  path: string,
  init: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('content-type') && init.body) headers.set('content-type', 'application/json');
  if (init.auth !== false) {
    const s = getSession();
    if (s) headers.set('authorization', `Bearer ${s.accessToken}`);
  }
  const res = await fetch(`${API_BASE}/v1${path}`, { ...init, headers });
  const text = await res.text();
  const data = text ? safeParse(text) : null;
  if (!res.ok) {
    const detail =
      (data as { detail?: string | string[]; message?: string | string[] } | null)?.detail ??
      (data as { detail?: string | string[]; message?: string | string[] } | null)?.message ??
      `HTTP ${res.status} ${res.statusText}`;
    throw new ApiError(res.status, detail as string | string[]);
  }
  return data as T;
}

function safeParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}
