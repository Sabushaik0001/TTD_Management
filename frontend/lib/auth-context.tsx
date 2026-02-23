"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface AuthState {
  username: string | null;
  role: string | null;
}

interface AuthContextType extends AuthState {
  setAuth: (username: string, role: string) => void;
  clearAuth: () => void;
}

const AuthContext = createContext<AuthContextType>({
  username: null,
  role: null,
  setAuth: () => {},
  clearAuth: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuthState] = useState<AuthState>({ username: null, role: null });

  useEffect(() => {
    const username = localStorage.getItem("ttd_username");
    const role = localStorage.getItem("ttd_role");
    if (username && role) setAuthState({ username, role });
  }, []);

  const setAuth = (username: string, role: string) => {
    localStorage.setItem("ttd_username", username);
    localStorage.setItem("ttd_role", role);
    setAuthState({ username, role });
  };

  const clearAuth = () => {
    localStorage.removeItem("ttd_username");
    localStorage.removeItem("ttd_role");
    setAuthState({ username: null, role: null });
  };

  return (
    <AuthContext.Provider value={{ ...auth, setAuth, clearAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
