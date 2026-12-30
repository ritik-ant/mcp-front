export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/+$/, "");
export const WEB_CLIENT = "northline-web";
const KEY = "nl_tokens";
const FLOW_KEY = "nl_oauth_flow";
export const AUTH_EVENT = "nl-auth";

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const random = () => b64url(crypto.getRandomValues(new Uint8Array(32)));

export function readJson(storage, key) {
  try {
    return JSON.parse(storage.getItem(key) || "null");
  } catch {
    return null;
  }
}

export function saveTokens(tokens) {
  if (tokens) localStorage.setItem(KEY, JSON.stringify({ ...tokens, expiresAt: Date.now() + tokens.expires_in * 1000 }));
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export const hasSession = () => Boolean(readJson(localStorage, KEY));

export async function startOAuth({ clientId = WEB_CLIENT, scope, resource, screen, returnTo, kind = "web" }) {
  const verifier = random();
  const state = random();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  const redirectUri = `${window.location.origin}/auth/callback`;
  sessionStorage.setItem(FLOW_KEY, JSON.stringify({ verifier, state, clientId, redirectUri, returnTo, kind, resource }));
  const q = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    code_challenge: b64url(new Uint8Array(digest)),
    code_challenge_method: "S256",
    state,
  });
  if (scope) q.set("scope", scope);
  if (resource) q.set("resource", resource);
  if (screen) q.set("screen", screen);
  window.location.assign(`${API_URL}/oauth/authorize?${q}`);
}

export const signIn = (screen = "login") =>
  startOAuth({ screen, returnTo: window.location.pathname + window.location.search });

export async function tokenRequest(params) {
  const res = await fetch(`${API_URL}/oauth/token`, { method: "POST", body: new URLSearchParams(params) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(data.error_description || "Could not get an access token.");
    error.code = data.error;
    throw error;
  }
  return data;
}

export async function finishOAuth(search) {
  const q = new URLSearchParams(search);
  const flow = readJson(sessionStorage, FLOW_KEY);
  sessionStorage.removeItem(FLOW_KEY);
  if (!flow || q.get("state") !== flow.state) throw new Error("This sign-in link is invalid or was already used.");
  if (q.get("iss") !== API_URL) throw new Error("The sign-in response came from an unexpected server.");
  if (q.get("error")) {
    if (flow.kind === "agent") return { ...flow, denied: q.get("error_description") || q.get("error") };
    throw new Error(q.get("error_description") || q.get("error"));
  }
  const tokens = await tokenRequest({
    grant_type: "authorization_code",
    client_id: flow.clientId,
    code: q.get("code"),
    redirect_uri: flow.redirectUri,
    code_verifier: flow.verifier,
    ...(flow.resource ? { resource: flow.resource } : {}),
  });
  return { ...flow, tokens };
}

export function revokeToken(clientId, token) {
  return fetch(`${API_URL}/oauth/revoke`, { method: "POST", body: new URLSearchParams({ client_id: clientId, token }) }).catch(() => {});
}

export async function signOut() {
  const tokens = readJson(localStorage, KEY);
  saveTokens(null);
  if (tokens) await revokeToken(WEB_CLIENT, tokens.refresh_token);
  window.location.assign(`${API_URL}/oauth/logout`);
}

async function accessToken(stale) {
  const current = readJson(localStorage, KEY);
  if (!current) return null;
  const fresh = (t) => t.expiresAt > Date.now() + 30_000 && t.access_token !== stale;
  if (fresh(current)) return current.access_token;
  // Refresh tokens rotate, so only one tab may refresh at a time.
  const run = async () => {
    const t = readJson(localStorage, KEY);
    if (!t) return null;
    if (fresh(t)) return t.access_token;
    try {
      const next = await tokenRequest({ grant_type: "refresh_token", client_id: WEB_CLIENT, refresh_token: t.refresh_token });
      saveTokens(next);
      return next.access_token;
    } catch (error) {
      if (!error.code) throw error;
      saveTokens(null);
      return null;
    }
  };
  return navigator.locks ? navigator.locks.request("nl-refresh", run) : run();
}

export async function api(path, { method = "GET", body } = {}) {
  const send = (token) => fetch(`${API_URL}${path}`, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let res;
  try {
    const token = await accessToken();
    res = await send(token);
    if (res.status === 401 && token) res = await send(await accessToken(token));
  } catch {
    throw new Error("Cannot reach the server. Check that the API is running.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "The request failed."), { status: res.status });
  return data;
}

export function formatMoney(amount, currency) {
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", { style: "currency", currency, maximumFractionDigits: amount % 1 ? 2 : 0 }).format(amount);
}
