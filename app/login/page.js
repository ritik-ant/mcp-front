"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, saveSession } from "../../lib/api";
import { useWebMcpTool } from "../../lib/webmcp";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const webmcpStatus = useWebMcpTool("login", async (input) => {
    const nextEmail = input.email ?? "";
    const nextPassword = input.password ?? "";
    setEmail(nextEmail);
    setPassword(nextPassword);
    setError("");
    try {
      const session = await api("/api/login", {
        method: "POST",
        body: { email: nextEmail, password: nextPassword },
      });
      saveSession(session);
      router.push("/dashboard");
      return { token: session.token, user: session.user };
    } catch (err) {
      setError(err.message);
      throw err;
    }
  });

  async function onSubmit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const session = await api("/api/login", { method: "POST", body: { email, password } });
      saveSession(session);
      router.push("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="sheet narrow">

      <p className="eyebrow">Session</p>
      <h1>Log in </h1>
      <p className="protocol-note" data-testid="webmcp-status">
        {webmcpStatus}
      </p>
      <form className="card" onSubmit={onSubmit} data-testid="login-form">
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        {error ? (
          <p className="alert" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className="primary" disabled={pending}>
          {pending ? "Checking…" : "Log in"}
        </button>
      </form>
      <p className="switch">
        New here? <Link href="/signup">Create an account</Link>
      </p>
    </section>
  );
}
