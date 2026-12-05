# 🛒 CPMS: Commodity Price Monitoring System

A full-stack platform that helps keep **essential commodity prices fair**. An administrator publishes the official **retail and wholesale price** of everyday goods (rice, lentils, oil, sugar…). Shops register and list what they sell. Customers check the official prices and **report shops that overcharge**, with photo evidence. The admin reviews reports by **division → district → sub-district → union**, follows trends on charts, and marks each case solved.

Built with **React**, **Node.js / Express** and **PostgreSQL**, with role-based JWT authentication (admin, shop, customer). The location data is organised around Bangladesh's administrative divisions.

![Customer dashboard](docs/screenshots/customer-reports.png)

---

## ✨ Features

### 👤 Customers
- Register with phone number, password, and **national ID and selfie photos taken with the device camera**.
- Browse the **official price list** for every product, searchable by category.
- **Enter a shop by its ID** to see the shop's details and the products it sells.
- **Report a shop** (registered or not) for overcharging. A report includes the product, a description, a photo taken with the camera, the date and time, the GPS location and the shop's full address.
- Track the status of your own reports (Unsolved / Solved).

### 🏪 Shops
- Register with the shop's address (division, district, sub-district, union, ward, road), its GPS location, and shop, ID and selfie photos.
- Choose which products the shop sells from the admin's price list.
- See the reports filed against the shop and their status.

### 🛠️ Admin
- **Dashboard charts** (Chart.js) of solved and unsolved reports per division, for registered and non-registered shops.
- **Product management:** add, edit and remove products with official retail and wholesale prices, a category and an image.
- **Report management:** filter by division, district and sub-district; open a shop's reports, check the customer's details and evidence, and mark them **Solved** or **Unsolved**.

## 📸 Screenshots

| Home | Report a shop (camera + GPS) |
|---|---|
| ![Public home](docs/screenshots/public-home.jpg) | ![Report form](docs/screenshots/customer-report-form.png) |

| Official price list (customer) | Shop dashboard |
|---|---|
| ![Products](docs/screenshots/customer-products.png) | ![Shop dashboard](docs/screenshots/shop-dashboard.png) |

| Admin: reports by division | Admin: product management |
|---|---|
| ![Admin dashboard](docs/screenshots/admin-dashboard.png) | ![Admin products](docs/screenshots/admin-products.png) |

| Admin: registered-shop reports | Admin: report details |
|---|---|
| ![Registered shop reports](docs/screenshots/admin-reg-reports.png) | ![Report details](docs/screenshots/admin-report-details.png) |

<sub>The screenshots use sample data. The ID card and selfie images are illustrations labelled "SAMPLE".</sub>

## 🧰 Tech Stack

| Layer | Technologies |
|---|---|
| Frontend (2 apps) | React 18 (Create React App), React Router 5, React-Bootstrap, Chart.js (`react-chartjs-2`) |
| Backend | Node.js, Express, `pg` (node-postgres) |
| Database | PostgreSQL |
| Auth | JWT (`jsonwebtoken`) with roles (`admin` / `shop` / `customer`) and a 7-day expiry; passwords hashed with `bcrypt` |
| Browser APIs | MediaDevices (camera capture), Geolocation |

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Clients
      S["shop app (port 3000)<br/>public home · shop · customer"]
      A["admin app (port 3001)<br/>dashboard · products · reports"]
    end
    S -->|REST + JWT| API
    A -->|REST + JWT| API
    subgraph API["Express API (port 5000)"]
      R1["/auth: shop & customer register/login"]
      R2["/admin: admin auth"]
      R3["/products: price list & shop inventory"]
      R4["/shop: shop lookup & report submission"]
      R5["/adminreport: report queries & status"]
      R6["/location: division → district → upazila → union"]
    end
    API --> DB[(PostgreSQL)]
```

### Security model
- Every token carries a **role**, and `requireRole()` (`server/middlewares/auth.js`) checks it on each protected route. A shop or customer token can't reach admin endpoints.
- **Admin:** manages the price list and all reports. The admin account is created once, through the first-run registration. After that, registration is closed.
- **Shop:** can only change its own product list and see the reports filed against it.
- **Customer:** can look up shops, submit reports and see only their own reports. The server takes the customer's identity and the shop's details from the database, not from the request.
- API responses never include password hashes, and a shop's ID card photos are never shown to customers.
- The server refuses to start with a missing or weak `jwtSecret`.
- The React apps read the API address from `REACT_APP_API_URL` (`src/api.js`), which also attaches the login token to every request.

The repo is a small monorepo:

```
admin/     React app for the administrator
shop/      React app for the public home, shops and customers
  └── src/api.js     API base URL + attaches the login token to requests
server/    Express REST API
  ├── routes/        auth, products, reports, location endpoints
  ├── middlewares/   role-based JWT checks (auth.js)
  ├── bin/sql/database.sql   schema
  ├── bin/configdb.sh        creates the tables
  └── bin/seed.js            demo data (products, locations, accounts, reports)
```

### Data model

| Table | Purpose |
|---|---|
| `products` | Official price list: name, retail price, wholesale price, category, image |
| `shops` | Registered shops: phone, hashed password, full address, GPS location, photos |
| `available` | Which products each shop sells (shop ↔ product) |
| `customers` | Customers: phone, hashed password, ID and selfie photos |
| `reports` / `nonregreports` | Overcharging reports against registered and non-registered shops, with evidence and a status |
| `locations` | Administrative hierarchy: division → district → upazila → union |
| `admin` | Admin account |

## 🚀 Getting Started

### Prerequisites
- Node.js 18 or later
- PostgreSQL 14 or later

### 1. Clone and install

```bash
git clone https://github.com/AongCho880/CPMS.git
cd CPMS
(cd server && npm install)
(cd admin  && npm install)
(cd shop   && npm install)
```

### 2. Create the database

```bash
sudo -u postgres psql -c "CREATE USER cpms_user WITH PASSWORD 'choose-a-strong-password';"
sudo -u postgres psql -c "CREATE DATABASE cpmsdb OWNER cpms_user;"
```

### 3. Configure the server

```bash
cd server
cp .env.example .env    # set jwtSecret (long random string) and DB_PASSWORD
npm run db:setup        # creates the tables
npm run seed            # optional: demo data (⚠️ deletes existing data)
```

The demo seed adds sample products, a small set of locations, shops, customers and reports. Every demo account uses the password **`demo1234`**:

| Role | App | Login |
|---|---|---|
| Admin | admin app | `admin@cpms.demo` |
| Shop | shop app → Shop | `01711000001` (shop ID 10001) |
| Customer | shop app → Customer | `01700000011` (try entering shop ID `10002`) |

Without the seed, open the admin app and use **Register** once to create the admin account. Then load your full division/district/upazila/union list into the `locations` table.

### 4. Run all three parts

```bash
# terminal 1: API on http://localhost:5000
cd server && npm start

# terminal 2: shop and customer app on http://localhost:3000
cd shop && npm start

# terminal 3: admin app on http://localhost:3001
cd admin && PORT=3001 npm start      # Windows PowerShell: $env:PORT=3001; npm start
```

To point the apps at a deployed API, copy `admin/.env.example` and `shop/.env.example` to `.env` and set `REACT_APP_API_URL`. On the server, set `CORS_ORIGINS` to your front-end URLs.

Camera capture and GPS need a secure context: `localhost` works in development, and production must use HTTPS.

## 🗺️ Roadmap

- [ ] Map view of reported shops
- [ ] Price history and notifications when official prices change
- [ ] Deployment (Docker Compose)

## 👥 Authors

**Aong Cho**: [GitHub @AongCho880](https://github.com/AongCho880)
