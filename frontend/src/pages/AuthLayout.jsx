import './AuthPage.css';

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@.]+\.[^\s@]+$/;

export function Field({ label, type = 'text', value, onChange, autoComplete, placeholder }) {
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

export default function AuthLayout({ headline, children }) {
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
          <h1 className="auth-brand-title">{headline}</h1>
          <p className="auth-brand-text">
            Upload a syllabus, add materials as they come, and quiz yourself on the topics you need to know. Reclaim your time and focus on what matters.
          </p>
        </div>

        <p className="auth-brand-footer">&copy; 2026 Recallo</p>
      </div>

      <div className="auth-main">{children}</div>
    </div>
  );
}
