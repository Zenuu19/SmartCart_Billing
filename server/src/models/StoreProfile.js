import mongoose from "mongoose";

const storeProfileSchema = new mongoose.Schema(
  {
    key: { type: String, default: "primary", unique: true, index: true },
    storeName: { type: String, default: "NovaCart Super Mart" },
    branchName: { type: String, default: "Main Branch" },
    addressLine1: { type: String, default: "" },
    addressLine2: { type: String, default: "" },
    city: { type: String, default: "" },
    state: { type: String, default: "" },
    postalCode: { type: String, default: "" },
    phone: { type: String, default: "" },
    email: { type: String, default: "" },
    gstin: { type: String, default: "" },
    invoicePrefix: { type: String, default: "INV" },
    taxPercent: { type: Number, default: 5 },
    currencyCode: { type: String, default: "INR" },
    footerMessage: { type: String, default: "Thank you for shopping with us." },
    returnPolicy: { type: String, default: "Items can be exchanged within 7 days with invoice." }
  },
  { timestamps: true }
);

export const StoreProfile = mongoose.model("StoreProfile", storeProfileSchema);
