import { createContext, useContext, useMemo, useState } from 'react';
import * as authApi from './api/auth';
 
const SESSION_KEY = 'recallo_session';
const AuthContext = createContext(null);
 
function loadSession() {
  try {
    const saved = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    return JSON.parse(saved);
  } catch {
    return null;
  }
}
 
export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadSession);
  const save = (data, remember = true) => {
    try {
      const storage = remember ? localStorage : sessionStorage;
      storage.setItem(SESSION_KEY, JSON.stringify(data));
    } catch {
      /* storage unavailable: session lasts until the page is closed */
    }
    setSession(data);
  };
 
  const login = async (email, password, remember) => save(await authApi.login(email, password), remember);
  const register = async (fullName, email, password) =>
    save(await authApi.register(fullName, email, password));

  // Save account changes on the server, then update the stored user.
  // Keeps the same storage the user logged in with (Remember me or not).
  const updateAccount = async (changes) => {
    const user = await authApi.updateAccount(session.user.id, changes);
    let remembered = true;
    try {
      remembered = localStorage.getItem(SESSION_KEY) !== null;
    } catch {
      /* storage unavailable */
    }
    save({ ...session, user }, remembered);
    return user;
  };

  const logout = () => {
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* ignore */
    }
    setSession(null);
  };
 
  const value = useMemo(() => ({
    user: session?.user || null,
    token: session?.token || null,
    login,
    register,
    updateAccount,
    logout,
  }), [session],
);
 
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
 
export function useAuth() {
  return useContext(AuthContext);
}
 