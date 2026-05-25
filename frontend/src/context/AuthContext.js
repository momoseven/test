import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(undefined); // undefined = loading, null = unauth, obj = auth

  const loadMe = useCallback(async () => {
    const token = localStorage.getItem("admin_token");
    if (!token) {
      setAdmin(null);
      return;
    }
    try {
      const res = await api.get("/auth/me");
      setAdmin(res.data);
    } catch {
      setAdmin(null);
    }
  }, []);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const login = async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    localStorage.setItem("admin_token", res.data.token);
    setAdmin(res.data.admin);
    return res.data;
  };

  const setup = async (email, password, name) => {
    const res = await api.post("/admin/setup", { email, password, name });
    localStorage.setItem("admin_token", res.data.token);
    setAdmin(res.data.admin);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem("admin_token");
    setAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ admin, login, setup, logout, reload: loadMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
