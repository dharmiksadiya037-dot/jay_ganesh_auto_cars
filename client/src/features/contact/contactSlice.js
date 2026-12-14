import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { getErrorMessage } from "../../api/axiosClient.js";

export const sendContact = createAsyncThunk("contact/send", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/contact", payload);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const addContact = createAsyncThunk("contact/add", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/contact/admin", payload);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchContacts = createAsyncThunk("contact/fetchAll", async (status, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/contact", { params: status ? { status } : {} });
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateContactStatus = createAsyncThunk(
  "contact/updateStatus",
  async ({ id, status }, { rejectWithValue }) => {
    try {
      const { data } = await api.patch(`/contact/${id}/status`, { status });
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const deleteContact = createAsyncThunk("contact/delete", async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/contact/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

const contactSlice = createSlice({
  name: "contact",
  initialState: {
    contacts: [],
    loading: false,
    sending: false,
    adding: false,
    error: null,
    success: null,
  },
  reducers: {
    clearContactMessage(state) {
      state.error = null;
      state.success = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendContact.pending, (state) => {
        state.sending = true;
        state.error = null;
        state.success = null;
      })
      .addCase(sendContact.fulfilled, (state, action) => {
        state.sending = false;
        state.success = action.payload.message;
      })
      .addCase(sendContact.rejected, (state, action) => {
        state.sending = false;
        state.error = action.payload;
      })
      .addCase(addContact.pending, (state) => {
        state.adding = true;
        state.error = null;
        state.success = null;
      })
      .addCase(addContact.fulfilled, (state, action) => {
        state.adding = false;
        state.contacts = [action.payload.contact, ...state.contacts];
        state.success = action.payload.message;
      })
      .addCase(addContact.rejected, (state, action) => {
        state.adding = false;
        state.error = action.payload;
      })
      .addCase(fetchContacts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchContacts.fulfilled, (state, action) => {
        state.loading = false;
        state.contacts = action.payload;
      })
      .addCase(fetchContacts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateContactStatus.fulfilled, (state, action) => {
        state.contacts = state.contacts.map((c) => (c._id === action.payload._id ? action.payload : c));
        state.success = "Enquiry updated";
      })
      .addCase(updateContactStatus.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(deleteContact.fulfilled, (state, action) => {
        state.contacts = state.contacts.filter((c) => c._id !== action.payload);
        state.success = "Enquiry removed";
      })
      .addCase(deleteContact.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearContactMessage } = contactSlice.actions;
export default contactSlice.reducer;
