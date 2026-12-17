"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearSession, readUser } from "../lib/api";

const links = [
  { href: "/signup", label: "Sign up" },
  { href: "/login", label: "Log in" },
  { href: "/dashboard", label: "Desk" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);

  useEffect(() => {
    setUser(readUser());
  }, [pathname]);

  function logout() {
    clearSession();
    setUser(null);
    router.push("/");
  }

  return (
    <header className="site-header">
      <Link href="/" className="brand">
        <span className="mark" aria-hidden="true" />
        Northline
      </Link>
      <nav className="nav">
        {links.map((link) => (
          <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}>
            {link.label}
          </Link>
        ))}
        {user ? (
          <button type="button" className="text-button" onClick={logout}>
            Log out
          </button>
        ) : null}
      </nav>
    </header>
  );
}
