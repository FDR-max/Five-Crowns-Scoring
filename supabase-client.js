const config = window.FIVE_CROWNS_SUPABASE;

export async function supabaseRequest(path, options = {}) {
  const apiKey = config.publishableKey || config.anonKey;
  const authorization = apiKey.startsWith("sb_publishable_")
    ? {}
    : { Authorization: `Bearer ${apiKey}` };
  const response = await fetch(`${config.url.replace(/\/+$/, "")}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: apiKey,
      ...authorization,
      ...options.headers,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
    },
  });

  const body = await response.text();
  if (!response.ok) {
    let message = body || `Request failed with status ${response.status}.`;
    try {
      message = JSON.parse(body).message || message;
    } catch {
      // Keep the response text when the server does not return JSON.
    }
    throw new Error(message);
  }
  return body ? JSON.parse(body) : null;
}
