// api.js - Fetch wrapper with JWT handling
export async function request(method, url, data = null) {
  const headers = {
    'Content-Type': 'application/json',
  };
  const token = localStorage.getItem('jwt');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  const options = {
    method,
    headers,
  };
  if (data) {
    options.body = JSON.stringify(data);
  }
  const response = await fetch(url, options);
  if (!response.ok) {
    const errorInfo = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(errorInfo.message || 'Request failed');
  }
  // If response has no content, return null
  if (response.status === 204) return null;
  return response.json();
}

export function setAuthToken(token) {
  localStorage.setItem('jwt', token);
}

export function clearAuthToken() {
  localStorage.removeItem('jwt');
}
