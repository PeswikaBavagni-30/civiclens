import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import toast from "react-hot-toast";
import i18n from "./i18n";
import api, { API_ORIGIN } from "./api";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
export const homeOf = (u) => ({ admin: "/admin", officer: "/officer", user: "/dashboard" })[u?.role] || "/login";
const stored = () => { try { return JSON.parse(localStorage.getItem("user")); } catch { return null; } };

export function AuthProvider({ children }) {
  const [user, setUser] = useState(stored);
  const [tick, setTick] = useState(0);
  const login = useCallback(async (email, password) => {
    const { data } = await api.post("/users/login", { email, password });
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  }, []);
  const logout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
  }, []);
  useEffect(() => {
    window.addEventListener("session-expired", logout);
    return () => window.removeEventListener("session-expired", logout);
  }, [logout]);
  useEffect(() => {
    if (!user) return;
    if (import.meta.env.VITE_REALTIME === "off") {
      const id = setInterval(() => document.visibilityState === "visible" && setTick((t) => t + 1), 30000);
      return () => clearInterval(id);
    }
    const socket = io(API_ORIGIN || undefined, { auth: { token: localStorage.getItem("token") } });
    socket.on("issue:changed", (e) => {
      setTick((t) => t + 1);
      if (e.event === "submitted" && user.role === "user") return;
      toast(`${e.title}: ${i18n.t(e.event === "escalated" ? "escalated" : `s_${e.status}`)}`, { id: e.id });
    });
    return () => socket.disconnect();
  }, [user]);
  const value = useMemo(() => ({ user, login, logout, tick }), [user, login, logout, tick]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Fetches a URL, refetching whenever it changes or a live update arrives. */
export function useApi(url) {
  const { tick } = useAuth();
  const [state, set] = useState({ data: null, error: null, url: null });
  const [n, setN] = useState(0);
  useEffect(() => {
    let on = true;
    api.get(url).then((r) => on && set({ data: r.data, error: null, url }))
      .catch((e) => on && set({ data: null, error: e, url }));
    return () => { on = false; };
  }, [url, tick, n]);
  return { data: state.data, error: state.error, loading: state.url !== url, reload: () => setN((x) => x + 1) };
}
