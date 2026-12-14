import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/auth/authSlice.js";
import carsReducer from "../features/cars/carsSlice.js";
import bookingsReducer from "../features/bookings/bookingsSlice.js";
import contactReducer from "../features/contact/contactSlice.js";
import usersReducer from "../features/users/usersSlice.js";
import statsReducer from "../features/stats/statsSlice.js";
import inventoryReducer from "../features/inventory/inventorySlice.js";
import accountingReducer from "../features/accounting/accountingSlice.js";
import productsReducer from "../features/products/productsSlice.js";
import invoicesReducer from "../features/invoices/invoicesSlice.js";
import customersReducer from "../features/customers/customersSlice.js";
import reportsReducer from "../features/reports/reportsSlice.js";

// Redux Toolkit includes redux-thunk by default, so createAsyncThunk works
// out of the box without adding the middleware manually.
const store = configureStore({
  reducer: {
    auth: authReducer,
    cars: carsReducer,
    bookings: bookingsReducer,
    contact: contactReducer,
    users: usersReducer,
    stats: statsReducer,
    inventory: inventoryReducer,
    accounting: accountingReducer,
    products: productsReducer,
    invoices: invoicesReducer,
    customers: customersReducer,
    reports: reportsReducer,
  },
});

export default store;
