import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { getErrorMessage } from "../../api/axiosClient.js";

export const fetchInvoices = createAsyncThunk("invoices/fetchAll", async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/invoices", { params });
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchInvoice = createAsyncThunk("invoices/fetchOne", async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.get(`/invoices/${id}`);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const createInvoice = createAsyncThunk("invoices/create", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/invoices", payload);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateInvoice = createAsyncThunk("invoices/update", async ({ id, ...payload }, { rejectWithValue }) => {
  try {
    const { data } = await api.put(`/invoices/${id}`, payload);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const addInvoicePayment = createAsyncThunk(
  "invoices/addPayment",
  async ({ id, ...payload }, { rejectWithValue }) => {
    try {
      const { data } = await api.post(`/invoices/${id}/payments`, payload);
      return data;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const deleteInvoicePayment = createAsyncThunk(
  "invoices/deletePayment",
  async ({ id, paymentId }, { rejectWithValue }) => {
    try {
      const { data } = await api.delete(`/invoices/${id}/payments/${paymentId}`);
      return data.invoice;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error));
    }
  }
);

export const cancelInvoice = createAsyncThunk("invoices/cancel", async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/invoices/${id}/cancel`);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const deleteInvoice = createAsyncThunk("invoices/delete", async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/invoices/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const downloadInvoicePdf = createAsyncThunk(
  "invoices/downloadPdf",
  async ({ id, invoiceNumber }, { rejectWithValue }) => {
    try {
      const response = await api.get(`/invoices/${id}/pdf`, { responseType: "blob" });
      return {
        blob: response.data,
        filename: `${invoiceNumber || "invoice"}.pdf`,
      };
    } catch (error) {
      let message = getErrorMessage(error);
      try {
        if (error.response?.data instanceof Blob) {
          const text = await error.response.data.text();
          const parsed = JSON.parse(text);
          if (parsed?.message) message = parsed.message;
        }
      } catch {
        // Keep the generic message if the error body is not JSON.
      }
      return rejectWithValue(message);
    }
  }
);

const emptySummary = {
  count: 0,
  totalBilled: 0,
  collected: 0,
  outstanding: 0,
  tax: 0,
  discount: 0,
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

const replaceInvoice = (state, invoice) => {
  state.items = state.items.map((item) => (item._id === invoice._id ? invoice : item));
  if (state.current?._id === invoice._id) state.current = invoice;
};

const invoicesSlice = createSlice({
  name: "invoices",
  initialState,
  reducers: {
    clearInvoiceMessage(state) {
      state.error = null;
      state.success = null;
    },
    clearInvoiceCurrent(state) {
      state.current = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInvoices.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchInvoices.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.invoices;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
        state.summary = action.payload.summary;
      })
      .addCase(fetchInvoices.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchInvoice.fulfilled, (state, action) => {
        state.current = action.payload;
      })
      .addCase(fetchInvoice.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(createInvoice.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.success = null;
      })
      .addCase(createInvoice.fulfilled, (state, action) => {
        state.saving = false;
        state.items = [action.payload, ...state.items];
        state.current = action.payload;
        state.success = `Invoice ${action.payload.invoiceNumber} created`;
      })
      .addCase(createInvoice.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateInvoice.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.success = null;
      })
      .addCase(updateInvoice.fulfilled, (state, action) => {
        state.saving = false;
        replaceInvoice(state, action.payload);
        state.success = "Invoice updated";
      })
      .addCase(updateInvoice.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(addInvoicePayment.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.success = null;
      })
      .addCase(addInvoicePayment.fulfilled, (state, action) => {
        state.saving = false;
        replaceInvoice(state, action.payload);
        state.success = "Payment recorded";
      })
      .addCase(addInvoicePayment.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(deleteInvoicePayment.fulfilled, (state, action) => {
        replaceInvoice(state, action.payload);
        state.success = "Payment removed";
      })
      .addCase(deleteInvoicePayment.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(cancelInvoice.fulfilled, (state, action) => {
        replaceInvoice(state, action.payload);
        state.success = "Invoice cancelled";
      })
      .addCase(cancelInvoice.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(deleteInvoice.fulfilled, (state, action) => {
        state.items = state.items.filter((invoice) => invoice._id !== action.payload);
        if (state.current?._id === action.payload) state.current = null;
        state.success = "Invoice deleted";
      })
      .addCase(deleteInvoice.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(downloadInvoicePdf.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearInvoiceMessage, clearInvoiceCurrent } = invoicesSlice.actions;
export default invoicesSlice.reducer;
