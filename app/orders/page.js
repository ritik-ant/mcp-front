"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, RequireAuth, Status } from "../../components/ui";
import { api, formatMoney } from "../../lib/api";

function Orders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api("/api/orders").then(async (r) => {
      setOrders(r.orders);
      // Refresh recent pending orders in case a webhook was missed.
      const pending = r.orders.filter((o) => o.status === "pending").slice(0, 10);
      if (!pending.length) return;
      const fresh = await Promise.all(pending.map((o) => api(`/api/orders/${o.id}`).then((x) => x.order, () => o)));
      setOrders(r.orders.map((o) => fresh.find((f) => f.id === o.id) || o));
    }, (e) => setError(e.message));
  }, []);
  return (
    <>
      <h1>Orders</h1>
      <Alert>{error}</Alert>
      {!orders ? !error && <p className="muted">Loading…</p> : orders.length === 0 ? (
        <div className="panel center"><p>No orders yet.</p><Link className="btn primary" href="/">Browse products</Link></div>
      ) : (
        <ul className="list panel">
          {orders.map((o) => (
            <li key={o.id}>
              <div><Link href={`/orders/${o.id}`}>{o.quantity} × {o.productName}</Link><div className="muted small">{new Date(o.createdAt).toLocaleString()} · via {o.createdBy}</div></div>
              <div className="row"><strong>{formatMoney(o.amount, o.currency)}</strong><Status status={o.status} /></div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function OrdersPage() {
  return <RequireAuth title="Your orders"><Orders /></RequireAuth>;
}
