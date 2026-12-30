"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signIn, signOut } from "../lib/api";
import { useApp } from "./AppContext";

export function SiteHeader() {
  const pathname = usePathname();
  const { user, ready } = useApp();
  const links = [["/", "Shop"], ...(user ? [["/sell", "Sell"], ["/orders", "Orders"]] : []), ["/agents", "AI agents"]];
  return (
    <header className="header">
      <div className="wrap header-inner">
        <Link href="/" className="brand"><span className="mark" aria-hidden="true">N</span>Northline Market</Link>
        <nav aria-label="Main">
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="account">
          {!ready ? null : user ? (
            <>
              <span className="muted">{user.name}</span>
              <button className="btn" onClick={signOut}>Sign out</button>
            </>
          ) : (
            <>
              <button className="btn" onClick={() => signIn("login")}>Sign in</button>
              <button className="btn primary" onClick={() => signIn("signup")}>Sign up</button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
