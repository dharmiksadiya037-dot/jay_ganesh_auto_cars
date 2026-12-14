import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { getErrorMessage } from "../../api/axiosClient.js";

export const fetchCustomers = createAsyncThunk("customers/fetchAll", async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/customers", { params });
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchCustomerDetail = createAsyncThunk("customers/fetchOne", async (key, { rejectWithValue }) => {
  try {
    const { data } = await api.get(`/customers/${encodeURIComponent(key)}`);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

const initialState = {
  items: [],
  total: 0,
  summary: {
    totalCustomers: 0,
    activeCustomers: 0,
    repeatCustomers: 0,
    totalBilled: 0,
    totalPaid: 0,
    outstanding: 0,
    averageInvoice: 0,
  },
  current: null,
  loading: false,
  detailLoading: false,
  error: null,
};

const customersSlice = createSlice({
  name: "customers",
  initialState,
  reducers: {
    clearCustomerCurrent(state) {
      state.current = null;
    },
    clearCustomerError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCustomers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCustomers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.customers;
        state.total = action.payload.total;
        state.summary = action.payload.summary;
      })
      .addCase(fetchCustomers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCustomerDetail.pending, (state) => {
        state.detailLoading = true;
        state.error = null;
        state.current = null;
      })
      .addCase(fetchCustomerDetail.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.current = action.payload;
      })
      .addCase(fetchCustomerDetail.rejected, (state, action) => {
        state.detailLoading = false;
        state.error = action.payload;
      });
  },
});

export const { clearCustomerCurrent, clearCustomerError } = customersSlice.actions;
export default customersSlice.reducer;
