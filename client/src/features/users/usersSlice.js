import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { getErrorMessage } from "../../api/axiosClient.js";

export const fetchUsers = createAsyncThunk("users/fetchAll", async (search, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/users", { params: search ? { search } : {} });
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateUserRole = createAsyncThunk("users/updateRole", async ({ id, role }, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/users/${id}/role`, { role });
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const deleteUser = createAsyncThunk("users/delete", async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/users/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

const usersSlice = createSlice({
  name: "users",
  initialState: { items: [], loading: false, error: null, success: null },
  reducers: {
    clearUserMessage(state) {
      state.error = null;
      state.success = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUsers.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchUsers.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateUserRole.fulfilled, (state, action) => {
        state.items = state.items.map((u) => (u._id === action.payload._id ? action.payload : u));
        state.success = "User role updated";
      })
      .addCase(updateUserRole.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(deleteUser.fulfilled, (state, action) => {
        state.items = state.items.filter((u) => u._id !== action.payload);
        state.success = "User removed";
      })
      .addCase(deleteUser.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearUserMessage } = usersSlice.actions;
export default usersSlice.reducer;
