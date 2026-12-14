import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { getErrorMessage } from "../../api/axiosClient.js";

export const fetchStats = createAsyncThunk("stats/fetch", async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/stats");
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

const statsSlice = createSlice({
  name: "stats",
  initialState: { data: null, loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchStats.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStats.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default statsSlice.reducer;
