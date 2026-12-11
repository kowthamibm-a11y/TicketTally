import React, { useState, useRef, useEffect } from 'react';
import api from '../../services/api';

const empty = { currentPassword: '', newPassword: '', confirmPassword: '' };

const ChangePassword = ({ open, onClose, onChanged }) => {
  const ref = useRef(null);
  const [draft, setDraft] = useState(empty);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) {
      return;
    }
    if (open && !dialog.open && dialog.showModal) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const update = (field, value) =>
    setDraft((prev) => ({ ...prev, [field]: value }));

  const close = () => {
    setDraft(empty);
    setError(null);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (draft.newPassword !== draft.confirmPassword) {
      setError('The two new passwords do not match.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const req = api.post('/api/auth/change-password', draft);
      const res = await (req || Promise.resolve());
      if (res) {
        close();
        onChanged((res.data && res.data.message) || 'Password changed.');
      }
    } catch (err) {
      const data = err && err.response && err.response.data;
      setError(
        (data && data.message) ||
          (err && err.friendlyMessage) ||
          'Could not change the password.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <dialog ref={ref} className="password-dialog" onClose={close}>
      <form className="user-form" onSubmit={handleSubmit}>
        <h2>Change Password</h2>
        {error && <div className="error" role="alert">{error}</div>}
        <label htmlFor="pw-current">Current Password</label>
        <input
          id="pw-current"
          type="password"
          autoComplete="current-password"
          value={draft.currentPassword}
          onChange={(e) => update('currentPassword', e.target.value)}
          required
        />
        <label htmlFor="pw-new">New Password</label>
        <input
          id="pw-new"
          type="password"
          autoComplete="new-password"
          minLength={6}
          value={draft.newPassword}
          onChange={(e) => update('newPassword', e.target.value)}
          required
        />
        <label htmlFor="pw-confirm">Confirm New Password</label>
        <input
          id="pw-confirm"
          type="password"
          autoComplete="new-password"
          minLength={6}
          value={draft.confirmPassword}
          onChange={(e) => update('confirmPassword', e.target.value)}
          required
        />
        <div className="form-actions">
          <button type="submit" className="primary-btn" disabled={saving}>
            {saving ? 'Saving…' : 'Change Password'}
          </button>
          <button type="button" className="ghost-btn" onClick={close}>
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  );
};

export default ChangePassword;
