import { Product } from "../models/Product.js";

function mapProduct(item) {
  return {
    _id: item._id,
    barcode: item.barcode || "",
    name: item.name || "Unnamed Product",
    unitPrice: Number(item.price || 0),
    weight: item.weight || "",
    mfgDate: item.mfg_date || "",
    expDate: item.exp_date || ""
  };
}

export async function searchProducts(req, res) {
  const query = String(req.query.query || "").trim();

  if (!query) {
    const products = await Product.find().sort({ updatedAt: -1 }).limit(20).lean();
    return res.json({ products: products.map(mapProduct) });
  }

  const safe = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(safe, "i");

  const products = await Product.find({
    $or: [{ name: regex }, { barcode: regex }]
  })
    .sort({ updatedAt: -1 })
    .limit(20)
    .lean();

  return res.json({ products: products.map(mapProduct) });
}
