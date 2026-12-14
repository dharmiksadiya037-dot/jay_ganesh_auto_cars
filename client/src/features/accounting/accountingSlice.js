import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { getErrorMessage } from "../../api/axiosClient.js";

export const fetchTransactions = createAsyncThunk("accounting/fetchAll", async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/transactions", { params });
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const createTransaction = createAsyncThunk("accounting/create", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/transactions", payload);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateTransaction = createAsyncThunk("accounting/update", async ({ id, ...payload }, { rejectWithValue }) => {
  try {
    const { data } = await api.put(`/transactions/${id}`, payload);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const deleteTransaction = createAsyncThunk("accounting/delete", async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/transactions/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

const initialState = {
  items: [],
  total: 0,
  page: 1,
  pages: 1,
  summary: { income: 0, expense: 0, net: 0, count: 0 },
  monthly: [],
  categoryTotals: [],
  loading: false,
  saving: false,
  error: null,
  success: null,
};

const accountingSlice = createSlice({
  name: "accounting",
  initialState,
  reducers: {
    clearAccountingMessage(state) {
      state.error = null;
      state.success = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTransactions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTransactions.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.transactions;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
        state.summary = action.payload.summary;
        state.monthly = action.payload.monthly;
        state.categoryTotals = action.payload.categoryTotals;
      })
      .addCase(fetchTransactions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createTransaction.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.success = null;
      })
      .addCase(createTransaction.fulfilled, (state, action) => {
        state.saving = false;
        state.items = [action.payload, ...state.items];
        state.total += 1;
        state.success = "Transaction added";
      })
      .addCase(createTransaction.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateTransaction.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.success = null;
      })
      .addCase(updateTransaction.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.map((item) => (item._id === action.payload._id ? action.payload : item));
        state.success = "Transaction updated";
      })
      .addCase(updateTransaction.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(deleteTransaction.fulfilled, (state, action) => {
        state.items = state.items.filter((item) => item._id !== action.payload);
        state.total = Math.max(0, state.total - 1);
        state.success = "Transaction deleted";
      })
      .addCase(deleteTransaction.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearAccountingMessage } = accountingSlice.actions;
export default accountingSlice.reducer;
