import { useState } from 'react';
import { AuthProvider, useAuth } from './AuthContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import Dashboard from './pages/Dashboard';

function AuthGate() {
  const { user } = useAuth();
  const [page, setPage] = useState('login'); // 'login' | 'register'

  if (user) return <Dashboard />;
  if (page === 'register') return <RegisterPage onGoToLogin={() => setPage('login')} />;
  return <LoginPage onGoToRegister={() => setPage('register')} />;
}

export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}