import { Customer } from "../models/Customer.js";

export async function searchCustomers(req, res) {
  const query = String(req.query.query || "").trim();

  if (!query) {
    const customers = await Customer.find().sort({ updatedAt: -1 }).limit(8).lean();
    return res.json({ customers });
  }

  const regex = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");

  const customers = await Customer.find({
    $or: [{ name: regex }, { mobile: regex }, { email: regex }]
  })
    .sort({ updatedAt: -1 })
    .limit(10)
    .lean();

  return res.json({ customers });
}
