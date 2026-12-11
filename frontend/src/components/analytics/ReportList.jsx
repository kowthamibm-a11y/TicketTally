import React, { useState, useEffect } from 'react';
import api from '../../services/api';
import EmptyState from '../common/EmptyState';

const emptyDraft = { name: '', type: 'ANALYTICS', content: '', eventId: '' };

const ReportList = ({ history }) => {
  const [reports, setReports] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (!message) {
      return undefined;
    }
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  const loadReports = async () => {
    try {
      const req = api.get('/api/reports');
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        setReports(Array.isArray(res.data) ? res.data : []);
      }
    } catch (err) {
      setError('Network Failure');
    }
  };

  useEffect(() => {
    loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateDraft = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setDraft(emptyDraft);
  };

  const startEdit = (report) => {
    setDraft({
      name: report.name || '',
      type: report.type || report.reportType || 'ANALYTICS',
      content: report.content || '',
      eventId: report.event && report.event.id ? String(report.event.id) : '',
    });
    setEditingId(report.id);
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name: draft.name,
        type: draft.type,
        content: draft.content,
      };
      if (draft.eventId) {
        payload.event = { id: Number(draft.eventId) };
      }
      const req = editingId
        ? api.put(`/api/reports/${editingId}`, payload)
        : api.post('/api/reports', payload);
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        setReports((prev) =>
          editingId
            ? prev.map((report) => (report.id === editingId ? res.data : report))
            : [...prev, res.data]
        );
        setMessage(`${res.data.name} ${editingId ? 'updated' : 'created'}.`);
        closeForm();
      }
    } catch (err) {
      if (!err || !err.response) {
        setError((err && err.friendlyMessage) || 'Network Failure');
      } else {
        const data = err.response.data;
        setError(
          data && data.message ? data.message : 'Could not save the report.'
        );
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (report) => {
    if (!window.confirm(`Delete "${report.name}"? This cannot be undone.`)) {
      return;
    }
    try {
      const req = api.delete(`/api/reports/${report.id}`);
      const res = await (req || Promise.resolve());
      if (res) {
        setReports((prev) => prev.filter((item) => item.id !== report.id));
        setMessage(`${report.name} deleted.`);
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

  const knownTypes = Array.from(
    new Set(
      reports
        .map((report) => report.type || report.reportType)
        .filter(Boolean)
    )
  ).sort();

  const visibleReports = reports.filter(
    (report) =>
      !typeFilter ||
      report.type === typeFilter ||
      report.reportType === typeFilter
  );

  return (
    <div className="report-list">
      <h2>Analytics Reports</h2>
      {message && <div className="feedback" role="status">{message}</div>}
      {error && <div className="error" role="alert">{error}</div>}
      <div className="report-toolbar">
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          aria-label="Filter by report type"
        >
          <option value="">All Types</option>
          {knownTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="primary-btn"
          onClick={() => (showForm ? closeForm() : setShowForm(true))}
        >
          {showForm ? 'Close' : '+ New Report'}
        </button>
      </div>
      {showForm && (
        <form className="report-form" onSubmit={handleSave}>
          <label htmlFor="report-name">Report Name</label>
          <input
            id="report-name"
            type="text"
            name="reportName"
            autoComplete="off"
            placeholder="e.g. August Sales Summary"
            value={draft.name}
            onChange={(e) => updateDraft('name', e.target.value)}
            required
          />
          <label htmlFor="report-type">Type</label>
          <select
            id="report-type"
            value={draft.type}
            onChange={(e) => updateDraft('type', e.target.value)}
          >
            <option value="ANALYTICS">ANALYTICS</option>
            <option value="SECURITY">SECURITY</option>
            <option value="SALES">SALES</option>
            <option value="ATTENDANCE">ATTENDANCE</option>
            <option value="REVENUE">REVENUE</option>
          </select>
          <label htmlFor="report-event">Event ID (optional)</label>
          <input
            id="report-event"
            type="number"
            name="eventId"
            inputMode="numeric"
            autoComplete="off"
            min="1"
            placeholder="Leave blank for a general report"
            value={draft.eventId}
            onChange={(e) => updateDraft('eventId', e.target.value)}
          />
          <label htmlFor="report-content">Content</label>
          <textarea
            id="report-content"
            rows="3"
            placeholder="What does this report say?"
            value={draft.content}
            onChange={(e) => updateDraft('content', e.target.value)}
            required
          />
          <div className="form-actions">
            <button type="submit" className="primary-btn" disabled={saving}>
              {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Report'}
            </button>
            <button
              type="button"
              className="ghost-btn"
              onClick={closeForm}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      {visibleReports.length === 0 && (
        <EmptyState message="No reports match this filter." />
      )}
      <ul>
        {visibleReports.map((report, index) => (
          <li key={report.id || index}>
            <span>{report.name}</span>
            <span>{report.type || report.reportType}</span>
            <button
              type="button"
              className="edit-btn"
              aria-label={`Edit ${report.name}`}
              onClick={() => startEdit(report)}
            >
              Edit
            </button>
            <button
              type="button"
              aria-label={`Delete ${report.name}`}
              onClick={() => handleDelete(report)}
            >
              {'\u{1F5D1}'}
            </button>
          </li>
        ))}
      </ul>
      {Array.isArray(history) && (
        <div className="report-history">
          {history.length === 0 ? (
            <EmptyState message="No gate activity linked to these reports." />
          ) : (
            <ul>
              {history.map((entry, index) => (
                <li key={entry.id || index}>
                  <span>{entry.result}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};

export default ReportList;
