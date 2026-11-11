import React from 'react';
import { AuthProvider, useAuth } from './AuthContext';
import AuthPage from './pages/Authpage';
import Dashboard from './pages/Dashboard';

function AuthGate() {
  const { user } = useAuth();
  return user ? <Dashboard /> : <AuthPage />;
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}