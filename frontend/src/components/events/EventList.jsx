import React, { useState, useEffect } from 'react';
import {
  useSearchParams,
  useInRouterContext,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import api from '../../services/api';
import { setEventsLoading } from '../../store/slices/eventSlice';
import { can } from '../../permissions';
import {
  deriveLifecycle,
  deriveAvailability,
  matchesState,
  EVENT_STATES,
} from '../../eventState';
import SearchFilterBar from '../common/SearchFilterBar';
import EmptyState from '../common/EmptyState';
import EventTiers from './EventTiers';
import formatWhen from '../../formatWhen';

/* Unsplash serves whatever size is asked for, and asking is the difference
   between a 3MB original and a 30KB poster. Only its own CDN understands
   these, so an organiser's own URL is passed through untouched. */
const sized = (url, width) => {
  if (!url) {
    return null;
  }

  if (!url.startsWith('https://images.unsplash.com/')) {
    return url;
  }

  return `${url}${url.includes('?') ? '&' : '?'}auto=format&fit=crop&q=60&w=${width}`;
};

/* "2h 30m" reads faster than "150 minutes" on a listing. */
const formatRuntime = (minutes) => {
  if (!minutes) {
    return null;
  }

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;

  return [hours ? `${hours}h` : null, rest ? `${rest}m` : null]
    .filter(Boolean)
    .join(' ');
};

/* One of the six poster designs, chosen by id so an event keeps the same
   artwork on the card and on its booking page. */
const posterOf = (id) => (Number(id) || 0) % 6;

const saleState = (event, user) => {
  const lifecycle = deriveLifecycle(event);
  const live =
    !!lifecycle &&
    (lifecycle.tone === 'upcoming' || lifecycle.tone === 'ongoing');
  const onSale = (!event.status || event.status === 'PUBLISHED') && live;

  return {
    lifecycle,
    live,
    onSale,
    canBook: (!user || can(user, 'tickets:buy')) && onSale,
    blockedReason: !onSale ? 'Not on sale' : 'Your role cannot buy tickets',
  };
};

const WEEK = 7 * 24 * 60 * 60 * 1000;

/* Events are read in runs, not as one flat pile: what is on now, what opens
   this week, what is further out, what is still backstage, and what has
   closed. Each run gets its own journal. */
const JOURNALS = [
  { id: 'now', title: 'Happening now', note: 'doors are open' },
  { id: 'week', title: 'This week', note: 'the next seven days' },
  { id: 'horizon', title: 'On the horizon', note: 'book early' },
  { id: 'wings', title: 'In the wings', note: 'not on sale yet' },
  { id: 'soldout', title: 'Sold out', note: 'every seat gone' },
  { id: 'closed', title: 'Closed run', note: 'already played' },
];

const journalOf = (event, now) => {
  const lifecycle = deriveLifecycle(event, now);

  if (!lifecycle || lifecycle.tone === 'draft' || lifecycle.tone === 'cancelled') {
    return 'wings';
  }
  if (lifecycle.tone === 'ended') {
    return 'closed';
  }

  const availability = deriveAvailability(event);
  if (availability && availability.tone === 'soldout') {
    return 'soldout';
  }

  if (lifecycle.tone === 'ongoing') {
    return 'now';
  }

  return new Date(event.startTime).getTime() - now.getTime() <= WEEK
    ? 'week'
    : 'horizon';
};

const startOf = (event) => {
  const at = event.startTime ? new Date(event.startTime).getTime() : NaN;
  return Number.isNaN(at) ? Infinity : at;
};

const groupIntoJournals = (list, now = new Date()) =>
  JOURNALS.map((journal) => ({
    ...journal,
    events: list
      .filter((event) => journalOf(event, now) === journal.id)
      .sort((a, b) =>
        journal.id === 'closed'
          ? startOf(b) - startOf(a)
          : startOf(a) - startOf(b)
      ),
  })).filter((journal) => journal.events.length > 0);

const EventListView = ({
  onEdit,
  refreshKey = 0,
  params,
  setParams,
  selectedId,
  openEvent,
  closeEvent,
}) => {
  const dispatch = useDispatch();
  const { loading } = useSelector((state) => state.events);
  const user = useSelector((state) => (state.auth ? state.auth.user : null));
  const mayManage = !user || can(user, 'events:write');
  const [events, setEvents] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [number, setNumber] = useState(0);
  const [errorMessage, setErrorMessage] = useState(null);
  const [message, setMessage] = useState(null);
  const [detailEvent, setDetailEvent] = useState(null);
  const [settled, setSettled] = useState(false);

  /* Search, status and page live in the URL so a filtered list is shareable
     and survives a reload. */
  const search = params.get('q') || '';
  const statusFilter = params.get('status') || '';

  const patchParams = (patch) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.keys(patch).forEach((key) => {
          const value = patch[key];
          if (value === null || value === '' || value === 0) {
            next.delete(key);
          } else {
            next.set(key, String(value));
          }
        });
        return next;
      },
      { replace: true }
    );

  const setSearch = (value) => patchParams({ q: value });
  const setStatusFilter = (value) => patchParams({ status: value });

  const loadEvents = async (page, term) => {
    dispatch(setEventsLoading(true));
    try {
      const query = term !== undefined ? term : search;
      const params = [];
      if (page != null) {
        params.push(`page=${page}`);
      }
      if (query) {
        params.push('size=200');
      }
      const url = params.length
        ? `/api/events?${params.join('&')}`
        : '/api/events';
      const req = api.get(url);
      const res = await (req || Promise.resolve());
      if (res && res.data) {
        const data = res.data;
        setEvents(data.content || (Array.isArray(data) ? data : []));
        setTotalPages(data.totalPages || 0);
        setNumber(data.number || 0);
        patchParams({ page: data.number || 0 });
        setErrorMessage(null);
      }
    } catch (err) {
      if (err && err.response && err.response.data && err.response.data.message) {
        setErrorMessage(err.response.data.message);
      } else {
        setErrorMessage((err && err.friendlyMessage) || 'Network Failure');
      }
    } finally {
      setSettled(true);
      dispatch(setEventsLoading(false));
    }
  };

  useEffect(() => {
    // honour ?page= on a deep link or reload; a cleared search goes back to it
    const startAt = Number(params.get('page')) || 0;
    const timer = setTimeout(
      () => loadEvents(search ? null : startAt || null, search),
      search ? 350 : 0
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, refreshKey]);

  useEffect(() => {
    if (!selectedId) {
      setDetailEvent(null);
      return undefined;
    }

    const known = events.find((item) => String(item.id) === selectedId);
    if (known) {
      setDetailEvent(known);
      return undefined;
    }

    let cancelled = false;
    const loadOne = async () => {
      try {
        const req = api.get(`/api/events/${selectedId}`);
        const res = await (req || Promise.resolve());
        if (res && res.data && !cancelled) {
          setDetailEvent(res.data);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            (err && err.friendlyMessage) || 'Could not open that event.'
          );
        }
      }
    };
    loadOne();

    return () => {
      cancelled = true;
    };
  }, [selectedId, events]);

  useEffect(() => {
    if (!message) {
      return undefined;
    }
    const timer = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(timer);
  }, [message]);

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this event?')) {
      return;
    }
    try {
      const req = api.delete(`/api/events/${id}`);
      const res = await (req || Promise.resolve());
      if (res) {
        setMessage('Event deleted.');
        setEvents((prev) => prev.filter((event) => event.id !== id));
      }
    } catch (err) {
      const data = err && err.response && err.response.data;
      setErrorMessage(
        (data && data.message) ||
          (err && err.friendlyMessage) ||
          'Network Failure'
      );
    }
  };

  const handleNext = () => {
    loadEvents(number + 1);
  };

  const handlePrevious = () => {
    loadEvents(Math.max(0, number - 1));
  };

  const visibleEvents = events.filter((event) => {
    const matchesSearch =
      !search ||
      (event.title && event.title.toLowerCase().includes(search.toLowerCase()));
    return matchesSearch && matchesState(event, statusFilter);
  });

  if (selectedId) {
    const availability = deriveAvailability(detailEvent);
    const { lifecycle, live, canBook, blockedReason } = detailEvent
      ? saleState(detailEvent, user)
      : {};

    return (
      <div className="event-detail">
        <button type="button" className="back-btn" onClick={closeEvent}>
          {'\u2190'} All events
        </button>
        {errorMessage && <div className="error" role="alert">{errorMessage}</div>}
        {!detailEvent && !errorMessage && (
          <div data-testid="loader">Loading event...</div>
        )}
        {detailEvent && (
          <>
            <div className="detail-side">
              <div
                className="detail-poster"
                data-poster={posterOf(detailEvent.id)}
                data-has-image={detailEvent.imageUrl ? 'true' : undefined}
                style={
                  detailEvent.imageUrl
                    ? { '--poster': `url(${sized(detailEvent.imageUrl, 1200)})` }
                    : undefined
                }
                aria-hidden="true"
              />
              <h2>{detailEvent.title}</h2>
              <p className="detail-meta">
                {detailEvent.venue && (
                  <span className="detail-venue">{detailEvent.venue}</span>
                )}
                {detailEvent.startTime && (
                  <span className="event-date">
                    {formatWhen(detailEvent.startTime)}
                  </span>
                )}
              </p>
              <p className="detail-badges">
                {lifecycle && (
                  <span className={`badge badge-${lifecycle.tone}`}>
                    {lifecycle.label}
                  </span>
                )}
                {availability && live && (
                  <span className={`badge badge-${availability.tone}`}>
                    {availability.label}
                  </span>
                )}
              </p>
              {(detailEvent.category ||
                detailEvent.durationMinutes ||
                detailEvent.language ||
                detailEvent.ageRating) && (
                <ul className="detail-facts">
                  {detailEvent.category && (
                    <li>
                      <span className="fact-key">Category</span>
                      <span className="fact-value">{detailEvent.category}</span>
                    </li>
                  )}
                  {detailEvent.durationMinutes && (
                    <li>
                      <span className="fact-key">Runs for</span>
                      <span className="fact-value">
                        {formatRuntime(detailEvent.durationMinutes)}
                      </span>
                    </li>
                  )}
                  {detailEvent.language && (
                    <li>
                      <span className="fact-key">Language</span>
                      <span className="fact-value">{detailEvent.language}</span>
                    </li>
                  )}
                  {detailEvent.ageRating && (
                    <li>
                      <span className="fact-key">Suitable for</span>
                      <span className="fact-value">{detailEvent.ageRating}</span>
                    </li>
                  )}
                </ul>
              )}
              {detailEvent.description && (
                <>
                  <h3>About this event</h3>
                  <p className="detail-about">{detailEvent.description}</p>
                </>
              )}
            </div>
            <div className="detail-main">
              <h3>Choose your seats</h3>
              <EventTiers
                event={detailEvent}
                canBook={canBook}
                blockedReason={blockedReason}
                onBooked={() =>
                  loadEvents(search ? null : number || null, search)
                }
              />
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="event-list">
      <h2>Active Events</h2>
      <SearchFilterBar
        searchValue={search}
        onSearchChange={setSearch}
        statusValue={statusFilter}
        onStatusChange={setStatusFilter}
        statusOptions={EVENT_STATES}
      />
      {message && <div className="feedback" role="status">{message}</div>}
      {errorMessage && <div className="error" role="alert">{errorMessage}</div>}
      {(loading || !settled) && (
        <div data-testid="loader">Loading live events...</div>
      )}
      {settled && !loading && visibleEvents.length === 0 && (
        <EmptyState
          message={
            search || statusFilter
              ? 'No events match this filter.'
              : 'No events yet.'
          }
        />
      )}
      {groupIntoJournals(visibleEvents).map((journal) => (
        <section className="journal" key={journal.id} data-journal={journal.id}>
          <h3 className="journal-head">
            <span className="journal-title">{journal.title}</span>
            <span className="journal-note">{journal.note}</span>
            <span className="journal-count">{journal.events.length}</span>
          </h3>
          <ul>
            {journal.events.map((event, index) => {
              const { lifecycle, live } = saleState(event, user);
              const availability = deriveAvailability(event);
              const showAvailability = availability && live;

              return (
                <li
                  key={event.id}
                  className="event-card"
                  onClick={() => openEvent(event.id)}
                  data-poster={posterOf(event.id)}
                  data-has-image={event.imageUrl ? 'true' : undefined}
                  style={
                    event.imageUrl
                      ? {
                          '--i': index,
                          '--poster': `url(${sized(event.imageUrl, 600)})`,
                        }
                      : { '--i': index }
                  }
                >
                  <button type="button" className="event-open">
                    {event.title}
                  </button>
                  <span className="event-date">
                    {event.startTime ? formatWhen(event.startTime) : ''}
                    {event.category && (
                      <span className="event-category">{event.category}</span>
                    )}
                  </span>
                  {lifecycle && (
                    <span className={`badge badge-${lifecycle.tone}`}>
                      {lifecycle.label}
                    </span>
                  )}
                  {showAvailability && (
                    <span className={`badge badge-${availability.tone}`}>
                      {availability.label}
                    </span>
                  )}
                  {mayManage && onEdit && (
                    <button
                      type="button"
                      className="edit-btn"
                      onClick={(clickEvent) => {
                        clickEvent.stopPropagation();
                        onEdit(event);
                      }}
                    >
                      Edit
                    </button>
                  )}
                  {mayManage && (
                    <button
                      type="button"
                      aria-label={`Delete ${event.title}`}
                      onClick={(clickEvent) => {
                        clickEvent.stopPropagation();
                        handleDelete(event.id);
                      }}
                    >
                      {'\u{1F5D1}'}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {totalPages > 1 && (
        <div className="pagination">
          <button
            type="button"
            onClick={handlePrevious}
            disabled={loading || number === 0}
          >
            Previous
          </button>
          <span className="page-indicator">
            Page {number + 1} of {totalPages}
          </span>
          <button
            type="button"
            onClick={handleNext}
            disabled={loading || number >= totalPages - 1}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

/* The open event is the second half of the path - /events/12 - so a booking
   page can be linked to on its own. The filters stay in the query string and
   are carried across, because closing an event should return to the list you
   were looking at rather than an unfiltered one. */
const RoutedEventList = (props) => {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const segments = location.pathname.split('/').filter(Boolean);
  const selectedId = segments[0] === 'events' ? segments[1] || null : null;

  return (
    <EventListView
      {...props}
      params={params}
      setParams={setParams}
      selectedId={selectedId}
      openEvent={(id) => navigate(`/events/${id}${location.search}`)}
      closeEvent={() => navigate(`/events${location.search}`)}
    />
  );
};

const LocalEventList = (props) => {
  const [params, setParams] = useState(() => new URLSearchParams());
  const [selectedId, setSelectedId] = useState(null);
  return (
    <EventListView
      {...props}
      params={params}
      setParams={setParams}
      selectedId={selectedId}
      openEvent={(id) => setSelectedId(String(id))}
      closeEvent={() => setSelectedId(null)}
    />
  );
};

const EventList = (props) =>
  useInRouterContext() ? (
    <RoutedEventList {...props} />
  ) : (
    <LocalEventList {...props} />
  );

export default EventList;
