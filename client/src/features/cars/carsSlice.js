import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import api, { getErrorMessage } from "../../api/axiosClient.js";

export const fetchCars = createAsyncThunk("cars/fetchAll", async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/cars", { params });
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchCarById = createAsyncThunk("cars/fetchOne", async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.get(`/cars/${id}`);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const fetchFilterMeta = createAsyncThunk("cars/filterMeta", async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get("/cars/filters/meta");
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const createCar = createAsyncThunk("cars/create", async (payload, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/cars", payload);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const updateCar = createAsyncThunk("cars/update", async ({ id, ...payload }, { rejectWithValue }) => {
  try {
    const { data } = await api.put(`/cars/${id}`, payload);
    return data;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const uploadImages = createAsyncThunk("cars/uploadImages", async (formData, { rejectWithValue }) => {
  try {
    const { data } = await api.post("/upload", formData);
    return data.urls;
  } catch (error) {
    return rejectWithValue(getErrorMessage(error));
  }
});

export const deleteCar = createAsyncThunk("cars/delete", async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/cars/${id}`);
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
  current: null,
  filterMeta: {
    brands: [],
    categories: [],
    categoryStats: [],
    companyStats: [],
    fuelTypes: [],
    transmissions: [],
    conditions: [],
    minPrice: 0,
    maxPrice: 0,
  },
  loading: false,
  saving: false,
  error: null,
  success: null,
};

const carsSlice = createSlice({
  name: "cars",
  initialState,
  reducers: {
    clearCarMessage(state) {
      state.error = null;
      state.success = null;
    },
    clearCurrentCar(state) {
      state.current = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCars.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCars.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload.cars;
        state.total = action.payload.total;
        state.page = action.payload.page;
        state.pages = action.payload.pages;
      })
      .addCase(fetchCars.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCarById.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.current = null;
      })
      .addCase(fetchCarById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchCarById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchFilterMeta.fulfilled, (state, action) => {
        state.filterMeta = action.payload;
      })
      .addCase(createCar.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.success = null;
      })
      .addCase(createCar.fulfilled, (state, action) => {
        state.saving = false;
        state.items = [action.payload, ...state.items];
        state.success = "Car added successfully";
      })
      .addCase(createCar.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateCar.pending, (state) => {
        state.saving = true;
        state.error = null;
        state.success = null;
      })
      .addCase(updateCar.fulfilled, (state, action) => {
        state.saving = false;
        state.items = state.items.map((car) => (car._id === action.payload._id ? action.payload : car));
        state.current = action.payload;
        state.success = "Car updated successfully";
      })
      .addCase(updateCar.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(deleteCar.fulfilled, (state, action) => {
        state.items = state.items.filter((car) => car._id !== action.payload);
        state.total = Math.max(0, state.total - 1);
        state.success = "Car deleted";
      })
      .addCase(deleteCar.rejected, (state, action) => {
        state.error = action.payload;
      });
  },
});

export const { clearCarMessage, clearCurrentCar } = carsSlice.actions;
export default carsSlice.reducer;
