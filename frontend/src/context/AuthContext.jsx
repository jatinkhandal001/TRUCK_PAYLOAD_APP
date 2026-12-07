import { createContext, useContext, useEffect, useState } from "react";
import * as authApi from "../api/authApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem("fleet_user");
      const token = localStorage.getItem("fleet_access_token");
      return raw && token ? JSON.parse(raw) : null;
    } catch {
      localStorage.removeItem("fleet_user");
      localStorage.removeItem("fleet_access_token");
      return null;
    }
  });

  // Re-sync the stored profile so role/name changes made by an admin apply without a manual re-login.
  useEffect(() => {
    if (!localStorage.getItem("fleet_access_token")) return;
    authApi.getMe().then(({ data }) => {
      localStorage.setItem("fleet_user", JSON.stringify(data));
      setUser(data);
    }).catch(() => {});
  }, []);

  const finishAuth = (data) => {
    localStorage.setItem("fleet_access_token", data.access_token);
    localStorage.setItem("fleet_user", JSON.stringify(data.user));
    setUser(data.user);
  };

  const login = async (credentials) => finishAuth((await authApi.login(credentials)).data);
  const register = async (details) => {
    await authApi.register(details);
    await login({ email: details.email, password: details.password });
  };
  const logout = () => {
    localStorage.removeItem("fleet_access_token");
    localStorage.removeItem("fleet_user");
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, register, logout, setProfile: (data) => { localStorage.setItem("fleet_user", JSON.stringify(data)); setUser(data); } }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
