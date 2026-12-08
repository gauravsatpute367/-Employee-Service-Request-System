const API_URL = import.meta.env.VITE_API_URL || "";

export async function api(path, { token, ...options } = {}) {
  const response = await fetch(`${API_URL}/api${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  let result = null;
  if (response.status !== 204) {
    const contentType = response.headers.get("content-type") || "";
    const text = await response.text();
    if (text) {
      try {
        result = contentType.includes("application/json") ? JSON.parse(text) : null;
      } catch {
        result = null;
      }
    }
  }
  if (!response.ok) {
    const error = new Error(result?.error || `Request failed (${response.status}). The API may be unavailable.`);
    error.status = response.status;
    error.details = result?.details;
    throw error;
  }
  return result;
}
