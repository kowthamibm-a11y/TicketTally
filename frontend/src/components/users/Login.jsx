import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser } from '../../store/slices/authSlice';
import ErrorHandler from './ErrorHandler';

const Login = () => {
  const dispatch = useDispatch();
  const { user, loading } = useSelector((state) => state.auth) || {};
  const emailRef = useRef(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  /* Focus the field on a desktop, where it saves a click. On a touch device
     the same call throws the keyboard up over the form before anyone has
     asked for it. */
  useEffect(() => {
    const touch =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;

    if (!touch && emailRef.current) {
      emailRef.current.focus();
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const result = await dispatch(loginUser({ email, password }));
    if (result && result.type && result.type.endsWith('/rejected')) {
      setError(result.payload || 'Invalid credentials');
    }
  };

  return (
    <div className="login-container">
      {!user && <h1>Welcome to TicketTally</h1>}
      <form onSubmit={handleSubmit}>
        <label htmlFor="login-email">Email</label>
        <input
          id="login-email"
          ref={emailRef}
          type="email"
          name="email"
          autoComplete="username"
          spellCheck={false}
          placeholder="e.g. organizer@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <label htmlFor="login-password">Password</label>
        <input
          id="login-password"
          type="password"
          name="password"
          autoComplete="current-password"
          placeholder={'••••••••'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <button type="submit" className="primary-btn" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign In'}
        </button>
      </form>
      {error && <ErrorHandler error={error} onClear={() => setError(null)} />}
    </div>
  );
};

export default Login;
