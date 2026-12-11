import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  reports: [],
  stats: {},
  loading: false,
  error: null,
};

export const fetchSystemStats = createAsyncThunk(
  'analytics/fetchSystemStats',
  async (_, { rejectWithValue }) => {
    try {
      const req = api.get('/api/analytics/summary');
      const res = await (req || Promise.resolve());
      return res && res.data ? res.data : {};
    } catch (err) {
      return rejectWithValue('Network Failure');
    }
  }
);

export const fetchReports = createAsyncThunk(
  'analytics/fetchReports',
  async (_, { rejectWithValue }) => {
    try {
      const req = api.get('/api/reports');
      const res = await (req || Promise.resolve());
      return res && res.data ? res.data : [];
    } catch (err) {
      return rejectWithValue('Network Failure');
    }
  }
);

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {
    setStats: (state, action) => {
      state.stats = action.payload || {};
    },
    setReports: (state, action) => {
      state.reports = action.payload || [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSystemStats.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchSystemStats.fulfilled, (state, action) => {
        state.loading = false;
        state.stats = action.payload || {};
      })
      .addCase(fetchSystemStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchReports.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchReports.fulfilled, (state, action) => {
        state.loading = false;
        state.reports = action.payload || [];
      })
      .addCase(fetchReports.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setStats, setReports } = analyticsSlice.actions;

export default analyticsSlice.reducer;
