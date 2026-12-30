"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Alert, RequireAuth, Status } from "../../../components/ui";
import { api, formatMoney } from "../../../lib/api";

function Order() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setBusy(true);
    try {
      setOrder((await api(`/api/orders/${encodeURIComponent(id)}`)).order);
      setError("");
    } catch (e) { setError(e.message); }
    setBusy(false);
  }, [id]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="narrow stack">
      <Link href="/orders">← All orders</Link>
      <Alert>{error}</Alert>
      {!order ? !error && <p className="muted">Checking payment…</p> : (
        <div className="panel stack">
          <div className="row between"><h1>{order.status === "paid" ? "Payment received" : "Order"}</h1><Status status={order.status} /></div>
          <dl className="facts">
            <dt>Product</dt><dd><Link href={`/products/${order.productId}`}>{order.quantity} × {order.productName}</Link></dd>
            <dt>Total</dt><dd>{formatMoney(order.amount, order.currency)}</dd>
            <dt>Placed</dt><dd>{new Date(order.createdAt).toLocaleString()}</dd>
            <dt>Started by</dt><dd>{order.createdBy}</dd>
            <dt>Order ID</dt><dd><code>{order.id}</code></dd>
            {order.paymentId && <><dt>Payment ID</dt><dd><code>{order.paymentId}</code></dd></>}
          </dl>
          {order.status === "pending" && (
            <div className="row">
              <a className="btn primary" href={order.checkoutUrl}>Continue to payment</a>
              <button className="btn" disabled={busy} onClick={load}>{busy ? "Checking…" : "Check status"}</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function OrderPage() {
  return <RequireAuth title="Your order"><Order /></RequireAuth>;
}
