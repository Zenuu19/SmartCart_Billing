import crypto from "crypto";
import Razorpay from "razorpay";
import { z } from "zod";
import { Bill } from "../models/Bill.js";
import { CartItem } from "../models/CartItem.js";
import { Customer } from "../models/Customer.js";
import { StoreProfile } from "../models/StoreProfile.js";
import { createInvoiceNumber } from "../utils/invoice.js";
import { emitCartChanged } from "../services/realtime.js";

const checkoutSchema = z.object({
  trolleyId: z.string().min(1),
  sessionId: z.string().min(1).optional(),
  customerName: z.string().optional(),
  customerMobile: z.string().optional(),
  customerEmail: z.string().optional(),
  cashierName: z.string().optional(),
  paymentMethod: z.enum(["CASH", "RAZORPAY"]).optional(),
  paymentReference: z.string().optional(),
  notes: z.string().optional(),
  extraDiscountPercent: z.number().min(0).max(100).optional(),
  customerPaid: z.number().min(0).optional()
});

const razorpayOrderSchema = checkoutSchema.pick({
  trolleyId: true,
  sessionId: true,
  customerName: true,
  customerMobile: true,
  customerEmail: true,
  extraDiscountPercent: true
});

const razorpayVerifySchema = checkoutSchema.extend({
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1)
});

const activeStatusFilter = {
  $or: [
    { status: "IN_CART" },
    { status: { $exists: false } },
    { status: null },
    { status: "" }
  ]
};

let razorpayClient;

function getRazorpayClient() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    throw new Error("Razorpay keys are missing in environment");
  }

  if (!razorpayClient) {
    razorpayClient = new Razorpay({ key_id, key_secret });
  }

  return razorpayClient;
}

async function getPrimaryStoreProfile() {
  return (
    (await StoreProfile.findOne({ key: "primary" }).lean()) ||
    (await StoreProfile.create({ key: "primary" })).toObject()
  );
}

async function resolveCheckoutContext({ trolleyId, sessionId, extraDiscountPercent = 0 }) {
  const storeProfile = await getPrimaryStoreProfile();
  const taxPercent = Number(storeProfile.taxPercent ?? process.env.TAX_PERCENT ?? 5);

  let effectiveSessionId = sessionId || "";

  if (!effectiveSessionId) {
    const latestSessionItem = await CartItem.findOne({
      $and: [{ $or: [{ trolleyId }, { trolley_no: trolleyId }] }, activeStatusFilter],
      $or: [
        { sessionId: { $exists: true, $ne: "" } },
        { session_id: { $exists: true, $ne: "" } }
      ]
    })
      .sort({ scanned_at: -1, updatedAt: -1, createdAt: -1 })
      .lean();

    effectiveSessionId = latestSessionItem?.sessionId || latestSessionItem?.session_id || "";
  }

  const andFilters = [{ $or: [{ trolleyId }, { trolley_no: trolleyId }] }, activeStatusFilter];

  if (effectiveSessionId) {
    andFilters.push({
      $or: [{ sessionId: effectiveSessionId }, { session_id: effectiveSessionId }]
    });
  }

  const items = await CartItem.find({ $and: andFilters }).lean();

  if (!items.length) {
    return null;
  }

  const enriched = items.map((item) => {
    const quantity = Number(item.quantity ?? item.qty ?? 0);
    const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
    const amount = quantity * unitPrice;
    const lineDiscount = (amount * (item.discountPercent || 0)) / 100;
    const lineTotal = amount - lineDiscount;

    return {
      cartItemId: item._id,
      barcode: item.barcode,
      itemName: item.itemName || item.name || "Unnamed Item",
      category: item.category,
      quantity,
      unitPrice,
      discountPercent: item.discountPercent || 0,
      lineTotal: Number(lineTotal.toFixed(2))
    };
  });

  const subtotal = enriched.reduce((sum, item) => sum + item.lineTotal, 0);
  const discountAmount = (subtotal * extraDiscountPercent) / 100;
  const taxableAmount = subtotal - discountAmount;
  const taxAmount = (taxableAmount * taxPercent) / 100;
  const unroundedTotal = taxableAmount + taxAmount;
  const grandTotal = Math.round(unroundedTotal);
  const roundOff = grandTotal - unroundedTotal;

  return {
    trolleyId,
    effectiveSessionId,
    items: enriched,
    andFilters,
    storeProfile,
    taxPercent,
    subtotal: Number(subtotal.toFixed(2)),
    discountAmount: Number(discountAmount.toFixed(2)),
    taxAmount: Number(taxAmount.toFixed(2)),
    roundOff: Number(roundOff.toFixed(2)),
    grandTotal: Number(grandTotal.toFixed(2))
  };
}

async function finalizeCheckout({ checkoutPayload, context, forcePaid = false, referenceOverride = "" }) {
  const cleanMobile = String(checkoutPayload.customerMobile || "").trim();
  const cleanName = String(checkoutPayload.customerName || "").trim() || "Walk-in Customer";
  const cleanEmail = String(checkoutPayload.customerEmail || "").trim();
  const loyaltyPointsEarned = Math.max(0, Math.floor(context.grandTotal / 100));
  const paymentReference = String(referenceOverride || checkoutPayload.paymentReference || "").trim();
  const notes = String(checkoutPayload.notes || "").trim();

  if (paymentReference) {
    const existingBill = await Bill.findOne({ paymentReference }).lean();
    if (existingBill) {
      return existingBill;
    }
  }

  const customerPaid = forcePaid
    ? context.grandTotal
    : Number(checkoutPayload.customerPaid || 0);
  const balance = customerPaid - context.grandTotal;
  const dueAmount = Math.max(0, context.grandTotal - customerPaid);

  let paymentStatus = "UNPAID";
  if (customerPaid >= context.grandTotal) {
    paymentStatus = "PAID";
  } else if (customerPaid > 0) {
    paymentStatus = "PARTIAL";
  }

  if (cleanMobile) {
    await Customer.findOneAndUpdate(
      { mobile: cleanMobile },
      {
        $set: {
          name: cleanName,
          email: cleanEmail,
          lastTrolleyId: context.trolleyId,
          lastSessionId: context.effectiveSessionId
        },
        $inc: {
          visitCount: 1,
          lifetimeSpend: Number(context.grandTotal.toFixed(2)),
          loyaltyPoints: loyaltyPointsEarned
        }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  const invoiceNumber = await createInvoiceNumber(context.storeProfile.invoicePrefix || "INV");

  const bill = await Bill.create({
    invoiceNumber,
    trolleyId: context.trolleyId,
    sessionId: context.effectiveSessionId,
    customer: {
      name: cleanName,
      mobile: cleanMobile,
      email: cleanEmail
    },
    store: {
      storeName: context.storeProfile.storeName,
      branchName: context.storeProfile.branchName,
      addressLine1: context.storeProfile.addressLine1,
      addressLine2: context.storeProfile.addressLine2,
      city: context.storeProfile.city,
      state: context.storeProfile.state,
      postalCode: context.storeProfile.postalCode,
      phone: context.storeProfile.phone,
      email: context.storeProfile.email,
      gstin: context.storeProfile.gstin,
      footerMessage: context.storeProfile.footerMessage,
      returnPolicy: context.storeProfile.returnPolicy,
      currencyCode: context.storeProfile.currencyCode || "INR"
    },
    cashierName: checkoutPayload.cashierName,
    paymentMethod: checkoutPayload.paymentMethod,
    paymentReference,
    notes,
    items: context.items,
    itemCount: context.items.length,
    subtotal: context.subtotal,
    discountAmount: context.discountAmount,
    taxPercent: context.taxPercent,
    taxAmount: context.taxAmount,
    roundOff: context.roundOff,
    grandTotal: context.grandTotal,
    customerPaid: Number(customerPaid.toFixed(2)),
    balance: Number(balance.toFixed(2)),
    dueAmount: Number(dueAmount.toFixed(2)),
    loyaltyPointsEarned,
    paymentStatus
  });

  await CartItem.updateMany({ $and: context.andFilters }, { $set: { status: "BILLED" } });

  emitCartChanged({
    operationType: "checkout",
    trolleyId: context.trolleyId,
    sessionId: context.effectiveSessionId,
    billId: String(bill._id)
  });

  return bill;
}

export async function previewCheckout(req, res) {
  const payload = razorpayOrderSchema.parse(req.body);
  const context = await resolveCheckoutContext(payload);

  if (!context) {
    return res.status(400).json({ message: "No active cart items found for this trolley" });
  }

  return res.json({
    trolleyId: context.trolleyId,
    sessionId: context.effectiveSessionId,
    subtotal: context.subtotal,
    discountAmount: context.discountAmount,
    taxAmount: context.taxAmount,
    roundOff: context.roundOff,
    grandTotal: context.grandTotal,
    itemCount: context.items.length,
    currencyCode: context.storeProfile.currencyCode || "INR"
  });
}

export async function createRazorpayOrder(req, res) {
  const payload = razorpayOrderSchema.parse(req.body);
  const context = await resolveCheckoutContext(payload);

  if (!context) {
    return res.status(400).json({ message: "No active cart items found for this trolley" });
  }

  const razorpay = getRazorpayClient();
  const receipt = `rcpt_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  const order = await razorpay.orders.create({
    amount: Math.round(context.grandTotal * 100),
    currency: context.storeProfile.currencyCode || "INR",
    receipt,
    notes: {
      trolleyId: context.trolleyId,
      sessionId: context.effectiveSessionId,
      customerMobile: String(payload.customerMobile || "")
    }
  });

  return res.status(201).json({
    keyId: process.env.RAZORPAY_KEY_ID,
    order,
    sessionId: context.effectiveSessionId,
    amount: context.grandTotal,
    store: {
      storeName: context.storeProfile.storeName,
      branchName: context.storeProfile.branchName,
      phone: context.storeProfile.phone
    }
  });
}

export async function verifyRazorpayPaymentAndCheckout(req, res) {
  const payload = razorpayVerifySchema.parse(req.body);
  const secret = process.env.RAZORPAY_KEY_SECRET;

  if (!secret) {
    return res.status(500).json({ message: "Razorpay key secret is missing" });
  }

  const digest = crypto
    .createHmac("sha256", secret)
    .update(`${payload.razorpayOrderId}|${payload.razorpayPaymentId}`)
    .digest("hex");

  if (digest !== payload.razorpaySignature) {
    return res.status(400).json({ message: "Invalid Razorpay signature" });
  }

  const context = await resolveCheckoutContext(payload);

  if (!context) {
    return res.status(400).json({ message: "No active cart items found for this trolley" });
  }

  const bill = await finalizeCheckout({
    checkoutPayload: {
      ...payload,
      paymentMethod: payload.paymentMethod || "RAZORPAY"
    },
    context,
    forcePaid: true,
    referenceOverride: payload.razorpayPaymentId
  });

  return res.status(201).json({ bill });
}

export async function checkoutTrolley(req, res) {
  const payload = checkoutSchema.parse(req.body);

  if (payload.paymentMethod && payload.paymentMethod !== "CASH") {
    return res.status(400).json({
      message: "For online modes, complete Razorpay payment first."
    });
  }

  const context = await resolveCheckoutContext(payload);

  if (!context) {
    return res.status(400).json({ message: "No active cart items found for this trolley" });
  }

  if (Number(payload.customerPaid || 0) < Number(context.grandTotal || 0)) {
    return res.status(400).json({
      message: "Insufficient cash received. Enter received amount equal to or greater than total."
    });
  }

  const bill = await finalizeCheckout({ checkoutPayload: payload, context });

  return res.status(201).json({ bill });
}

export async function listBills(req, res) {
  const { trolleyId, mobile, paymentStatus, sessionId } = req.query;
  const filter = {};

  if (trolleyId) filter.trolleyId = trolleyId;
  if (sessionId) filter.sessionId = sessionId;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (mobile) filter["customer.mobile"] = mobile;

  const bills = await Bill.find(filter).sort({ createdAt: -1 }).limit(100).lean();
  return res.json({ bills });
}
