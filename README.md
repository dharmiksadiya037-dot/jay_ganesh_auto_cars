# Jay Ganesh Auto Cars — MERN Web App

A full-stack car showroom app built with **MongoDB, Express, React, Redux Toolkit
(createAsyncThunk) and Vite**.

Customers can browse inventory by category and company, filter by fuel/price,
view detailed specs, book a test drive and send enquiries. Admins get a dashboard
to manage cars, stock/purchase costs, bookings, enquiries, users, income and
expenses — plus a customer-wise billing module, POS counter and sales reports.

> Full feature list and roadmap: see [`PLAN.md`](./PLAN.md).

---

## Tech stack

- **Backend:** Node.js, Express 4, Mongoose 8, JWT auth, bcryptjs, express-validator
- **Hardening:** Helmet, express-rate-limit, Multer uploads (Cloudinary optional)
- **Email:** Nodemailer (console fallback when SMTP is not configured)
- **Frontend:** React 18, Vite 6, React Router 6, Redux Toolkit, react-redux, Axios
- **Database:** MongoDB (local or Atlas)
- **Styling:** hand-written CSS (responsive, dark header / light content)

---

## Prerequisites

- Node.js 18+ (tested on Node 26)
- npm 9+
- MongoDB running locally on `mongodb://127.0.0.1:27017` **or** a MongoDB Atlas URI

---

## Quick start

**Windows shortcut:** double-click `start-dev.bat` — it opens the API and client in
two terminals. (The rest of this section explains the manual steps.)

> If `npm` is not recognised in your terminal, add `C:\Program Files\nodejs` to
> your PATH or reopen the terminal after installing Node.

### 1. Backend

```bash
cd server
npm install
copy .env.example .env      # Windows  (macOS/Linux: cp .env.example .env)
npm run seed                # adds demo users, 12 cars, products and invoices
npm run dev                 # http://localhost:5000
```

`.env` defaults:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/jayganesh_autocars
JWT_SECRET=change_this_to_a_long_random_string
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### 2. Frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev                 # http://localhost:5173
```

Vite proxies every `/api` request to `http://localhost:5000`, so no CORS setup is
needed in development.

### 3. Login

| Role     | Email                  | Password      |
| -------- | ---------------------- | ------------- |
| Admin    | admin@jayganesh.com    | Admin@123     |
| Customer | customer@example.com   | Customer@123  |

The login page has one-click buttons to fill the demo credentials.

---

## Scripts

### server

| Script        | What it does                                    |
| ------------- | ----------------------------------------------- |
| `npm run dev` | Start API with nodemon (auto-reload)            |
| `npm start`   | Start API in production mode                    |
| `npm run seed`| Seed demo users, cars, products and invoices        |
| `npm run seed -- --fresh` | Wipe collections then reseed         |
| `npm test`    | Run the API smoke tests (`node:test`)           |

### client

| Script          | What it does              |
| --------------- | ------------------------- |
| `npm run dev`   | Start Vite dev server     |
| `npm run build` | Production build to dist/ |
| `npm run preview` | Preview production build |

---

## Project structure

```
server/
  src/
    app.js / server.js        # Express app + bootstrap
    config/db.js              # Mongo connection
    models/                   # User, Car, Booking, Contact, Transaction,
                              # Product, Invoice, Counter
    controllers/              # business logic (cars, inventory, accounting, ...)
    routes/                   # /api/auth, /api/cars, /api/inventory, ...
    middleware/               # protect, adminOnly, validation, errors
    utils/                    # asyncHandler, JWT, seed, mailer, invoice math
client/
  src/
    app/store.js              # Redux store (thunk included by default)
    api/axiosClient.js        # Axios instance + JWT interceptor
    features/                 # auth, cars, bookings, contact, users, stats,
                              # inventory, accounting, products, invoices,
                              # customers, reports slices
    components/               # Navbar, CarCard, AdminLayout, guards, ...
    pages/                    # public pages + admin/ pages (POS, invoices, ...)
    styles.css                # global design system
render.yaml                   # one-click Render deploy (API + client)
.github/workflows/ci.yml      # tests + client build on push/PR
```

---

## API overview

Base URL: `http://localhost:5000/api`

| Method | Endpoint                   | Access      |
| ------ | -------------------------- | ----------- |
| POST   | `/auth/register`           | Public      |
| POST   | `/auth/login`              | Public      |
| POST   | `/auth/forgot-password`    | Public      |
| POST   | `/auth/reset-password/:token` | Public   |
| GET    | `/auth/me`                 | User        |
| PUT    | `/auth/profile`            | User        |
| GET    | `/cars`                    | Public      |
| GET    | `/cars/filters/meta`       | Public      |
| GET    | `/cars/:id`                | Public      |
| POST   | `/cars`                    | Admin       |
| PUT    | `/cars/:id`                | Admin       |
| DELETE | `/cars/:id`                | Admin       |
| GET    | `/inventory`               | Admin       |
| GET    | `/inventory/:id`           | Admin       |
| PATCH  | `/inventory/:id`           | Admin       |
| GET    | `/transactions`            | Admin       |
| POST   | `/transactions`            | Admin       |
| PUT    | `/transactions/:id`        | Admin       |
| DELETE | `/transactions/:id`        | Admin       |
| GET    | `/products`                | Admin       |
| POST   | `/products`                | Admin       |
| PUT    | `/products/:id`            | Admin       |
| DELETE | `/products/:id`            | Admin       |
| GET    | `/invoices`                | Admin       |
| POST   | `/invoices`                | Admin       |
| GET    | `/invoices/:id`            | Admin       |
| GET    | `/invoices/:id/pdf`        | Admin       |
| PUT    | `/invoices/:id`            | Admin       |
| POST   | `/invoices/:id/payments`   | Admin       |
| DELETE | `/invoices/:id/payments/:paymentId` | Admin |
| PATCH  | `/invoices/:id/cancel`     | Admin       |
| DELETE | `/invoices/:id`            | Admin       |
| GET    | `/customers`               | Admin       |
| GET    | `/customers/:key`          | Admin       |
| GET    | `/reports/sales`           | Admin       |
| POST   | `/bookings`                | User        |
| GET    | `/bookings/my`             | User        |
| GET    | `/bookings`                | Admin       |
| PATCH  | `/bookings/:id/status`     | Admin       |
| DELETE | `/bookings/:id`            | Owner/Admin |
| POST   | `/contact`                 | Public      |
| GET    | `/contact`                 | Admin       |
| PATCH  | `/contact/:id/status`      | Admin       |
| DELETE | `/contact/:id`             | Admin       |
| GET    | `/users`                   | Admin       |
| PATCH  | `/users/:id/role`          | Admin       |
| DELETE | `/users/:id`               | Admin       |
| GET    | `/stats`                   | Admin       |
| GET    | `/health`                  | Public      |

Authenticated requests send `Authorization: Bearer <token>`. The token is stored
in `localStorage` and attached automatically by the Axios request interceptor.

---

## Supported car filters

`GET /api/cars?search=&category=&brand=&fuelType=&condition=&transmission=&status=&minPrice=&maxPrice=&featured=true&sort=price-asc&page=1&limit=9`

`GET /api/cars/filters/meta` returns the available `categories`, `categoryStats`
(category → companies → car counts) and `companyStats` used by the category-wise
and company-wise browsing UI.

Sort values: `newest`, `price-asc`, `price-desc`, `year-desc`, `km-asc`.

---

## Public website extras

- **EMI estimate on every car card** — calculated at 20% down payment, 60 months
  and 9.5% p.a. (indicative only).
- **EMI calculator on car details** — adjust down payment (10–60%), tenure
  (12–84 months) and interest rate (8–14%) to see monthly EMI, loan amount,
  total interest and total payable instantly.
- **WhatsApp enquiry** — a floating WhatsApp button on every public page plus
  car-specific "WhatsApp" and "Chat on WhatsApp" buttons that pre-fill the car
  name, year, price and link. Finance enquiries pre-fill the chosen EMI inputs.
- **Share car** — uses the Web Share API where available and copies the link
  otherwise.
- **Sell Your Car** (`/sell-your-car`) — public exchange/sell lead form with an
  expected price, condition and a free-evaluation pitch. Submits to
  `POST /api/contact` with `source: "sell-car"` and appears in the admin
  Enquiries list tagged "Sell my car".
- **Forgot password** — `/forgot-password` emails a 30-minute one-time reset
  link (hashed token stored on the user). Without SMTP configured, the link is
  logged and returned as `devResetUrl` in development so the flow is testable.
- Sales number, WhatsApp number and deep-link helper live in
  `client/src/utils/contact.js`; update it once to change them everywhere.

---

## Inventory & accounting (admin)

- **Inventory** (`/admin/inventory`) tracks stock number, purchase price/date,
  vendor, sold price/date and status. Purchase cost fields are `select: false`
  on the car schema, so public car APIs never expose them.
- **Accounting** (`/admin/accounting`) is an income/expense ledger with add, edit
  and delete, filters, category totals and a 6-month cash-flow chart.
- The admin dashboard shows stock investment, expected/realised profit, income,
  expense and net profit sourced from both modules.
- `npm run seed` backfills stock/purchase data for existing cars and inserts
  demo ledger entries once.

## Billing, POS & customers (admin)

- **POS** (`/admin/pos`) rings up cars, accessories, insurance, RTO and service
  charges with per-line GST, discounts, cash/UPI/card/cheque payment and change
  due. Completing a sale creates a numbered invoice and receipt.
- **Invoices** (`/admin/invoices`) is a customer-wise billing register: search by
  invoice no./customer/phone, filter by status, payment status and date range,
  record or remove payments, cancel, delete, print an A4 invoice or download a
  server-generated PDF (`GET /invoices/:id/pdf`, built with PDFKit).
- Invoice numbers are atomic (`INV-YYYY-0001`) via a `Counter` collection. Line
  kinds are `car | product | service | custom`; GST rates are `0/5/12/18/28`.
  Totals, tax and round-off are computed by `utils/invoiceMath.js` on the server
  and mirrored in `client/src/utils/billing.js`.
- Creating an invoice marks linked cars **sold** and decrements tracked product
  stock. Cancelling/deleting reverts those effects. Every payment is posted to
  the accounting ledger as income and linked with `Transaction.invoice`.
- **Products** (`/admin/products`) is the POS catalogue: accessories with stock
  tracking plus services, insurance, RTO and warranty charges.
- **Customers** (`/admin/customers`) groups invoices by hidden `customerKey`
  (`user:`, `phone:`, `email:`, `name:`) and shows lifetime billed, paid,
  outstanding, invoice history, bookings and enquiries.
- **Reports** (`/admin/reports`) shows date-range revenue, collections, GST,
  discounts, daily revenue chart, payment-method and item-type breakdown, top
  customers and CSV export.
- Purchase cost and sold-price fields remain `select: false`, so none of this
  appears in public car APIs.

## Image uploads

In the admin car form you can now upload images directly (up to 8 files, 5 MB each).

- **Without cloud credentials** files are saved to `server/uploads` and served at
  `/uploads/<file>` (works out of the box in development).
- **With Cloudinary** set `CLOUDINARY_URL` (or the three `CLOUDINARY_*` variables)
  in `server/.env`; uploads go to Cloudinary and the returned secure URLs are
  stored on the car.
- `POST /api/upload` (admin only, multipart field name: `images`) returns `{ urls: [] }`.

## Email notifications

`server/src/utils/mailer.js` notifies you about new bookings and contact enquiries.

- Without SMTP it prints the notification to the API console.
- To send real email, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`,
  `SMTP_FROM` and `NOTIFY_EMAIL` in `server/.env`.

## Production deployment (single server)

```bash
cd client && npm run build
cd ../server
# Windows PowerShell: $env:NODE_ENV="production"
NODE_ENV=production npm start
```

In production Express serves `client/dist`, including SPA deep links, and keeps
API routes separate. Tested: `/` → 200, `/cars/:id` → 200 (SPA fallback),
`/api/*` → JSON, unknown API → 404.

### Deploy to Render (single service, free tier)

`render.yaml` is ready at the repo root, so the whole app deploys as one
service (API + built React client):

1. Push the project to GitHub.
2. In Render choose **New → Blueprint**, pick the repo and apply `render.yaml`.
3. Paste a MongoDB Atlas connection string into `MONGO_URI` when prompted.
   `JWT_SECRET` is generated automatically.
4. After the first deploy, open `https://<service>.onrender.com`.
   `/api/health` should return `{"status":"ok","database":"connected"}`.
5. Seed the production database once from the Render shell:
   `npm run seed --prefix server`.

For local uploads to survive redeploys, set `CLOUDINARY_URL` in Render.
Without it, images are stored on the instance disk and disappear on redeploy.

### Deploy client and API separately (optional)

Deploy the client to Vercel/Netlify and the API to Render/Railway with MongoDB
Atlas. Set `VITE_API_URL=https://your-api.example.com/api` at build time and
set the API's `CLIENT_URL` to the deployed frontend origin. `client/vercel.json`
already rewrites SPA routes on Vercel. Local `/uploads` images only work with
the single-service deploy (or when Cloudinary is configured).

### CI

`.github/workflows/ci.yml` runs the API tests against a MongoDB service
container and builds the client on every push/PR to `main`.

## Notes / next steps

- **Wishlist, reviews and EMIs** are not included yet. See `PLAN.md` phase 11.
- **Security for production:** set a long random `JWT_SECRET`, restrict
  `CLIENT_URL`, use HTTPS and keep dependencies updated.
- Uploaded files in `server/uploads` are gitignored; use Cloudinary for
  ephemeral hosts (Render/Railway).
# jay_ganesh_auto_cars
