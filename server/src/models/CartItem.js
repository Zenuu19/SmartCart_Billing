import mongoose from "mongoose";

const cartItemSchema = new mongoose.Schema(
  {
    barcode: { type: String, trim: true, index: true },
    itemName: { type: String, trim: true },
    name: { type: String, trim: true },
    category: { type: String, default: "General" },
    trolleyId: { type: String, index: true },
    trolley_no: { type: String, index: true },
    quantity: { type: Number, default: 1, min: 0 },
    qty: { type: Number, min: 0 },
    unitPrice: { type: Number, min: 0 },
    price: { type: mongoose.Schema.Types.Mixed },
    line_total: { type: mongoose.Schema.Types.Mixed },
    discountPercent: { type: Number, default: 0, min: 0, max: 100 },
    status: {
      type: String,
      enum: ["IN_CART", "BILLED"],
      default: "IN_CART"
    }
  },
  { timestamps: true, collection: "cartitems" }
);

cartItemSchema.virtual("lineTotal").get(function lineTotal() {
  const quantity = Number(this.quantity ?? this.qty ?? 0);
  const unitPrice = Number(this.unitPrice ?? this.price ?? 0);
  const subtotal = quantity * unitPrice;
  const discount = (subtotal * Number(this.discountPercent || 0)) / 100;
  return Number((subtotal - discount).toFixed(2));
});

cartItemSchema.set("toJSON", { virtuals: true });
cartItemSchema.set("toObject", { virtuals: true });

export const CartItem = mongoose.model("CartItem", cartItemSchema);
