import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  history: [],
  loading: false,
  error: null,
};

export const scanTicket = createAsyncThunk(
  'gate/scanTicket',
  async ({ serialNumber }, { rejectWithValue }) => {
    try {
      const req = api.post(
        `/api/gate/scan?serialNumber=${encodeURIComponent(serialNumber)}`
      );
      const res = await (req || Promise.resolve());
      return res && res.data ? res.data : null;
    } catch (err) {
      return rejectWithValue('Network Failure');
    }
  }
);

export const fetchGateLogs = createAsyncThunk(
  'gate/fetchLogs',
  async (_, { rejectWithValue }) => {
    try {
      const req = api.get('/api/gate/logs');
      const res = await (req || Promise.resolve());
      return res && Array.isArray(res.data) ? res.data : [];
    } catch (err) {
      return rejectWithValue('Network Failure');
    }
  }
);

const gateSlice = createSlice({
  name: 'gate',
  initialState,
  reducers: {
    addScan: (state, action) => {
      if (action.payload) {
        state.history.unshift(action.payload);
      }
    },
    clearHistory: (state) => {
      state.history = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(scanTicket.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(scanTicket.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload) {
          state.history.unshift({
            ...action.payload,
            result: action.payload.message || action.payload.status,
          });
        }
      })
      .addCase(scanTicket.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchGateLogs.fulfilled, (state, action) => {
        state.history = action.payload.map((entry) => ({
          ...entry,
          result: entry.message || entry.status,
        }));
      });
  },
});

export const { addScan, clearHistory } = gateSlice.actions;

export default gateSlice.reducer;
