import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const STORAGE_KEY = 'swiftparcel_auth';
const EMPTY_AUTH = { customer: null, token: null, role: null };

const AuthContext = createContext(null);

// Reads the saved login (if any) so a page refresh keeps the user logged in
function loadSavedAuth() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved && saved.token ? saved : EMPTY_AUTH;
  } catch {
    return EMPTY_AUTH;
  }
}

// Global auth state: { customer, token, role } + login() and logout()
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(loadSavedAuth);

  const login = useCallback((token, customer) => {
    const next = { customer, token, role: customer.role };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setAuth(next);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setAuth(EMPTY_AUTH);
  }, []);

  const value = useMemo(() => ({ ...auth, login, logout }), [auth, login, logout]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Custom hook so components can simply call useAuth()
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return context;
}
