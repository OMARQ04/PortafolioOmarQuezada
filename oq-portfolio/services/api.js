// Generic fetch helper. Swap the local JSON URLs for an API base URL when a backend is ready.
export async function requestJSON(url, options = {}) {
  const response = await fetch(url, { headers: { Accept: 'application/json', ...(options.headers || {}) }, ...options });
  if (!response.ok) throw new Error(`Request failed (${response.status}): ${url}`);
  return response.json();
}
