import React, { useState, useEffect, useCallback } from 'react';
import { flushSync } from 'react-dom';
import { BrowserRouter, useLocation, useNavigate } from 'react-router-dom';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import './App.css';

import authReducer from './store/slices/authSlice';
import eventReducer from './store/slices/eventSlice';
import ticketReducer from './store/slices/ticketSlice';
import userReducer from './store/slices/userSlice';
import analyticsReducer from './store/slices/analyticsSlice';
import gateReducer, { fetchGateLogs } from './store/slices/gateSlice';

import { can } from './permissions';
import { logout } from './store/slices/authSlice';
import Login from './components/users/Login';
import Register from './components/users/Register';
import UserList from './components/users/UserList';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Home from './components/home/Home';
import EngravedField from './components/common/EngravedField';
import Ambience from './components/common/Ambience';
import useGateStream from './hooks/useGateStream';
import EventList from './components/events/EventList';
import EventForm from './components/events/EventForm';
import TicketManager from './components/tickets/TicketManager';
import MyTickets from './components/tickets/MyTickets';
import GateScanner from './components/gate/GateScanner';
import ReportList from './components/analytics/ReportList';
import Attendance from './components/analytics/Attendance';
import StatCards from './components/dashboard/StatCards';
import RecentActivity from './components/dashboard/RecentActivity';

const store = configureStore({
  reducer: {
    auth: authReducer,
    events: eventReducer,
    tickets: ticketReducer,
    users: userReducer,
    analytics: analyticsReducer,
    gate: gateReducer,
  },
});

const AppContent = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    const handleUnauthorized = () => dispatch(logout());
    window.addEventListener('tickettally:unauthorized', handleUnauthorized);
    return () =>
      window.removeEventListener('tickettally:unauthorized', handleUnauthorized);
  }, [dispatch]);
  const gateHistory = useSelector((state) => state.gate.history);
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [eventsRefresh, setEventsRefresh] = useState(0);

  /* Which screen you are on is the path - /events, /events/12, /gate - so a
     view can be linked to, reloaded, and reached with the browser's own back
     button. Search and status stay in the query string, because they filter a
     screen rather than name one. */
  const location = useLocation();
  const navigate = useNavigate();

  const section = location.pathname.split('/').filter(Boolean)[0] || null;
  const view = section === 'login' || section === 'register' ? null : section;
  const authView = section === 'register' ? 'register' : 'login';

  const setView = (id) => {
    const go = () => navigate(`/${id}`);
    if (
      typeof document === 'undefined' ||
      typeof document.startViewTransition !== 'function' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      go();
      return;
    }
    document.startViewTransition(() => flushSync(go));
  };
  const setAuthView = (next) =>
    navigate(next === 'register' ? '/register' : '/login');

  const navItems = [
    { id: 'home', label: 'Home', allowed: true },
    { id: 'dashboard', label: 'Dashboard', allowed: can(user, 'analytics') },
    { id: 'events', label: 'Events', allowed: true },
    { id: 'tickets', label: 'My Tickets', allowed: true },
    { id: 'users', label: 'Users', allowed: can(user, 'users') },
    { id: 'reports', label: 'Reports', allowed: can(user, 'reports') },
    { id: 'gate', label: 'Gate', allowed: can(user, 'gate') },
  ].filter((item) => item.allowed);

  const activeView =
    view && navItems.some((item) => item.id === view)
      ? view
      : navItems.length
      ? navItems[0].id
      : null;

  const wantsFeed = !!user && (activeView === 'gate' || activeView === 'dashboard');
  useGateStream(
    useCallback(
      (type) => {
        if (type === 'scan') {
          dispatch(fetchGateLogs());
        }
      },
      [dispatch]
    ),
    wantsFeed
  );

  useEffect(() => {
    if (!user || (activeView !== 'gate' && activeView !== 'dashboard')) {
      return undefined;
    }
    const tick = () => {
      if (!document.hidden) {
        dispatch(fetchGateLogs());
      }
    };
    tick();
    const timer = setInterval(tick, 20000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [dispatch, user, activeView]);

  /* The address bar is kept honest about which screen is on show: a bare "/",
     a path this account may not open, or the page somebody was reading when
     they signed out, all get rewritten to what is actually rendered - /login
     and /register while signed out, the current view once signed in.

     Signing in always lands on the welcome screen, whatever page somebody was
     reading when they signed out or which link brought them here. It is the
     way into the app and it is meant to be crossed on the way in.

     It replaces rather than pushes: back should leave the app, not bounce
     through a redirect.

     This sits above the signed-out branch below because it is a hook: React
     counts them in order, and one that only runs for signed-in visitors would
     change that count the moment somebody logs in. */
  useEffect(() => {
    if (!user) {
      if (section !== 'login' && section !== 'register') {
        navigate('/login', { replace: true });
      }
      return;
    }

    if (section === 'login' || section === 'register') {
      navigate('/home', { replace: true });
      return;
    }

    if (activeView && section !== activeView) {
      navigate(`/${activeView}${location.search}`, { replace: true });
    }
  }, [user, activeView, section, location.search, navigate]);

  /* The way back out, and the mirror of the flick that brought you in: at the
     top of the events list, a scroll or swipe upwards returns to the welcome
     screen. It only arms at the very top, so it never steals a scroll from
     the list itself, and only on the list - inside an event the page has its
     own way back. The Home tab does the same thing for anyone not using a
     gesture. */
  const atEventsList =
    activeView === 'events' &&
    location.pathname.split('/').filter(Boolean).length === 1;

  useEffect(() => {
    if (!user || !atEventsList) {
      return undefined;
    }

    let latched = false;
    let startedAt = null;

    const atTop = () => window.scrollY <= 0;

    const back = () => {
      if (!latched) {
        latched = true;
        navigate('/home');
      }
    };

    const onWheel = (event) => {
      if (event.deltaY < -12 && atTop()) {
        back();
      }
    };

    const onTouchStart = (event) => {
      startedAt = atTop() ? event.touches[0].clientY : null;
    };

    const onTouchEnd = (event) => {
      if (startedAt == null) {
        return;
      }
      const travelled = event.changedTouches[0].clientY - startedAt;
      startedAt = null;
      if (travelled > 48) {
        back();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [user, atEventsList, navigate]);

  if (!user) {
    const registering = authView === 'register';
    /* Both halves stay mounted so they can trade places with a transition;
       only the form inside the panel is swapped. */
    return (
      <div className="auth-shell" data-auth={registering ? 'register' : 'login'}>
        <div className="auth-art" aria-hidden="true">
          <span className="auth-art-beam" />
          <span className="auth-art-twinkle" />
        </div>
        <div className="auth-panel">
          {registering ? (
            <Register onBackToLogin={() => setAuthView('login')} />
          ) : (
            <>
              <Login />
              <p className="auth-switch">
                No account yet?{' '}
                <button type="button" onClick={() => setAuthView('register')}>
                  Create one
                </button>
              </p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="app-layout">
      <EngravedField />
      {activeView !== 'home' && <Ambience />}
      {activeView !== 'home' && (
        <Navbar>
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === activeView ? 'is-active' : undefined}
              aria-current={item.id === activeView ? 'page' : undefined}
              onClick={() => setView(item.id)}
            >
              {item.label}
            </button>
          ))}
        </Navbar>
      )}
      <div className="app-body">
        {activeView === 'home' && <Home onEnter={() => setView('events')} />}
        <main className="app-content" hidden={activeView === 'home'}>
          {activeView === 'dashboard' && (
            <>
              <StatCards />
              <RecentActivity history={gateHistory} />
            </>
          )}
          {activeView === 'events' && (
            <>
              {can(user, 'events:write') && !showEventForm && !editingEvent && (
                <button
                  type="button"
                  className="primary-btn"
                  onClick={() => setShowEventForm(true)}
                >
                  + New Event
                </button>
              )}
              {(showEventForm || editingEvent) && (
                <EventForm
                  key={editingEvent ? editingEvent.id : 'new'}
                  event={editingEvent}
                  onSaved={() => setEventsRefresh((n) => n + 1)}
                  onClose={() => {
                    setShowEventForm(false);
                    setEditingEvent(null);
                  }}
                />
              )}
              <EventList
                refreshKey={eventsRefresh}
                onEdit={
                  can(user, 'events:write')
                    ? (event) => {
                        setEditingEvent(event);
                        setShowEventForm(false);
                      }
                    : undefined
                }
              />
            </>
          )}
          {activeView === 'tickets' && (
            <>
              <MyTickets />
              {can(user, 'tickets:all') && (
                <TicketManager />
              )}
            </>
          )}
          {activeView === 'users' && <UserList />}
          {activeView === 'reports' && (
            <>
              <Attendance />
              <ReportList />
            </>
          )}
          {activeView === 'gate' && (
            <>
              <GateScanner />
              <RecentActivity history={gateHistory} />
            </>
          )}
        </main>
      </div>
      {activeView !== 'home' && <Footer />}
    </div>
  );
};

function App() {
  return (
    <Provider store={store}>
      <BrowserRouter
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AppContent />
      </BrowserRouter>
    </Provider>
  );
}

export default App;
