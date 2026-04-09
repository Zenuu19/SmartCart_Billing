import "dotenv/config";
import cors from "cors";
import express from "express";
import http from "http";
import morgan from "morgan";
import { Server } from "socket.io";
import { ZodError } from "zod";

import { connectDatabase } from "./config/db.js";
import { billingRouter } from "./routes/billingRoutes.js";
import { cartRouter } from "./routes/cartRoutes.js";
import { customerRouter } from "./routes/customerRoutes.js";
import { dashboardRouter } from "./routes/dashboardRoutes.js";
import { productRouter } from "./routes/productRoutes.js";
import { storeRouter } from "./routes/storeRoutes.js";
import { setupRealtime, startCartItemsWatcher } from "./services/realtime.js";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true
  }
});

setupRealtime(io);

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
    credentials: true
  })
);
app.use(express.json({ limit: "2mb" }));
app.use(morgan("dev"));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", name: "smart-billing-server" });
});

app.use("/api/cart-items", cartRouter);
app.use("/api/bills", billingRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/store", storeRouter);
app.use("/api/customers", customerRouter);
app.use("/api/products", productRouter);

app.use((error, _req, res, _next) => {
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: "Validation failed",
      issues: error.issues
    });
  }

  console.error(error);
  return res.status(500).json({ message: "Internal server error" });
});

const port = Number(process.env.PORT || 5000);
const mongoUri = process.env.MONGO_URI;

if (!mongoUri) {
  throw new Error("MONGO_URI is required. Add it in .env file.");
}

connectDatabase(mongoUri)
  .then((db) => {
    startCartItemsWatcher(db);

    server.listen(port, () => {
      console.log(`Server started on http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error("Database connection failed:", error.message);
    process.exit(1);
  });
