import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { getErrorMessage } from "../../api/axiosClient.js";

export const fetchInventory = createAsyncThunk("inventory/fetchAll", async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/inventory", { params });
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchInventoryCar = createAsyncThunk("inventory/fetchOne", async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.get(`/inventory/${id}`);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateInventory = createAsyncThunk("inventory/update", async ({ id, ...payload }, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/inventory/${id}`, payload);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

const emptySummary = {
  total: 0,
  available: 0,
  reserved: 0,
  sold: 0,
  investment: 0,
  expectedRevenue: 0,
  expectedProfit: 0,
  realisedRevenue: 0,
  realisedProfit: 0,
  missingCost: 0,
};

const initialState = {
  items: [],
  total: 0,
  page: 1,
  pages: 1,
  summary: emptySummary,
  current: null,
  loading: false,
  saving: false,
  error: null,
  success: null,
};

const inventorySlice = createSlice({
  name: "inventory",
  initialState,
  reducers: {
    clearInventoryMessage(state) {
      state.error = null;
      state.success = null;
    },
    clearInventoryCar(state) {
      state.current = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInventory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInventory.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.cars;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
        state.summary = action.payload.summary;
      })
      .addCase(fetchInventory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchInventoryCar.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInventoryCar.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchInventoryCar.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateInventory.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.success = null;
      })
      .addCase(updateInventory.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.map((car) => (car._id === action.payload._id ? action.payload : car));
        if (state.current?._id === action.payload._id) state.current = action.payload;
        state.success = "Stock details updated";
      })
      .addCase(updateInventory.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      });
  },
});

export const { clearInventoryMessage, clearInventoryCar } = inventorySlice.actions;
export default inventorySlice.reducer;
