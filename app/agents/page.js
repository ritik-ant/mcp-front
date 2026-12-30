"use client";

import { useCallback, useEffect, useState } from "react";
import { useApp } from "../../components/AppContext";
import { Alert } from "../../components/ui";
import { api, API_URL, readJson, revokeToken, signIn, startOAuth, tokenRequest } from "../../lib/api";

const SAMPLES = {
  search_products: { query: "coffee" },
  get_product: { productId: "" },
  add_product: { name: "Agent-listed notebook", price: 299, stock: 10, category: "Stationery" },
  update_product: { productId: "", stock: 5 },
  create_checkout: { productId: "", quantity: 1 },
  get_order: { orderId: "" },
};
const sample = (name) => JSON.stringify(SAMPLES[name] || {}, null, 2);

async function mcp(token, method, params = {}) {
  const res = await fetch(`${API_URL}/mcp`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", Authorization: `Bearer ${token}` },
    body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
  });
  return { status: res.status, body: await res.json().catch(() => ({})) };
}

function TestAgent({ config, onChange }) {
  const [agent, setAgent] = useState(null);
  const [picked, setPicked] = useState(["products:read"]);
  const [toolName, setToolName] = useState("search_products");
  const [args, setArgs] = useState(sample("search_products"));
  const [output, setOutput] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAgent(readJson(sessionStorage, "nl_agent"));
    const denied = sessionStorage.getItem("nl_agent_error");
    if (denied) { setError(denied); sessionStorage.removeItem("nl_agent_error"); }
  }, []);

  const keep = (next) => {
    setAgent(next);
    if (next) sessionStorage.setItem("nl_agent", JSON.stringify(next));
    else sessionStorage.removeItem("nl_agent");
  };
  const run = (fn) => async (e) => {
    e?.preventDefault();
    setBusy(true); setError("");
    try { await fn(); } catch (err) { setError(err.message); }
    setBusy(false);
  };

  const connect = run(async () => {
    let clientId = sessionStorage.getItem("nl_agent_client");
    if (!clientId) {
      const r = await api("/oauth/register", { method: "POST", body: { client_name: "Test agent", redirect_uris: [`${window.location.origin}/auth/callback`], token_endpoint_auth_method: "none" } });
      clientId = r.client_id;
      sessionStorage.setItem("nl_agent_client", clientId);
    }
    await startOAuth({ clientId, scope: picked.join(" "), resource: config.mcpUrl, kind: "agent", returnTo: "/agents" });
  });

  const call = run(async () => {
    let parsed;
    try { parsed = JSON.parse(args || "{}"); } catch { throw new Error("Arguments must be valid JSON."); }
    const { status, body } = await mcp(agent.access_token, "tools/call", { name: toolName, arguments: parsed });
    const failed = status !== 200 || body.error || body.result?.isError;
    const text = body.result?.content?.[0]?.text || body.error?.message || (status === 401 ? "The token is expired or revoked. Refresh it or connect again." : JSON.stringify(body));
    setOutput({ status, failed, text, url: body.result?.structuredContent?.order?.checkoutUrl });
  });

  const refresh = run(async () => {
    try {
      keep({ clientId: agent.clientId, ...(await tokenRequest({ grant_type: "refresh_token", client_id: agent.clientId, refresh_token: agent.refresh_token })) });
      setOutput({ status: 200, text: "Issued a new access token and rotated the refresh token." });
    } catch (e) { keep(null); throw e; }
  });
  const disconnect = run(async () => {
    await revokeToken(agent.clientId, agent.refresh_token);
    keep(null); setOutput(null); onChange();
  });

  const granted = agent ? agent.scope.split(" ") : [];

  return (
    <section className="panel stack">
      <h2>Try it as an agent</h2>
      <Alert>{error}</Alert>
      {!agent ? (
        <form className="stack" onSubmit={connect}>
          <p className="muted">This test agent registers itself and asks for a scoped token, the same way an MCP client does.</p>
          {config.scopes.map((s) => (
            <label key={s.scope} className="check top">
              <input type="checkbox" checked={picked.includes(s.scope)} onChange={(e) => setPicked(e.target.checked ? [...picked, s.scope] : picked.filter((p) => p !== s.scope))} />
              <span><code>{s.scope}</code><br /><span className="muted small">{s.description}</span></span>
            </label>
          ))}
          <button className="btn primary" disabled={busy || !picked.length}>Connect test agent</button>
        </form>
      ) : (
        <>
          <div className="row"><span>Granted:</span>{granted.map((s) => <span className="badge paid" key={s}>{s}</span>)}</div>
          <form className="stack" onSubmit={call}>
            <label>Tool
              <select value={toolName} onChange={(e) => { setToolName(e.target.value); setArgs(sample(e.target.value)); setOutput(null); }}>
                {config.tools.map((t) => <option key={t.name} value={t.name}>{t.name}{t.requiredScope && !granted.includes(t.requiredScope) ? ` (needs ${t.requiredScope})` : ""}</option>)}
              </select>
            </label>
            <label>Arguments (JSON)<textarea className="mono" rows={6} value={args} onChange={(e) => setArgs(e.target.value)} /></label>
            <div className="row">
              <button className="btn primary" disabled={busy}>Run tool</button>
              <button type="button" className="btn" disabled={busy} onClick={refresh}>Refresh token</button>
              <button type="button" className="btn danger" disabled={busy} onClick={disconnect}>Disconnect</button>
            </div>
          </form>
          {output && (
            <div className="stack">
              <strong className={output.failed ? "bad" : "ok"}>{output.failed ? "Failed" : "Success"} · HTTP {output.status}</strong>
              {output.url && <a className="btn primary" href={output.url}>Open payment page</a>}
              <pre>{output.text}</pre>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default function AgentsPage() {
  const { user, ready, config, configError } = useApp();
  const [grants, setGrants] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const load = useCallback(() => {
    if (user) api("/api/grants").then((r) => setGrants(r.grants), (e) => setError(e.message));
  }, [user]);
  useEffect(load, [load]);

  async function revoke(id) {
    try { await api(`/api/grants/${id}`, { method: "DELETE" }); load(); } catch (e) { setError(e.message); }
  }

  if (!config) return configError ? <Alert>{configError}</Alert> : <p className="muted">Loading…</p>;

  return (
    <div className="stack">
      <h1>AI agents</h1>
      <p className="muted">Agents connect over MCP and sign in with OAuth 2.1. You approve each permission, and you can revoke access at any time.</p>
      <section className="panel stack">
        <h2>Connect an MCP client</h2>
        <p>Add this URL as a remote MCP server (Streamable HTTP) in your AI client. The client opens the sign-in page for you.</p>
        <div className="row">
          <code className="url">{config.mcpUrl}</code>
          <button className="btn" onClick={() => navigator.clipboard?.writeText(config.mcpUrl).then(() => setCopied(true))}>{copied ? "Copied" : "Copy"}</button>
        </div>
        <div className="scroll">
          <table>
            <thead><tr><th>Tool</th><th>Required scope</th></tr></thead>
            <tbody>{config.tools.map((t) => <tr key={t.name}><td><code>{t.name}</code></td><td>{t.requiredScope ? <code>{t.requiredScope}</code> : "Any valid token"}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <div className="cols">
        <TestAgent config={config} onChange={load} />
        <section className="panel stack">
          <h2>Connected agents</h2>
          <Alert>{error}</Alert>
          {!ready ? <p className="muted">Loading…</p> : !user ? <button className="btn" onClick={() => signIn()}>Sign in to manage agents</button>
            : !grants ? <p className="muted">Loading…</p> : grants.length === 0 ? <p className="muted">No agents have access to your account.</p> : (
              <ul className="list">
                {grants.map((g) => (
                  <li key={g.id}>
                    <div className="stack tight">
                      <strong>{g.clientName}</strong>
                      <div className="row">{g.scopes.map((s) => <span className="badge" key={s}>{s}</span>)}</div>
                      <span className="muted small">Connected {new Date(g.createdAt).toLocaleString()}</span>
                    </div>
                    <button className="btn danger" onClick={() => revoke(g.id)}>Revoke</button>
                  </li>
                ))}
              </ul>
            )}
        </section>
      </div>
    </div>
  );
}
