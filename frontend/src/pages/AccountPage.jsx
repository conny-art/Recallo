import { useState } from 'react';
import { useAuth } from '../AuthContext';
import DashboardPageHeading from './DashboardPageHeading';
import { EMAIL_PATTERN } from './AuthLayout';
// Account page: view and edit your name, email and password.

function ProfileCard() {
  const { user, updateAccount } = useAuth();
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const startEditing = () => {
    setFullName(user.fullName);
    setEmail(user.email);
    setError('');
    setSuccess('');
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setError('');
  };

  const validate = () => {
    if (!fullName.trim()) return 'Enter your full name.';
    if (!EMAIL_PATTERN.test(email.trim())) return 'Enter a valid email address.';
    return '';
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    if (fullName.trim() === user.fullName && email.trim().toLowerCase() === user.email) {
      setEditing(false);
      return; // nothing changed
    }
    setError('');
    setSaving(true);
    try {
      await updateAccount({ fullName, email });
      setEditing(false);
      setSuccess('Your profile has been saved.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="content-card account-card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">YOUR DETAILS</p>
          <h2>Profile information</h2>
        </div>
        {!editing && (
          <button className="primary-button" type="button" onClick={startEditing}>
            Edit account
          </button>
        )}
      </div>

      {success && !editing && <p className="subjects-success" role="status">{success}</p>}

      {editing ? (
        <form className="account-form" onSubmit={handleSave} noValidate>
          <label className="subject-form-field">
            Full name
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" autoFocus />
          </label>
          <label className="subject-form-field">
            Email address
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
          </label>

          {error && <p className="subjects-error" role="alert">{error}</p>}

          <div className="account-actions">
            <button className="secondary-button" type="button" onClick={cancelEditing} disabled={saving}>
              Cancel
            </button>
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      ) : (
        <div className="account-details">
          <div><span>Full name</span><strong>{user.fullName}</strong></div>
          <div><span>Email address</span><strong>{user.email}</strong></div>
        </div>
      )}
    </section>
  );
}

function PasswordCard() {
  const { user, updateAccount } = useAuth();
  const [editing, setEditing] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const clearFields = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirm('');
    setError('');
  };

  const startEditing = () => {
    clearFields();
    setSuccess('');
    setEditing(true);
  };

  const cancelEditing = () => {
    clearFields();
    setEditing(false);
  };

  const validate = () => {
    if (!currentPassword) return 'Enter your current password.';
    if (newPassword.length < 8) return 'Use a new password with at least 8 characters.';
    if (newPassword !== confirm) return 'The new passwords do not match.';
    return '';
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setSaving(true);
    try {
      // The backend needs name and email too, so send the current ones unchanged.
      await updateAccount({ fullName: user.fullName, email: user.email, currentPassword, newPassword });
      clearFields();
      setEditing(false);
      setSuccess('Your password has been changed.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="content-card account-card">
      <div className="section-heading">
        <div>
          <p className="eyebrow">SIGN-IN</p>
          <h2>Password</h2>
        </div>
        {!editing && (
          <button className="primary-button" type="button" onClick={startEditing}>
            Change password
          </button>
        )}
      </div>

      {success && !editing && <p className="subjects-success" role="status">{success}</p>}

      {editing ? (
        <form className="account-form" onSubmit={handleSave} noValidate>
          <label className="subject-form-field">
            Current password
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              autoFocus
            />
          </label>
          <label className="subject-form-field">
            New password
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="At least 8 characters"
            />
          </label>
          <label className="subject-form-field">
            Confirm new password
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
            />
          </label>

          {error && <p className="subjects-error" role="alert">{error}</p>}

          <div className="account-actions">
            <button className="secondary-button" type="button" onClick={cancelEditing} disabled={saving}>
              Cancel
            </button>
            <button className="primary-button" type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Update password'}
            </button>
          </div>
        </form>
      ) : (
        <div className="account-details">
          <div><span>Password</span><strong className="password-mask">••••••••••</strong></div>
        </div>
      )}
    </section>
  );
}

export default function AccountPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <>
      <DashboardPageHeading
        eyebrow="PERSONAL INFORMATION"
        title="Account"
        description="Your account details and sign-in information."
      />
      <div className="account-cards">
        <ProfileCard />
        <PasswordCard />
      </div>
    </>
  );
}
