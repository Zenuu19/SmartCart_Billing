import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    barcode: { type: String, index: true },
    name: { type: String, required: true, trim: true },
    price: { type: mongoose.Schema.Types.Mixed, default: "0" },
    weight: { type: String, default: "" },
    mfg_date: { type: String, default: "" },
    exp_date: { type: String, default: "" }
  },
  { timestamps: true, collection: "products" }
);

export const Product = mongoose.model("Product", productSchema);
