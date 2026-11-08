import React, { createContext, useContext, useState } from 'react';
import * as authApi from './api/auth';
 
const SESSION_KEY = 'adaptilearn_session';
const AuthContext = createContext(null);
 
function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}
 
export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession);
 
  const save = (data) => {
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(data));
    } catch {
      /* storage unavailable: session lasts until the page is closed */
    }
    setSession(data);
  };
 
  const login = async (email, password) => save(await authApi.login(email, password));
  const register = async (fullName, email, password) =>
    save(await authApi.register(fullName, email, password));
 
  const logout = () => {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    setSession(null);
  };
 
  const value = {
    user: session?.user ?? null,
    token: session?.token ?? null,
    login,
    register,
    logout,
  };
 
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
 
export function useAuth() {
  return useContext(AuthContext);
}
 