import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const STORAGE_KEY = 'swiftparcel_auth';

function getStoredAuth() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const stored = getStoredAuth();
  const [customer, setCustomer] = useState(stored?.customer || null);
  const [token, setToken] = useState(stored?.token || null);
  const [role, setRole] = useState(stored?.role || null);

  function login(customerData, jwtToken) {
    const userRole = customerData?.role || 'customer';
    setCustomer(customerData);
    setToken(jwtToken);
    setRole(userRole);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ customer: customerData, token: jwtToken, role: userRole })
    );
  }

  function logout() {
    setCustomer(null);
    setToken(null);
    setRole(null);
    localStorage.removeItem(STORAGE_KEY);
  }

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
