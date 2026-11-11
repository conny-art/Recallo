import React, { useState } from 'react';
import { useAuth } from '../AuthContext';
 
const PINK = '#e8b4b8';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
 
const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '12px 14px',
  borderRadius: '14px',
  border: '1px solid #cccccc',
  backgroundColor: '#f6f6f6',
  fontSize: '14px',
  color: '#111111',
  outline: 'none',
};
 
function Field({ label, type = 'text', value, onChange, autoComplete, placeholder }) {
  return (
    <label style={{ display: 'block', marginBottom: '16px' }}>
      <span style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: 'bold', color: '#222222' }}>
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
        style={inputStyle}
      />
    </label>
  );
}
 
export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [resetSubmitted, setResetSubmitted] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';
  const isForgotPassword = mode === 'forgot';

  const switchMode = () => {
    setMode(isRegister ? 'login' : 'register');
    setError('');
    setPassword('');
    setConfirm('');
    setResetSubmitted(false);
  };

  const showForgotPassword = () => {
    setMode('forgot');
    setError('');
    setPassword('');
    setResetSubmitted(false);
  };

  const returnToLogin = () => {
    setMode('login');
    setError('');
    setResetSubmitted(false);
  };

  const validate = () => {
    if (isRegister && !fullName.trim()) return 'Enter your full name.';
    if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address.';
    if (isRegister && password.length < 8) return 'Use a password with at least 8 characters.';
    if (!isRegister && !isForgotPassword && !password) return 'Enter your password.';
    if (isRegister && password !== confirm) return 'The passwords do not match.';
    return '';
  };
 
  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    if (isForgotPassword) {
      setResetSubmitted(true);
      return;
    }
    setLoading(true);
    try {
      if (isRegister) await register(fullName, email, password);
      else await login(email, password);
      // On success the session is saved and App swaps to the dashboard.
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };
 
  return (
    <div style={{ display: 'flex', minHeight: '100vh', width: '100%', fontFamily: 'sans-serif', backgroundColor: '#ffffff', flexWrap: 'wrap' }}>
      {/* Brand panel */}
      <div style={{ flex: '1 1 320px', backgroundColor: '#e5e5e5', borderRight: '1px solid #cccccc', display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '48px' }}>
        <div style={{ width: '56px', height: '56px', borderRadius: '16px', backgroundColor: PINK, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px' }}>
          📖
        </div>
        <h1 style={{ margin: '24px 0 8px 0', fontSize: '32px', color: '#111111', textAlign: 'left' }}>AdaptiLearn</h1>
        <p style={{ margin: 0, fontSize: '16px', color: '#444444', lineHeight: 1.5, maxWidth: '360px', textAlign: 'left' }}>
          Upload your syllabus, see which topics you have mastered, and practice the ones that need review.
        </p>
      </div>
 
      <div style={{ flex: '1 1 400px', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px' }}>
        <form onSubmit={handleSubmit} noValidate style={{ width: '100%', maxWidth: '400px' }}>
          {resetSubmitted ? (
            <>
              <h2 style={{ margin: '0 0 4px 0', fontSize: '24px', color: '#111111', textAlign: 'left' }}>
                Check your email
              </h2>
              <p style={{ margin: '0 0 24px 0', fontSize: '14px', color: '#666666', textAlign: 'left' }}>
                If an account exists for {email.trim()}, password reset instructions will be sent.
              </p>
              <div role="status" style={{ marginBottom: '20px', padding: '10px 14px', borderRadius: '12px', backgroundColor: '#fff4df', color: '#664d03', fontSize: '13px', textAlign: 'left' }}>
                Frontend preview only: no email has been sent yet.
              </div>
              <button
                type="button"
                onClick={returnToLogin}
                style={{ width: '100%', padding: '12px', border: 'none', borderRadius: '20px', backgroundColor: PINK, fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}
              >
                Back to log in
              </button>
            </>
          ) : (
            <>
              <h2 style={{ margin: '0 0 4px 0', fontSize: '24px', color: '#111111', textAlign: 'left' }}>
                {isForgotPassword ? 'Forgot password?' : isRegister ? 'Create your account' : 'Log in'}
              </h2>
              <p style={{ margin: '0 0 24px 0', fontSize: '14px', color: '#666666', textAlign: 'left' }}>
                {isForgotPassword
                  ? 'Enter the email address associated with your account.'
                  : isRegister
                    ? 'Register to start tracking your subjects.'
                    : 'Welcome back. Enter your details to continue.'}
              </p>

              {isRegister && (
                <Field label="Full name" value={fullName} onChange={setFullName} autoComplete="name" placeholder="Juan Dela Cruz" />
              )}
              <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" placeholder="you@school.edu" />
              {!isForgotPassword && (
                <>
                  <Field
                    label="Password"
                    type="password"
                    value={password}
                    onChange={setPassword}
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
                  />
                  {isRegister && (
                    <Field label="Confirm password" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
                  )}
                  {!isRegister && (
                    <p style={{ margin: '-4px 0 16px 0', textAlign: 'right' }}>
                      <button
                        type="button"
                        onClick={showForgotPassword}
                        style={{ background: 'none', border: 'none', padding: 0, fontSize: '13px', color: '#111111', textDecoration: 'underline', cursor: 'pointer' }}
                      >
                        Forgot password?
                      </button>
                    </p>
                  )}
                </>
              )}

              {error && (
                <div role="alert" style={{ marginBottom: '16px', padding: '10px 14px', borderRadius: '12px', backgroundColor: '#fde3e3', color: '#8a1f1f', fontSize: '13px', textAlign: 'left' }}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{ width: '100%', padding: '12px', border: 'none', borderRadius: '20px', backgroundColor: PINK, fontWeight: 'bold', fontSize: '14px', cursor: loading ? 'default' : 'pointer', opacity: loading ? 0.7 : 1 }}
              >
                {loading ? 'Please wait...' : isForgotPassword ? 'Continue' : isRegister ? 'Create account' : 'Log in'}
              </button>

              {isForgotPassword ? (
                <p style={{ marginTop: '20px', fontSize: '13px', color: '#555555', textAlign: 'center' }}>
                  Remember your password?{' '}
                  <button
                    type="button"
                    onClick={returnToLogin}
                    style={{ background: 'none', border: 'none', padding: 0, fontWeight: 'bold', fontSize: '13px', color: '#111111', textDecoration: 'underline', cursor: 'pointer' }}
                  >
                    Log in
                  </button>
                </p>
              ) : (
                <p style={{ marginTop: '20px', fontSize: '13px', color: '#555555', textAlign: 'center' }}>
                  {isRegister ? 'Already have an account? ' : 'New to AdaptiLearn? '}
                  <button
                    type="button"
                    onClick={switchMode}
                    style={{ background: 'none', border: 'none', padding: 0, fontWeight: 'bold', fontSize: '13px', color: '#111111', textDecoration: 'underline', cursor: 'pointer' }}
                  >
                    {isRegister ? 'Log in' : 'Create an account'}
                  </button>
                </p>
              )}
            </>
          )}
        </form>
      </div>
    </div>
  );
}
 