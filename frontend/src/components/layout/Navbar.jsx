import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import api from '../../services/api';
import { logout } from '../../store/slices/authSlice';
import ChangePassword from '../users/ChangePassword';

const money = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const Navbar = ({ children }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const [menuOpen, setMenuOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [dark, setDark] = useState(
    () => document.documentElement.getAttribute('data-theme') === 'dark'
  );

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.setAttribute('data-theme', next ? 'dark' : 'light');
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch (e) {
      /* remembered for this tab only */
    }
  };
  const [wallet, setWallet] = useState(null);
  const [shift, setShift] = useState(null);
  const [tick, setTick] = useState(0);
  const seen = useRef(null);

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener('tickettally:wallet', bump);
    return () => window.removeEventListener('tickettally:wallet', bump);
  }, []);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!user) {
      setWallet(null);
      return;
    }
    let live = true;
    const load = async () => {
      try {
        const req = api.get('/api/auth/me');
        const res = await (req || Promise.resolve());
        if (live && res && res.data && res.data.walletBalance != null) {
          setWallet(res.data.walletBalance);
        }
      } catch (err) {
        /* the bar still works without it */
      }
    };
    load();
    return () => {
      live = false;
    };
  }, [user, menuOpen, tick]);

  useEffect(() => {
    if (wallet == null) {
      seen.current = null;
      return undefined;
    }
    const before = seen.current;
    seen.current = wallet;
    if (before == null || before === wallet) {
      return undefined;
    }
    setShift(wallet < before ? 'spend' : 'credit');
    const timer = setTimeout(() => setShift(null), 900);
    return () => clearTimeout(timer);
  }, [wallet]);

  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }
    const onPointer = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleLogout = () => {
    const req = api.post('/api/auth/logout');
    if (req && req.catch) {
      req.catch(() => {});
    }
    setMenuOpen(false);
    dispatch(logout());
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <span className="navbar-brand">TicketTally</span>
        {children && <nav className="navbar-nav">{children}</nav>}
        {user && wallet != null && (
          <span className="navbar-wallet" data-shift={shift || undefined}>
            <span className="navbar-wallet-label">Wallet</span>
            <span className="navbar-wallet-amount" key={wallet}>
              {money.format(wallet)}
            </span>
          </span>
        )}
        {user && (
          <div
            className="navbar-user"
            ref={menuRef}
            data-open={menuOpen ? 'true' : undefined}
          >
            <button
              type="button"
              className="user-btn"
              aria-haspopup="true"
              aria-expanded={menuOpen}
              aria-label="Account"
              onClick={() => setMenuOpen((open) => !open)}
            >
              <svg className="user-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 12.4a4.4 4.4 0 1 0 0-8.8 4.4 4.4 0 0 0 0 8.8m0 1.7c-4 0-7.3 2.3-7.3 5.1V21h14.6v-1.8c0-2.8-3.3-5.1-7.3-5.1" />
              </svg>
            </button>
            <span className="user-peek" aria-hidden="true">
              <span className="user-peek-name">
                {user.fullName || user.email}
              </span>
              {user.role && (
                <span className="user-peek-role">
                  {String(user.role).replace(/_/g, ' ')}
                </span>
              )}
              {wallet != null && (
                <span className="user-peek-wallet">
                  Wallet {money.format(wallet)}
                </span>
              )}
            </span>
            <div className="user-menu">
              <span className="user-menu-name" data-testid="user-status">
                {user.fullName || user.email}
              </span>
              {user.fullName && user.email && (
                <span className="user-menu-mail">{user.email}</span>
              )}
              {user.role && (
                <span className="badge badge-draft">
                  {String(user.role).replace(/_/g, ' ')}
                </span>
              )}
              {wallet != null && (
                <span className="user-menu-wallet">
                  <span className="wallet-label">Wallet</span>
                  <span className="wallet-amount">{money.format(wallet)}</span>
                </span>
              )}
              <button type="button" className="navbar-out" onClick={toggleTheme}>
                {dark ? 'Light mode' : 'Dark mode'}
              </button>
              <button
                type="button"
                className="navbar-out"
                onClick={() => {
                  setMenuOpen(false);
                  setPasswordOpen(true);
                }}
              >
                Change password
              </button>
              <button
                type="button"
                className="navbar-out"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
            <ChangePassword
              open={passwordOpen}
              onClose={() => setPasswordOpen(false)}
              onChanged={(text) => {
                window.alert(text);
                dispatch(logout());
              }}
            />
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
