# Jay Ganesh Auto Cars — MERN App Plan

A car-showroom web app: customers browse inventory, view details, book test drives
and send enquiries; admins manage cars, bookings, enquiries and users.

## 1. Tech Stack

| Layer      | Tech                                                                 |
| ---------- | -------------------------------------------------------------------- |
| Frontend   | React 18 + Vite                                                      |
| State      | Redux Toolkit (`configureStore`) + `createAsyncThunk` (thunk middleware is built in) |
| Routing    | React Router v6                                                      |
| HTTP       | Axios (single instance + JWT interceptor)                            |
| Backend    | Node.js + Express 4                                                  |
| Database   | MongoDB + Mongoose 8                                                 |
| Auth       | JWT (Bearer token) + bcryptjs password hashing                       |
| Validation | express-validator                                                    |
| Styling    | Hand-written CSS (automotive dark/red theme, responsive)             |

## 2. Folder Structure

```
dharmik project/
├── PLAN.md
├── README.md
├── .gitignore
├── server/
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── server.js              # boot + DB connect
│       ├── app.js                 # express app, middleware, routes
│       ├── config/db.js
│       ├── models/
│       │   ├── User.js
│       │   ├── Car.js
│       │   ├── Booking.js
│       │   ├── Contact.js
│       │   └── Transaction.js
│       ├── controllers/
│       │   ├── authController.js
│       │   ├── carController.js
│       │   ├── bookingController.js
│       │   ├── contactController.js
│       │   ├── userController.js
│       │   ├── inventoryController.js
│       │   ├── accountingController.js
│       │   └── statsController.js
│       ├── routes/
│       │   ├── authRoutes.js
│       │   ├── carRoutes.js
│       │   ├── bookingRoutes.js
│       │   ├── contactRoutes.js
│       │   ├── userRoutes.js
│       │   ├── inventoryRoutes.js
│       │   ├── accountingRoutes.js
│       │   └── statsRoutes.js
│       ├── middleware/
│       │   ├── auth.js            # protect + adminOnly
│       │   └── error.js           # notFound + errorHandler
│       └── utils/
│           ├── asyncHandler.js
│           ├── generateToken.js
│           ├── inventorySummary.js
│           └── seed.js
└── client/
    ├── package.json
    ├── vite.config.js             # /api proxy -> http://localhost:5000
    ├── index.html
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── styles.css
        ├── app/store.js
        ├── api/axiosClient.js
        ├── features/
        │   ├── auth/authSlice.js
        │   ├── cars/carsSlice.js
        │   ├── bookings/bookingsSlice.js
        │   ├── contact/contactSlice.js
        │   ├── inventory/inventorySlice.js
        │   └── accounting/accountingSlice.js
        ├── components/
        │   ├── Navbar.jsx
        │   ├── Footer.jsx
        │   ├── Layout.jsx
        │   ├── CarCard.jsx
        │   ├── Loader.jsx
        │   ├── Message.jsx
        │   ├── ProtectedRoute.jsx
        │   └── AdminRoute.jsx
        └── pages/
            ├── Home.jsx
            ├── Cars.jsx
            ├── CarDetails.jsx
            ├── Login.jsx
            ├── Register.jsx
            ├── Dashboard.jsx        # customer: my bookings
            ├── Contact.jsx
            ├── About.jsx
            ├── admin/AdminInventory.jsx
            ├── admin/AdminAccounting.jsx
            ├── admin/AdminCars.jsx
            ├── admin/CarForm.jsx
            ├── admin/AdminBookings.jsx
            ├── admin/AdminContacts.jsx
            └── NotFound.jsx
```

## 3. Data Models

**User** — `name, email (unique), password (hashed), phone, role: customer|admin`
**Car** — `title, brand, category: Hatchback|Sedan|SUV|MUV|Coupe|Convertible, model, year,
price, condition: New|Used, fuelType, transmission, kmDriven, color, seats, description,
features[], images[], status: available|reserved|sold, featured, createdBy`
**Car inventory (admin-only)** — `stockNumber, purchasePrice, purchaseDate, vendor,
soldPrice, soldDate` (all `select: false`, hidden from public car APIs)
**Booking** — `user → User, car → Car, fullName, phone, email, type: test-drive|inquiry,
preferredDate, message, status: pending|confirmed|completed|cancelled`
**Contact** — `name, email, phone, subject, message, status: new|read|resolved,
source: website|manual`
**Transaction** — `type: income|expense, category, amount, date, method, reference,
description, car → Car, createdBy → User` (admin-only accounting ledger)

## 4. API Surface

| Method | Endpoint                     | Access  | Purpose                          |
| ------ | ---------------------------- | ------- | -------------------------------- |
| POST   | `/api/auth/register`         | public  | register customer                |
| POST   | `/api/auth/login`            | public  | login, returns JWT + user        |
| GET    | `/api/auth/me`               | user    | current profile                  |
| PUT    | `/api/auth/profile`          | user    | update name/phone/password       |
| GET    | `/api/cars`                  | public  | list (search/filter/sort/page)   |
| GET    | `/api/cars/:id`              | public  | car details                      |
| GET    | `/api/cars/filters/meta`     | public  | categories, companies, counts    |
| POST   | `/api/cars`                  | admin   | create car                       |
| PUT    | `/api/cars/:id`              | admin   | update car                       |
| DELETE | `/api/cars/:id`              | admin   | delete car                       |
| GET    | `/api/inventory`             | admin   | stock list + investment summary  |
| PATCH  | `/api/inventory/:id`         | admin   | update stock/purchase/sold data  |
| GET    | `/api/transactions`          | admin   | ledger + finance summary/trend   |
| POST   | `/api/transactions`          | admin   | add income/expense entry         |
| PUT    | `/api/transactions/:id`      | admin   | edit ledger entry                |
| DELETE | `/api/transactions/:id`      | admin   | delete ledger entry              |
| POST   | `/api/bookings`              | user    | book test drive / enquiry        |
| GET    | `/api/bookings/my`           | user    | my bookings                      |
| GET    | `/api/bookings`              | admin   | all bookings                     |
| PATCH  | `/api/bookings/:id/status`   | admin   | change status                    |
| DELETE | `/api/bookings/:id`          | owner/admin | cancel booking               |
| POST   | `/api/contact`               | public  | send enquiry                     |
| POST   | `/api/contact/admin`         | admin   | add manual enquiry               |
| GET    | `/api/contact`               | admin   | list enquiries                   |
| PATCH  | `/api/contact/:id/status`    | admin   | mark read/resolved               |
| GET    | `/api/users`                 | admin   | list users                       |
| PATCH  | `/api/users/:id/role`        | admin   | promote/demote                   |
| DELETE | `/api/users/:id`             | admin   | remove user                      |
| GET    | `/api/stats`                 | admin   | dashboard counters               |
| GET    | `/api/products`              | admin   | POS catalogue                    |
| POST   | `/api/products`              | admin   | add product / service            |
| PUT    | `/api/products/:id`          | admin   | update product                   |
| DELETE | `/api/products/:id`          | admin   | remove product                   |
| GET    | `/api/invoices`              | admin   | customer-wise invoice register   |
| POST   | `/api/invoices`              | admin   | create invoice                   |
| GET    | `/api/invoices/:id`          | admin   | invoice detail                   |
| GET    | `/api/invoices/:id/pdf`      | admin   | download A4 PDF invoice          |
| PUT    | `/api/invoices/:id`          | admin   | edit invoice                     |
| POST   | `/api/invoices/:id/payments` | admin   | record payment                   |
| PATCH  | `/api/invoices/:id/cancel`   | admin   | cancel invoice + revert stock    |
| DELETE | `/api/invoices/:id`          | admin   | delete invoice + revert stock    |
| GET    | `/api/customers`             | admin   | customer-wise aggregation        |
| GET    | `/api/customers/:key`        | admin   | customer detail + history        |
| GET    | `/api/reports/sales`         | admin   | date-range sales report          |

## 5. Build Roadmap (phases)

1. **Scaffold** — folders, package manifests, env, DB config, Express app. ✅
2. **Models + auth** — Mongoose schemas, JWT login/register, protect/admin middleware. ✅
3. **Car CRUD** — filters, pagination, admin-only writes, seed data. ✅
4. **Bookings & contacts** — customer flows, admin status management. ✅
5. **Redux store** — auth/cars/bookings/contact slices using `createAsyncThunk`, axios interceptor. ✅
6. **UI** — layout, home, inventory, details, auth pages, dashboard, admin panels. ✅
7. **Run & verify** — install deps, start API + Vite, smoke-test endpoints. ✅
8. **Hardening & production** — image uploads (local + optional Cloudinary),
   email notifications (Nodemailer/SMTP fallback), Helmet, rate limiting,
   production static serving with SPA fallback, env validation, health check
   with DB state, API integration tests, GitHub Actions CI, `render.yaml`
   one-click deploy and Vercel SPA config. ✅
9. **Admin finance** — inventory stock/purchase/sold tracking with hidden cost
   fields, income/expense ledger, 6-month cash-flow trend, dashboard finance
   summary and admin pages. ✅
10. **Billing & POS** — customer-wise invoices with GST lines, atomic numbering,
    payments and outstanding balance, POS counter with receipt printing, product
    catalogue, customers view, sales reports and CSV export, automatic stock and
    accounting ledger sync. ✅
11. **Next (post-MVP)** — EMI plans, saved cars/wishlist, reviews,
    multi-branch support, advanced analytics.

## 6. Demo Accounts (after `npm run seed`)

- Admin — `admin@jayganesh.com` / `Admin@123`
- Customer — `customer@example.com` / `Customer@123`
