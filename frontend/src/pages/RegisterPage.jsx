import { useState } from 'react';
import { useAuth } from '../AuthContext';
import AuthLayout, { Field, EMAIL_PATTERN } from './AuthLayout';
// Registration page.

export default function RegisterPage({ onGoToLogin }) {
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    if (!fullName.trim()) return 'Enter your full name.';
    if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address.';
    if (password.length < 8) return 'Use a password with at least 8 characters.';
    if (password !== confirm) return 'The passwords do not match.';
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
    setLoading(true);
    try {
      await register(fullName, email, password);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout headline="Start college already knowing what's ahead">
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <h2 className="auth-title">Create your account</h2>
        <p className="auth-subtitle">Register to start tracking your subjects.</p>

        <Field label="Full name" value={fullName} onChange={setFullName} autoComplete="name" placeholder="Juan Dela Cruz" />
        <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" placeholder="you@school.edu" />
        <Field
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          placeholder="At least 8 characters"
        />
        <Field
          label="Confirm password"
          type="password"
          value={confirm}
          onChange={setConfirm}
          autoComplete="new-password"
          placeholder="Repeat your password"
        />

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <button className="auth-submit" type="submit" disabled={loading}>
          {loading ? 'Please wait...' : 'Create account'}
        </button>

        <p className="auth-switch">
          Already have an account?{' '}
          <button className="auth-link auth-link-strong" type="button" onClick={onGoToLogin}>
            Log in
          </button>
        </p>
      </form>
    </AuthLayout>
  );
}
