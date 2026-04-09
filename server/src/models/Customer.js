import mongoose from "mongoose";

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, default: "Walk-in Customer" },
    mobile: { type: String, required: true },
    email: { type: String, default: "" },
    lastTrolleyId: { type: String, default: "" },
    lastSessionId: { type: String, default: "" },
    visitCount: { type: Number, default: 0 },
    lifetimeSpend: { type: Number, default: 0 },
    loyaltyPoints: { type: Number, default: 0 }
  },
  { timestamps: true }
);

customerSchema.index({ mobile: 1 }, { unique: true });

export const Customer = mongoose.model("Customer", customerSchema);
