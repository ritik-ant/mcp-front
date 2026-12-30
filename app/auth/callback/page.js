"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Alert } from "../../../components/ui";
import { finishOAuth, saveTokens } from "../../../lib/api";

export default function CallbackPage() {
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const search = window.location.search;
    window.history.replaceState(null, "", "/auth/callback");
    finishOAuth(search).then(
      (flow) => {
        if (flow.kind === "agent") {
          if (flow.tokens) sessionStorage.setItem("nl_agent", JSON.stringify({ clientId: flow.clientId, ...flow.tokens }));
          if (flow.denied) sessionStorage.setItem("nl_agent_error", flow.denied);
        } else {
          saveTokens(flow.tokens);
        }
        const to = flow.returnTo;
        router.replace(to && to.startsWith("/") && !to.startsWith("//") ? to : "/");
      },
      (e) => setError(e.message)
    );
  }, [router]);

  return (
    <div className="panel center narrow">
      {error ? <><h1>Sign-in failed</h1><Alert>{error}</Alert><Link className="btn" href="/">Back to shop</Link></> : <p>Signing you in…</p>}
    </div>
  );
}
