"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { api, AUTH_EVENT, hasSession } from "../lib/api";

const Ctx = createContext({ user: null, ready: false, config: null, configError: "" });
export const useApp = () => useContext(Ctx);

export function AppProvider({ children }) {
  const [state, setState] = useState({ user: null, ready: false });
  const [config, setConfig] = useState(null);
  const [configError, setConfigError] = useState("");

  useEffect(() => {
    api("/api/config").then(setConfig, (e) => setConfigError(e.message));
    let alive = true;
    const load = async () => {
      let user = null;
      if (hasSession()) user = await api("/api/me").then((r) => r.user, () => null);
      if (alive) setState({ user, ready: true });
    };
    load();
    window.addEventListener(AUTH_EVENT, load);
    window.addEventListener("storage", load);
    return () => {
      alive = false;
      window.removeEventListener(AUTH_EVENT, load);
      window.removeEventListener("storage", load);
    };
  }, []);

  return <Ctx.Provider value={{ ...state, config, configError }}>{children}</Ctx.Provider>;
}
