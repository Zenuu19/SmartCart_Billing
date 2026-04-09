import mongoose from "mongoose";

const billedItemSchema = new mongoose.Schema(
  {
    cartItemId: { type: mongoose.Schema.Types.ObjectId, ref: "CartItem" },
    barcode: String,
    itemName: String,
    category: String,
    quantity: Number,
    unitPrice: Number,
    discountPercent: Number,
    lineTotal: Number
  },
  { _id: false }
);

const billSchema = new mongoose.Schema(
  {
    invoiceNumber: { type: String, unique: true, index: true },
    trolleyId: { type: String, index: true },
    sessionId: { type: String, index: true },
    customer: {
      name: { type: String, default: "Walk-in Customer" },
      mobile: { type: String, default: "" },
      email: { type: String, default: "" }
    },
    store: {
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
      footerMessage: { type: String, default: "" },
      returnPolicy: { type: String, default: "" },
      currencyCode: { type: String, default: "INR" }
    },
    cashierName: { type: String, default: "System" },
    paymentMethod: {
      type: String,
      enum: ["CASH", "RAZORPAY"],
      default: "CASH"
    },
    paymentReference: { type: String, default: "" },
    notes: { type: String, default: "" },
    items: [billedItemSchema],
    itemCount: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    taxPercent: { type: Number, default: 5 },
    taxAmount: { type: Number, default: 0 },
    roundOff: { type: Number, default: 0 },
    grandTotal: { type: Number, default: 0 },
    customerPaid: { type: Number, default: 0 },
    balance: { type: Number, default: 0 },
    dueAmount: { type: Number, default: 0 },
    loyaltyPointsEarned: { type: Number, default: 0 },
    paymentStatus: {
      type: String,
      enum: ["PAID", "PARTIAL", "UNPAID"],
      default: "UNPAID"
    }
  },
  { timestamps: true }
);

export const Bill = mongoose.model("Bill", billSchema);
