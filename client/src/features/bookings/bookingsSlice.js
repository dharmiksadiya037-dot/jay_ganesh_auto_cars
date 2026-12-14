import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { getErrorMessage } from "../../api/axiosClient.js";

export const createBooking = createAsyncThunk("bookings/create", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/bookings", payload);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchMyBookings = createAsyncThunk("bookings/fetchMine", async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/bookings/my");
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchAllBookings = createAsyncThunk("bookings/fetchAll", async (status, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/bookings", { params: status ? { status } : {} });
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateBookingStatus = createAsyncThunk(
  "bookings/updateStatus",
  async ({ id, status }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/bookings/${id}/status`, { status });
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const deleteBooking = createAsyncThunk("bookings/delete", async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/bookings/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

const initialState = {
  myBookings: [],
  allBookings: [],
  loading: false,
  saving: false,
  error: null,
  success: null,
};

const replaceBooking = (list, booking) =>
  list.map((item) => (item._id === booking._id ? { ...item, ...booking } : item));

const bookingsSlice = createSlice({
  name: "bookings",
  initialState,
  reducers: {
    clearBookingMessage(state) {
      state.error = null;
      state.success = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(createBooking.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.success = null;
      })
      .addCase(createBooking.fulfilled, (state, action) => {
        state.saving = false;
        state.myBookings = [action.payload, ...state.myBookings];
        state.success = "Request submitted! Our team will contact you shortly.";
      })
      .addCase(createBooking.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(fetchMyBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.myBookings = action.payload;
      })
      .addCase(fetchMyBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchAllBookings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllBookings.fulfilled, (state, action) => {
        state.loading = false;
        state.allBookings = action.payload;
      })
      .addCase(fetchAllBookings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateBookingStatus.fulfilled, (state, action) => {
        state.allBookings = replaceBooking(state.allBookings, action.payload);
        state.myBookings = replaceBooking(state.myBookings, action.payload);
        state.success = "Booking status updated";
      })
      .addCase(updateBookingStatus.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(deleteBooking.fulfilled, (state, action) => {
        state.allBookings = state.allBookings.filter((b) => b._id !== action.payload);
        state.myBookings = state.myBookings.filter((b) => b._id !== action.payload);
        state.success = "Booking removed";
      })
      .addCase(deleteBooking.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearBookingMessage } = bookingsSlice.actions;
export default bookingsSlice.reducer;
