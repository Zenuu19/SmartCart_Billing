import { Counter } from "../models/Counter.js";

export async function createInvoiceNumber(prefix = "INV") {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const dateStamp = `${y}${m}${d}`;
  const safePrefix = String(prefix || "INV").toUpperCase();
  const counterKey = `invoice:${safePrefix}:${dateStamp}`;

  const counter = await Counter.findOneAndUpdate(
    { key: counterKey },
    { $inc: { value: 1 } },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const serial = String(counter.value).padStart(4, "0");
  return `${safePrefix}-${dateStamp}-${serial}`;
}
