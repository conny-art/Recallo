import { useState } from 'react';
import { useAuth } from '../AuthContext';
import AuthLayout, { Field, EMAIL_PATTERN } from './AuthLayout';
// Login page

export default function LoginPage({ onGoToRegister }) {
  const { login } = useAuth();
  const [forgot, setForgot] = useState(false); // showing the "Forgot password?" form?
  const [resetSubmitted, setResetSubmitted] = useState(false);
  const [remember, setRemember] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const showForgotPassword = () => {
    setForgot(true);
    setError('');
    setPassword('');
    setResetSubmitted(false);
  };

  const returnToLogin = () => {
    setForgot(false);
    setError('');
    setResetSubmitted(false);
  };

  const validate = () => {
    if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address.';
    if (!forgot && !password) return 'Enter your password.';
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
    if (forgot) {
      setResetSubmitted(true);
      return;
    }
    setLoading(true);
    try {
      await login(email, password, remember);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout headline="Your whole semester, organized by topic">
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
            <h2 className="auth-title">{forgot ? 'Forgot password?' : 'Welcome back'}</h2>
            <p className="auth-subtitle">
              {forgot ? 'Enter the email address associated with your account.' : 'Enter your details to continue.'}
            </p>

            <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" placeholder="you@school.edu" />

            {!forgot && (
              <>
                <Field
                  label="Password"
                  type="password"
                  value={password}
                  onChange={setPassword}
                  autoComplete="current-password"
                  placeholder="Your password"
                />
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
              </>
            )}

            {error && (
              <div className="auth-error" role="alert">
                {error}
              </div>
            )}

            <button className="auth-submit" type="submit" disabled={loading}>
              {loading ? 'Please wait...' : forgot ? 'Continue' : 'Log in'}
            </button>

            {forgot ? (
              <p className="auth-switch">
                Remember your password?{' '}
                <button className="auth-link auth-link-strong" type="button" onClick={returnToLogin}>
                  Log in
                </button>
              </p>
            ) : (
              <p className="auth-switch">
                New to Recallo?{' '}
                <button className="auth-link auth-link-strong" type="button" onClick={onGoToRegister}>
                  Create an account
                </button>
              </p>
            )}
          </>
        )}
      </form>
    </AuthLayout>
  );
}
