import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import { can } from '../../permissions';
import EmptyState from '../common/EmptyState';

const money = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const emptyDraft = {
  fullName: '',
  username: '',
  email: '',
  password: '',
  role: 'TICKET_HOLDER',
};

const UserList = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const currentUser = useSelector((state) =>
    state.auth ? state.auth.user : null
  );
  const mayManage = !currentUser || can(currentUser, 'users');

  useEffect(() => {
    if (!message) {
      return undefined;
    }
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const req = api.get('/api/users');
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        setUsers(Array.isArray(res.data) ? res.data : []);
      }
    } catch (err) {
      setError('Network Failure');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (id, email) => {
    if (!window.confirm(`Delete ${email}? This cannot be undone.`)) {
      return;
    }
    try {
      const req = api.delete(`/api/users/${id}`);
      const res = await (req || Promise.resolve());
      if (res) {
        setUsers((prev) => prev.filter((user) => user.id !== id));
        setMessage(`${email} deleted.`);
      }
    } catch (err) {
      const data = err && err.response && err.response.data;
      setError(
        (data && data.message) ||
          (err && err.friendlyMessage) ||
          'Network Failure'
      );
    }
  };

  const updateDraft = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setDraft(emptyDraft);
    setError(null);
  };

  const handleTopUp = async (user) => {
    const raw = window.prompt(
      `Add money to ${user.fullName || user.email}'s wallet (current ${money.format(
        user.walletBalance || 0
      )}). Amount:`,
      '500'
    );
    if (raw == null) {
      return;
    }
    const amount = Number(raw);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter an amount greater than zero.');
      return;
    }
    try {
      const req = api.post(`/api/users/${user.id}/wallet`, { amount });
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        setUsers((prev) => prev.map((u) => (u.id === user.id ? res.data : u)));
        setMessage(
          `${money.format(amount)} added - ${res.data.email} now has ${money.format(
            res.data.walletBalance || 0
          )}.`
        );
        window.dispatchEvent(new Event('tickettally:wallet'));
      }
    } catch (err) {
      const data = err && err.response && err.response.data;
      setError(
        (data && data.message) ||
          (err && err.friendlyMessage) ||
          'Network Failure'
      );
    }
  };

  const startEdit = async (id) => {
    setError(null);
    try {
      const req = api.get(`/api/users/${id}`);
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        setDraft({ ...emptyDraft, ...res.data, password: '' });
        setEditingId(id);
        setShowForm(true);
      }
    } catch (err) {
      setError((err && err.friendlyMessage) || 'Network Failure');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = editingId && !draft.password
        ? { ...draft, password: undefined }
        : draft;
      const req = editingId
        ? api.put(`/api/users/${editingId}`, payload)
        : api.post('/api/users', payload);
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        setUsers((prev) =>
          editingId
            ? prev.map((user) => (user.id === editingId ? res.data : user))
            : [...prev, res.data]
        );
        setMessage(`${res.data.email} ${editingId ? 'updated' : 'added'}.`);
        closeForm();
      }
    } catch (err) {
      if (!err || !err.response) {
        setError((err && err.friendlyMessage) || 'Network Failure');
      } else {
        const data = err.response.data;
        setError(data && data.message ? data.message : 'Could not save user.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading user records…</div>;
  }

  return (
    <div className="user-list">
      <h2>User Management</h2>
      {mayManage && (
        <button
          type="button"
          className="primary-btn"
          onClick={() => (showForm ? closeForm() : setShowForm(true))}
        >
          {showForm ? 'Close' : '+ Add User'}
        </button>
      )}
      {message && <div className="feedback" role="status">{message}</div>}
      {error && <div className="error" role="alert">{error}</div>}
      {showForm && (
        <form className="user-form" onSubmit={handleSave}>
          <label htmlFor="new-user-name">Full Name</label>
          <input
            id="new-user-name"
            type="text"
            name="fullName"
            autoComplete="off"
            placeholder="e.g. Alice Organizer"
            value={draft.fullName}
            onChange={(e) => updateDraft('fullName', e.target.value)}
            required
          />
          <label htmlFor="new-user-username">Username</label>
          <input
            id="new-user-username"
            type="text"
            name="username"
            autoComplete="off"
            spellCheck={false}
            placeholder="e.g. alice"
            value={draft.username}
            onChange={(e) => updateDraft('username', e.target.value)}
            required
          />
          <label htmlFor="new-user-email">Email</label>
          <input
            id="new-user-email"
            type="email"
            name="email"
            autoComplete="off"
            spellCheck={false}
            placeholder="e.g. alice@email.com"
            pattern="[^@\s]+@email\.com"
            title="Must end with @email.com"
            value={draft.email}
            onChange={(e) => updateDraft('email', e.target.value)}
            required
          />
          <label htmlFor="new-user-password">Password</label>
          <input
            id="new-user-password"
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder={editingId ? 'Leave blank to keep current' : 'At least 6 characters'}
            minLength={6}
            value={draft.password}
            onChange={(e) => updateDraft('password', e.target.value)}
            required={!editingId}
          />
          <label htmlFor="new-user-role">Role</label>
          <select
            id="new-user-role"
            value={draft.role}
            onChange={(e) => updateDraft('role', e.target.value)}
          >
            <option value="TICKET_HOLDER">TICKET_HOLDER</option>
            <option value="GATE_CONTROLLER">GATE_CONTROLLER</option>
            <option value="EVENT_ORGANIZER">EVENT_ORGANIZER</option>
            <option value="SYSTEM_ADMIN">SYSTEM_ADMIN</option>
          </select>
          <div className="form-actions">
            <button type="submit" className="primary-btn" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create User'}
            </button>
            <button type="button" className="ghost-btn" onClick={closeForm}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {users.length === 0 && <EmptyState message="No users yet." />}
      <ul>
        {users.map((user) => {
          const isMe =
            !!currentUser &&
            (user.email === currentUser.email ||
              user.username === currentUser.username);

          return (
            <li key={user.id} className="user-row">
              <span>{user.email}</span>
              <span>{user.fullName}</span>
              {user.role && (
                <span className="badge badge-draft">
                  {String(user.role).replace(/_/g, ' ')}
                </span>
              )}
              {isMe && <span className="badge badge-upcoming">You</span>}
              {user.walletBalance != null && (
                <span className="user-wallet">{money.format(user.walletBalance)}</span>
              )}
              {mayManage && (
                <button
                  type="button"
                  className="edit-btn"
                  aria-label={`Top up wallet for ${user.email}`}
                  onClick={() => handleTopUp(user)}
                >
                  + Money
                </button>
              )}
              {mayManage && (
                <button
                  type="button"
                  className="edit-btn"
                  aria-label={`Edit ${user.email}`}
                  onClick={() => startEdit(user.id)}
                >
                  Edit
                </button>
              )}
              {mayManage && !isMe && (
                <button
                  type="button"
                  aria-label={`Delete ${user.email}`}
                  onClick={() => handleDelete(user.id, user.email)}
                >
                  {'\u{1F5D1}'}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default UserList;
