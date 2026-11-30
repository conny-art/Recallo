import { useState } from 'react';
import { useAuth } from '../AuthContext';
import './AuthPage.css';
//login and register page for the app

const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+\.[^\s@]+$/;

const TEXT = {
  login: { title: 'Welcome back', subtitle: 'Enter your details to continue.', submit: 'Log in' },
  register: { title: 'Create your account', subtitle: 'Register to start tracking your subjects.', submit: 'Create account' },
  forgot: { title: 'Forgot password?', subtitle: 'Enter the email address associated with your account.', submit: 'Continue' },
};

function Field({ label, type = 'text', value, onChange, autoComplete, placeholder }) {
  return (
    <label className="auth-field">
      <span className="auth-label">{label}</span>
      <input
        className="auth-input"
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        placeholder={placeholder}
      />
    </label>
  );
}

export default function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot'
  const [resetSubmitted, setResetSubmitted] = useState(false);
  const [remember, setRemember] = useState(true);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';
  const isForgotPassword = mode === 'forgot';
  const text = TEXT[mode];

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
      else await login(email, password, remember);
      // On success the session is saved and App swaps to the dashboard.
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="auth">
      {/* Brand panel */}
      <div className="auth-brand">
        <div className="auth-logo">
          <span className="auth-logo-mark" aria-hidden="true">
            R
          </span>
          <span>Recallo</span>
        </div>
      
      <div>
        <h1 className="auth-brand-title">
          {isRegister ? 'Start college already knowing what\'s ahead' : 'Your whole semester, organized by topic'}
        </h1>
        <p className="auth-brand-text">
          Upload a syllabus, add materials as they come, and quiz yourself on the topics you need to know. Reclaim your time and focus on what matters.
        </p>
      </div>
      
      <p className="auth-brand-footer">&copy; 2026 Recallo</p>
      </div>


      <div className="auth-main">
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {resetSubmitted ? (
            <>
              <h2 className="auth-title">Check your email</h2>
              <p className="auth-subtitle">
                If an account exists for {email.trim()}, password reset instructions will be sent.
              </p>
              <output className="auth-notice">
                Frontend preview only: no email has been sent yet.
              </output>
              <button className="auth-submit" type="button" onClick={returnToLogin}>
                Back to log in
              </button>
            </>
          ) : (
            <>
              <h2 className="auth-title">{text.title}</h2>
              <p className="auth-subtitle">{text.subtitle}</p>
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
                    <Field label="Confirm password" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password"
                      placeholder="Repeat your password" 
                    />
                  )}
                  {!isRegister && (
                    <div className="auth-options-row">
                      <label className="auth-check">
                        <input
                          type="checkbox"
                          checked={remember}
                          onChange={(e) => setRemember(e.target.checked)}
                        />
                        <span>Remember me</span>
                      </label>
                        <button className="auth-link" type="button" onClick={showForgotPassword}>
                          Forgot password?
                        </button>
                    </div>
                  )}
                  
                </>
              )}

              {error && (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              )}

              <button className="auth-submit" type="submit" disabled={loading}>
                {loading ? 'Please wait...' : text.submit}
              </button>

              {isForgotPassword ? (
                <p className="auth-switch">
                  Remember your password?{' '}
                  <button className="auth-link auth-link-strong" type="button" onClick={returnToLogin}>
                    Log in
                  </button>
                </p>
              ) : (
                <p className="auth-switch">
                  {isRegister ? 'Already have an account? ' : 'New to Recallo? '}
                  <button className="auth-link auth-link-strong" type="button" onClick={switchMode}>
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
