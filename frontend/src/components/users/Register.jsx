import React, { useState } from 'react';
import api from '../../services/api';

const emptyDraft = {
  fullName: '',
  email: '',
  username: '',
  password: '',
  confirmPassword: '',
  role: 'TICKET_HOLDER',
};

const EyeIcon = ({ off }) => (
  <svg
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
    <circle cx="12" cy="12" r="2.9" />
    {off && <line x1="4" y1="20" x2="20" y2="4" />}
  </svg>
);

const PasswordField = ({
  id,
  label,
  value,
  onChange,
  placeholder,
  describedBy,
  autoComplete = 'new-password',
}) => {
  const [visible, setVisible] = useState(false);

  return (
    <>
      <label htmlFor={id}>{label}</label>
      <div className="password-field">
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          minLength={6}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={describedBy}
          required
        />
        <button
          type="button"
          className="password-toggle"
          onClick={() => setVisible((shown) => !shown)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          <EyeIcon off={visible} />
        </button>
      </div>
    </>
  );
};

const Register = ({ onBackToLogin }) => {
  const [draft, setDraft] = useState(emptyDraft);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  const [saving, setSaving] = useState(false);

  const updateDraft = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const longEnough = draft.password.length >= 6;
  const hasLetterAndNumber =
    /[a-zA-Z]/.test(draft.password) && /[0-9]/.test(draft.password);
  const matches =
    draft.confirmPassword.length > 0 &&
    draft.password === draft.confirmPassword;
  const mismatch =
    draft.confirmPassword.length > 0 &&
    draft.password !== draft.confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!longEnough) {
      setError('Use at least 6 characters for your password.');
      return;
    }
    if (draft.password !== draft.confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        fullName: draft.fullName,
        email: draft.email,
        password: draft.password,
        role: draft.role,
      };
      if (draft.username) {
        payload.username = draft.username;
      }
      const req = api.post('/api/auth/register', payload);
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        setDone(res.data.username || draft.email);
        setDraft(emptyDraft);
      }
    } catch (err) {
      if (!err || !err.response) {
        setError((err && err.friendlyMessage) || 'Network Failure');
      } else {
        const data = err.response.data;
        setError(
          data && data.message ? data.message : 'Could not create the account.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="login-container">
      <h1>Create an account</h1>
      {done ? (
        <div className="register-done">
          <div className="feedback" role="status">Account created for {done}.</div>
          <button type="button" className="primary-btn" onClick={onBackToLogin}>
            Go to sign in
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <label htmlFor="register-name">Full Name</label>
          <input
            id="register-name"
            type="text"
            name="fullName"
            autoComplete="name"
            placeholder="e.g. Alice Organizer"
            value={draft.fullName}
            onChange={(e) => updateDraft('fullName', e.target.value)}
            required
          />
          <label htmlFor="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            name="email"
            autoComplete="email"
            spellCheck={false}
            placeholder="e.g. alice@email.com"
            pattern="[^@\s]+@email\.com"
            title="The address must end with @email.com"
            value={draft.email}
            onChange={(e) => updateDraft('email', e.target.value)}
            required
          />
          <label htmlFor="register-username">Username (optional)</label>
          <input
            id="register-username"
            type="text"
            name="username"
            autoComplete="username"
            spellCheck={false}
            placeholder="Defaults to your email"
            value={draft.username}
            onChange={(e) => updateDraft('username', e.target.value)}
          />
          <PasswordField
            id="register-password"
            label="Password"
            placeholder="At least 6 characters"
            value={draft.password}
            onChange={(value) => updateDraft('password', value)}
            describedBy="register-password-rules"
          />
          <ul className="password-rules" id="register-password-rules">
            <li className={longEnough ? 'is-met' : undefined}>
              At least 6 characters
            </li>
            <li className={hasLetterAndNumber ? 'is-met' : undefined}>
              A letter and a number
            </li>
          </ul>
          <PasswordField
            id="register-confirm"
            label="Confirm Password"
            placeholder="Type it again"
            value={draft.confirmPassword}
            onChange={(value) => updateDraft('confirmPassword', value)}
            describedBy="register-confirm-status"
          />
          <p
            className={`password-match${matches ? ' is-met' : ''}`}
            id="register-confirm-status"
            role="status"
          >
            {mismatch
              ? 'The two passwords do not match.'
              : matches
              ? 'Passwords match.'
              : ''}
          </p>
          <label htmlFor="register-role">Role</label>
          <select
            id="register-role"
            value={draft.role}
            onChange={(e) => updateDraft('role', e.target.value)}
          >
            <option value="TICKET_HOLDER">TICKET_HOLDER</option>
            <option value="GATE_CONTROLLER">GATE_CONTROLLER</option>
            <option value="EVENT_ORGANIZER">EVENT_ORGANIZER</option>
            <option value="SYSTEM_ADMIN">SYSTEM_ADMIN</option>
          </select>
          {error && <div className="error" role="alert">{error}</div>}
          <button
            type="submit"
            className="primary-btn"
            disabled={saving || !longEnough || !matches}
          >
            {saving ? 'Creating…' : 'Create Account'}
          </button>
          <button type="button" className="ghost-btn" onClick={onBackToLogin}>
            Back to sign in
          </button>
        </form>
      )}
    </div>
  );
};

export default Register;
