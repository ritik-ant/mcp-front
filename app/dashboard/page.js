"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, clearSession, readToken } from "../../lib/api";
import { useWebMcpTool } from "../../lib/webmcp";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatDay(iso) {
  const [year, month, day] = iso.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]} ${year}`;
}

function formatJoined(iso) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));
}

function todayValue() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export default function DashboardPage() {
  const router = useRouter();
  const tokenRef = useRef("");
  const [phase, setPhase] = useState("checking");
  const [me, setMe] = useState(null);
  const [users, setUsers] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [patientName, setPatientName] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [today, setToday] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [pendingDelete, setPendingDelete] = useState(null);

  useEffect(() => {
    setToday(todayValue());
    const token = readToken();
    tokenRef.current = token;
    if (!token) {
      router.replace("/login");
      return undefined;
    }

    let cancelled = false;
    Promise.all([
      api("/api/me", { token }),
      api("/api/users", { token }),
      api("/api/appointments", { token }),
    ])
      .then(([profile, directory, visits]) => {
        if (cancelled) return;
        setMe(profile.user);
        setPatientName((current) => current || profile.user.name);
        setUsers(directory.users);
        setAppointments(visits.appointments);
        setPhase("ready");
      })
      .catch(() => {
        if (cancelled) return;
        clearSession();
        router.replace("/login");
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  async function book(input) {
    const token = tokenRef.current;
    if (!token) throw new Error("Log in before booking.");
    const data = await api("/api/appointments", {
      method: "POST",
      token,
      body: {
        patientName: input.patientName,
        date: input.date,
        time: input.time,
        reason: input.reason,
      },
    });
    setAppointments((current) =>
      [...current, data.appointment].sort(
        (a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time)
      )
    );
    const ownerId = me?.id;
    setUsers((current) =>
      current.map((user) =>
        user.id === ownerId ? { ...user, appointmentCount: user.appointmentCount + 1 } : user
      )
    );
    setReason("");
    setNotice(`Booked ${formatDay(data.appointment.date)} at ${data.appointment.time}.`);
    setError("");
    return data;
  }

  const webmcpStatus = useWebMcpTool(
    "book_appointment",
    async (input) => {
      const next = {
        patientName: input.patientName ?? "",
        date: input.date ?? "",
        time: input.time ?? "",
        reason: input.reason ?? "",
      };
      setPatientName(next.patientName);
      setDate(next.date);
      setTime(next.time);
      setReason(next.reason);
      try {
        return await book(next);
      } catch (err) {
        setNotice("");
        setError(err.message);
        throw err;
      }
    },
    phase === "ready"
  );

  async function onSubmit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    setNotice("");
    try {
      await book({ patientName, date, time, reason });
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  }

  async function confirmRemove() {
    const user = pendingDelete;
    if (!user) return;
    setError("");
    try {
      await api(`/api/users/${user.id}`, { method: "DELETE", token: tokenRef.current });
      setUsers((current) => current.filter((item) => item.id !== user.id));
      setPendingDelete(null);
    } catch (err) {
      setError(err.message);
    }
  }

  if (phase !== "ready") {
    return (
      <section className="sheet">
        <p className="eyebrow">Protected</p>
        <h1>Checking your session…</h1>
      </section>
    );
  }

  return (
    <section className="sheet">
      <p className="eyebrow">Protected desk</p>
      <h1>Good to see you, {me.name}.</h1>
      <p className="protocol-note" data-testid="webmcp-status">
        {webmcpStatus} Listing and deleting people are not agent tools.
      </p>
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="notice" role="status">
          {notice}
        </p>
      ) : null}

      <div className="desk">
        <form className="card" onSubmit={onSubmit} data-testid="book-form">
          <h2>Book an appointment</h2>
          <label>
            Patient
            <input value={patientName} onChange={(event) => setPatientName(event.target.value)} required />
          </label>
          <div className="split">
            <label>
              Date
              <input type="date" value={date} min={today || undefined} onChange={(event) => setDate(event.target.value)} required />
            </label>
            <label>
              Time
              <input type="time" value={time} onChange={(event) => setTime(event.target.value)} required />
            </label>
          </div>
          <label>
            Reason
            <textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={4} required />
          </label>
          <button type="submit" className="primary" disabled={pending}>
            {pending ? "Booking…" : "Book visit"}
          </button>
        </form>

        <section className="card" aria-labelledby="visits-heading">
          <h2 id="visits-heading">Your visits</h2>
          {appointments.length === 0 ? (
            <p className="empty">No visits booked yet.</p>
          ) : (
            <ul className="rows" data-testid="appointment-list">
              {appointments.map((visit) => (
                <li key={visit.id}>
                  <strong>
                    {formatDay(visit.date)} · {visit.time}
                  </strong>
                  <span>{visit.patientName}</span>
                  <p>{visit.reason}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card directory" aria-labelledby="directory-heading">
          <h2 id="directory-heading">People</h2>
          <p className="hint">This list is part of the protected page. It is not registered with MCP or WebMCP.</p>
          {pendingDelete ? (
            <div className="confirm" role="group" aria-label={`Remove ${pendingDelete.name}`}>
              <p>
                Remove {pendingDelete.name}? Their visits are removed too.
              </p>
              <div className="confirm-actions">
                <button type="button" className="danger" onClick={confirmRemove}>
                  Remove {pendingDelete.name}
                </button>
                <button type="button" className="quiet" onClick={() => setPendingDelete(null)}>
                  Keep
                </button>
              </div>
            </div>
          ) : null}
          <ul className="rows" data-testid="user-list">
            {users.map((user) => (
              <li key={user.id}>
                <strong>{user.name}</strong>
                <span>{user.email}</span>
                <span>
                  Joined {formatJoined(user.createdAt)} · {user.appointmentCount}{" "}
                  {user.appointmentCount === 1 ? "visit" : "visits"}
                </span>
                {user.id === me.id ? (
                  <em>This is you</em>
                ) : (
                  <button type="button" className="danger" onClick={() => setPendingDelete(user)}>
                    Remove
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}
