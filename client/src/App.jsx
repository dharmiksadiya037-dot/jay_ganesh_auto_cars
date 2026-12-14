import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminRoute from "./components/AdminRoute.jsx";
import AdminLayout from "./components/AdminLayout.jsx";

import Home from "./pages/Home.jsx";
import Cars from "./pages/Cars.jsx";
import CarDetails from "./pages/CarDetails.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Contact from "./pages/Contact.jsx";
import About from "./pages/About.jsx";
import SellYourCar from "./pages/SellYourCar.jsx";
import NotFound from "./pages/NotFound.jsx";

import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import AdminCars from "./pages/admin/AdminCars.jsx";
import CarForm from "./pages/admin/CarForm.jsx";
import AdminBookings from "./pages/admin/AdminBookings.jsx";
import AdminInventory from "./pages/admin/AdminInventory.jsx";
import AdminAccounting from "./pages/admin/AdminAccounting.jsx";
import AdminPos from "./pages/admin/AdminPos.jsx";
import AdminInvoices from "./pages/admin/AdminInvoices.jsx";
import AdminProducts from "./pages/admin/AdminProducts.jsx";
import AdminCustomers from "./pages/admin/AdminCustomers.jsx";
import AdminReports from "./pages/admin/AdminReports.jsx";
import AdminContacts from "./pages/admin/AdminContacts.jsx";
import AdminUsers from "./pages/admin/AdminUsers.jsx";

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="cars" element={<Cars />} />
        <Route path="cars/:id" element={<CarDetails />} />
        <Route path="contact" element={<Contact />} />
        <Route path="about" element={<About />} />
        <Route path="sell-your-car" element={<SellYourCar />} />

        <Route element={<ProtectedRoute />}>
          <Route path="dashboard" element={<Dashboard />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>

      {/* Auth pages get a dedicated full-screen shell (no public header/footer). */}
      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />
      <Route path="forgot-password" element={<ForgotPassword />} />
      <Route path="reset-password/:token" element={<ResetPassword />} />

      {/* Admin gets its own full-screen shell (no public header/footer). */}
      <Route element={<AdminRoute />}>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="cars" element={<AdminCars />} />
          <Route path="cars/new" element={<CarForm />} />
          <Route path="cars/:id/edit" element={<CarForm />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="accounting" element={<AdminAccounting />} />
          <Route path="pos" element={<AdminPos />} />
          <Route path="invoices" element={<AdminInvoices />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="contacts" element={<AdminContacts />} />
          <Route path="users" element={<AdminUsers />} />
        </Route>
      </Route>
    </Routes>
  );
}
