import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  items: [],
  loading: false,
  error: null,
  totalPages: 0,
  number: 0,
};

export const fetchEvents = createAsyncThunk(
  'events/fetchEvents',
  async (page = 0, { rejectWithValue }) => {
    try {
      const req = api.get(`/api/events?page=${page}`);
      const res = await (req || Promise.resolve());
      return res && res.data ? res.data : null;
    } catch (err) {
      const message =
        err && err.response && err.response.data && err.response.data.message
          ? err.response.data.message
          : 'Network Failure';
      return rejectWithValue(message);
    }
  }
);

const eventSlice = createSlice({
  name: 'events',
  initialState,
  reducers: {
    setEvents: (state, action) => {
      state.items = action.payload || [];
    },
    setEventsLoading: (state, action) => {
      state.loading = !!action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchEvents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEvents.fulfilled, (state, action) => {
        state.loading = false;
        const data = action.payload;
        if (data) {
          state.items = data.content || (Array.isArray(data) ? data : []);
          state.totalPages = data.totalPages || 0;
          state.number = data.number || 0;
        }
      })
      .addCase(fetchEvents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setEvents, setEventsLoading } = eventSlice.actions;

export default eventSlice.reducer;
