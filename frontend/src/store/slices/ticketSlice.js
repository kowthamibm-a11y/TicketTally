import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

const initialState = {
  items: [],
  loading: false,
  error: null,
};

export const fetchTickets = createAsyncThunk(
  'tickets/fetchTickets',
  async (_, { rejectWithValue }) => {
    try {
      const req = api.get('/api/purchase/all');
      const res = await (req || Promise.resolve());
      return res && res.data ? res.data : [];
    } catch (err) {
      const message =
        err && err.response && err.response.data && err.response.data.message
          ? err.response.data.message
          : 'Network Failure';
      return rejectWithValue(message);
    }
  }
);

const ticketSlice = createSlice({
  name: 'tickets',
  initialState,
  reducers: {
    setTickets: (state, action) => {
      state.items = action.payload || [];
    },
    removeTicket: (state, action) => {
      state.items = state.items.filter((ticket) => ticket.id !== action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTickets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTickets.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload || [];
      })
      .addCase(fetchTickets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setTickets, removeTicket } = ticketSlice.actions;

export default ticketSlice.reducer;
