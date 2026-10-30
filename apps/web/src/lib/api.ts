export type User = { id: number; name: string; email: string; role: 'admin' | 'teacher' | 'student'; status: 'active' | 'suspended' };
export type Course = { id: number; title: string; description: string; status: 'draft' | 'published' | 'archived'; teacher_name: string; teacher_id: number; category_id: number | null; category_name?: string; student_count?: number };
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
export async function api<T = Record<string, unknown>>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, { method, credentials: 'same-origin', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-Edulearn-Request': '1' }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const data = await res.json().catch(() => ({ message: 'The server is unavailable. Please try again.' }));
  if (!res.ok) throw new ApiError(res.status, data.message || 'Request failed.');
  return data;
}
