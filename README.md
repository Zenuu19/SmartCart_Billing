# Smartest Shopping Billing Website (MERN)

This project is a complete MERN billing platform connected to your existing MongoDB database: `barcodedb`.

## What You Get

- Real-time cart synchronization from MongoDB `cartitems` collection using Change Streams + Socket.IO
- Trolley-aware billing workflow (switch between `T1` to `T10`)
- Full billing operations:
  - Live cart view
  - Quantity update
  - Item remove
  - Manual item add
  - Bill generation (checkout)
  - Tax, discount, grand total, payment tracking
  - Recent bills history
- Professional unique UI with custom theme, typography, gradients, glass panels, and responsive design

## Project Structure

- `server/` -> Express + MongoDB + Socket.IO backend
- `client/` -> React + Vite frontend

## Backend Setup

1. Open terminal in `server`
2. Copy `.env.example` to `.env`
3. Configure values:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/barcodedb
CLIENT_ORIGIN=http://localhost:5173
TAX_PERCENT=5
```

4. Run backend:

```bash
npm install
npm run dev
```

## Frontend Setup

1. Open terminal in `client`
2. Copy `.env.example` to `.env`
3. Configure values:

```env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

4. Run frontend:

```bash
npm install
npm run dev
```

## API Endpoints

### Health
- `GET /api/health`

### Cart Items
- `GET /api/cart-items`
- `GET /api/cart-items/trolley/:trolleyId`
- `POST /api/cart-items`
- `PATCH /api/cart-items/:id/quantity`
- `DELETE /api/cart-items/:id`

### Billing
- `GET /api/bills`
- `POST /api/bills/checkout`

### Dashboard
- `GET /api/dashboard/summary`

## Real-Time Events

- `cartitems:changed` emitted whenever cart data changes
- Clients can join room: `trolley:<id>` using `trolley:join`

## Important MongoDB Note

MongoDB Change Streams require your MongoDB to run as a replica set (including single-node replica set in local setup).

If you are using local MongoDB and change stream events are not firing, initialize replica set once:

```bash
mongosh
rs.initiate()
```

## Recommended Next Upgrades

- Product master + inventory stock management
- Role-based login (Admin/Cashier)
- Printable invoice template + PDF export
- Barcode scanner hardware integration endpoint
- Daily sales reports and analytics charts
