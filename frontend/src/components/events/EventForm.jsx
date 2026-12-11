import React, { useState } from 'react';
import api from '../../services/api';

const toLocalInput = (value) => (value ? String(value).slice(0, 16) : '');

const EventForm = ({ onClose, onSaved, event }) => {
  const editing = !!(event && event.id);
  const [title, setTitle] = useState(event ? event.title || '' : '');
  const [venue, setVenue] = useState(event ? event.venue || '' : '');
  const [startTime, setStartTime] = useState(
    toLocalInput(event && event.startTime)
  );
  const [imageUrl, setImageUrl] = useState(event ? event.imageUrl || '' : '');
  const [description, setDescription] = useState(
    event ? event.description || '' : ''
  );
  const [category, setCategory] = useState(event ? event.category || '' : '');
  const [language, setLanguage] = useState(event ? event.language || '' : '');
  const [ageRating, setAgeRating] = useState(event ? event.ageRating || '' : '');
  const [durationMinutes, setDurationMinutes] = useState(
    event && event.durationMinutes ? String(event.durationMinutes) : ''
  );
  const [status, setStatus] = useState(
    event ? event.status || 'PUBLISHED' : 'PUBLISHED'
  );
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const payload = {
      title,
      venue,
      startTime,
      status,
      imageUrl,
      description,
      category,
      language,
      ageRating,
      durationMinutes: durationMinutes ? Number(durationMinutes) : null,
    };
    try {
      const req = editing
        ? api.put(`/api/events/${event.id}`, payload)
        : api.post('/api/events', payload);
      const res = await (req || Promise.resolve());
      if (res) {
        if (onSaved) {
          onSaved(res.data);
        }
        if (onClose) {
          onClose();
        }
      }
    } catch (err) {
      const data = err && err.response && err.response.data;
      setError(
        (data && data.message) ||
          (err && err.friendlyMessage) ||
          'Network Failure'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="event-form" onSubmit={handleSubmit}>
      <button
        type="button"
        className="close-btn"
        aria-label="Close"
        onClick={onClose}
      >
        {'×'}
      </button>
      <h2>{editing ? 'Edit Event' : 'Create New Event'}</h2>
      {error && <div className="error" role="alert">{error}</div>}
      <label htmlFor="event-title">Event Title</label>
      <input
        id="event-title"
        type="text"
        name="title"
        autoComplete="off"
        placeholder="e.g. Summer Music Festival"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <label htmlFor="event-venue">Venue Location</label>
      <input
        id="event-venue"
        type="text"
        name="venue"
        autoComplete="off"
        placeholder="e.g. Grand Arena, NY"
        value={venue}
        onChange={(e) => setVenue(e.target.value)}
        required
      />
      <label htmlFor="event-start">Start Time *</label>
      <input
        id="event-start"
        type="datetime-local"
        name="startTime"
        value={startTime}
        onChange={(e) => setStartTime(e.target.value)}
        required
      />
      <label htmlFor="event-category">Category</label>
      <input
        id="event-category"
        type="text"
        name="category"
        autoComplete="off"
        placeholder="e.g. Music, Film, Sports"
        value={category}
        onChange={(e) => setCategory(e.target.value)}
      />
      <label htmlFor="event-duration">Runs for (minutes)</label>
      <input
        id="event-duration"
        type="number"
        min="0"
        name="durationMinutes"
        placeholder="e.g. 150"
        value={durationMinutes}
        onChange={(e) => setDurationMinutes(e.target.value)}
      />
      <label htmlFor="event-language">Language</label>
      <input
        id="event-language"
        type="text"
        name="language"
        autoComplete="off"
        placeholder="e.g. English"
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
      />
      <label htmlFor="event-age">Suitable for</label>
      <select
        id="event-age"
        value={ageRating}
        onChange={(e) => setAgeRating(e.target.value)}
      >
        <option value="">Not set</option>
        <option value="U">U — everyone</option>
        <option value="UA">UA — guidance for under 12s</option>
        <option value="A">A — adults only</option>
      </select>
      <label htmlFor="event-image">Image URL</label>
      <input
        id="event-image"
        type="url"
        name="imageUrl"
        autoComplete="off"
        placeholder="https://example.com/poster.jpg"
        value={imageUrl}
        onChange={(e) => setImageUrl(e.target.value)}
      />
      <label htmlFor="event-description">About this event</label>
      <textarea
        id="event-description"
        name="description"
        rows={3}
        placeholder="What happens, who is on, why come."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <label htmlFor="event-status">Status</label>
      <select
        id="event-status"
        value={status}
        onChange={(e) => setStatus(e.target.value)}
      >
        <option value="PUBLISHED">PUBLISHED</option>
        <option value="DRAFT">DRAFT</option>
        <option value="CANCELLED">CANCELLED</option>
      </select>
      <div className="form-actions">
        <button type="submit" className="primary-btn" disabled={saving}>
          {saving ? 'Saving…' : editing ? 'Save Changes' : 'Publish Event'}
        </button>
        <button type="button" className="ghost-btn" onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
};

export default EventForm;
