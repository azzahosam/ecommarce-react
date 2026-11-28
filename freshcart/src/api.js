const BASE = 'https://ecommerce.routemisr.com/api/v1';
export const getToken = () => localStorage.getItem('token');
export const userId = () => { try { return JSON.parse(atob(getToken().split('.')[1])).id; } catch { return null; } };
export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(getToken() && { token: getToken() }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.statusMsg === 'fail' || data.statusMsg === 'error')
    throw new Error(data.message || data.errors?.msg || 'Request failed');
  return data;
}
