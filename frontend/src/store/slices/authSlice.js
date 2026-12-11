import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import authService from '../../services/authService';

const readStoredUser = () => {
  try {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
};

const storedUser = readStoredUser();

const initialState = {
  user: storedUser,
  token: storedUser
    ? storedUser.token || localStorage.getItem('token')
    : null,
  isAuthenticated: !!storedUser,
  loading: false,
  error: null,
};

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (credentials, { rejectWithValue }) => {
    try {
      const data = await authService.login(credentials);
      return data;
    } catch (err) {
      if (!err || !err.response) {
        return rejectWithValue(
          (err && err.friendlyMessage) || 'Network Failure'
        );
      }
      const data = err.response.data;
      return rejectWithValue(
        data && data.message ? data.message : 'Invalid credentials'
      );
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (state, action) => {
      if (action.payload) {
        state.user = action.payload;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        if (action.payload.token) {
          localStorage.setItem('token', action.payload.token);
        }
      } else {
        state.user = null;
        state.token = null;
        state.isAuthenticated = false;
      }
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.loading = false;
      state.error = null;
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload) {
          state.user = action.payload;
          state.token = action.payload.token || null;
          state.isAuthenticated = true;
          if (action.payload.token) {
            localStorage.setItem('token', action.payload.token);
          }
        }
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || 'Login failed';
      });
  },
});

export const { setCredentials, logout } = authSlice.actions;

export default authSlice.reducer;
