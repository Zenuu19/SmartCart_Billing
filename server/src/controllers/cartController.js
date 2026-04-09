import { z } from "zod";
import { CartItem } from "../models/CartItem.js";
import { emitCartChanged } from "../services/realtime.js";

function normalizeCartItem(item) {
  const quantity = Number(item.quantity ?? item.qty ?? 0);
  const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
  const discountPercent = Number(item.discountPercent || 0);
  const subtotal = quantity * unitPrice;
  const discount = (subtotal * discountPercent) / 100;
  const fallbackLineTotal = subtotal - discount;
  const rawLineTotal = item.lineTotal ?? item.line_total;
  const lineTotal = Number(
    Number.isFinite(Number(rawLineTotal)) ? Number(rawLineTotal) : fallbackLineTotal
  );

  return {
    ...item,
    itemName: item.itemName || item.name || "Unnamed Item",
    trolleyId: item.trolleyId || item.trolley_no || "",
    sessionId: item.sessionId || item.session_id || "",
    quantity,
    unitPrice,
    discountPercent,
    status: item.status || "IN_CART",
    lineTotal: Number(lineTotal.toFixed(2))
  };
}

function trolleyFilter(trolleyId) {
  return {
    $or: [{ trolleyId }, { trolley_no: trolleyId }]
  };
}

const activeStatusFilter = {
  $or: [
    { status: "IN_CART" },
    { status: { $exists: false } },
    { status: null },
    { status: "" }
  ]
};

const createItemSchema = z.object({
  barcode: z.string().optional(),
  itemName: z.string().min(1),
  category: z.string().optional(),
  trolleyId: z.string().min(1),
  sessionId: z.string().optional(),
  quantity: z.number().min(1),
  unitPrice: z.number().min(0),
  discountPercent: z.number().min(0).max(100).optional()
});

export async function getCartItems(req, res) {
  const { trolleyId, status } = req.query;
  const andFilters = [];

  if (trolleyId) andFilters.push(trolleyFilter(trolleyId));

  if (status === "IN_CART") {
    andFilters.push(activeStatusFilter);
  } else if (status) {
    andFilters.push({ status });
  }

  const filter = andFilters.length ? { $and: andFilters } : {};

  const items = await CartItem.find(filter).sort({ updatedAt: -1 }).lean();
  res.json({ items: items.map(normalizeCartItem) });
}

export async function getTrolleyIds(_req, res) {
  const [newIds, legacyIds] = await Promise.all([
    CartItem.distinct("trolleyId", { trolleyId: { $exists: true, $ne: "" } }),
    CartItem.distinct("trolley_no", { trolley_no: { $exists: true, $ne: "" } })
  ]);

  const trolleyIds = [...new Set([...newIds, ...legacyIds].filter(Boolean))];

  trolleyIds.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  res.json({
    trolleyIds,
    defaultTrolleyId: trolleyIds[0] || "TROLLEY-01"
  });
}

export async function getTrolleySnapshot(req, res) {
  const { trolleyId } = req.params;

  const items = await CartItem.find({
    $and: [trolleyFilter(trolleyId), activeStatusFilter]
  })
    .sort({ updatedAt: -1 })
    .lean();

  const normalizedItems = items.map(normalizeCartItem);

  const sortedForSession = [...normalizedItems].sort((a, b) => {
    const aTime = Number(a.scanned_at || a.updatedAt || a.createdAt || 0);
    const bTime = Number(b.scanned_at || b.updatedAt || b.createdAt || 0);
    return bTime - aTime;
  });

  const activeSessionId = sortedForSession.find((item) => item.sessionId)?.sessionId || "";

  const scopedItems = activeSessionId
    ? normalizedItems.filter((item) => item.sessionId === activeSessionId)
    : normalizedItems;

  const subtotal = scopedItems.reduce((sum, item) => {
    return sum + item.lineTotal;
  }, 0);

  res.json({
    trolleyId,
    sessionId: activeSessionId,
    items: scopedItems,
    subtotal: Number(subtotal.toFixed(2))
  });
}

export async function createCartItem(req, res) {
  const payload = createItemSchema.parse(req.body);

  const quantity = Number(payload.quantity);
  const unitPrice = Number(payload.unitPrice);
  const lineTotal = Number((quantity * unitPrice).toFixed(2));

  let sessionId = payload.sessionId || "";

  if (!sessionId) {
    const latestSessionItem = await CartItem.findOne({
      $and: [trolleyFilter(payload.trolleyId), activeStatusFilter],
      $or: [
        { sessionId: { $exists: true, $ne: "" } },
        { session_id: { $exists: true, $ne: "" } }
      ]
    })
      .sort({ scanned_at: -1, updatedAt: -1, createdAt: -1 })
      .lean();

    sessionId =
      latestSessionItem?.sessionId ||
      latestSessionItem?.session_id ||
      `${payload.trolleyId}-${Date.now()}`;
  }

  const created = await CartItem.create({
    ...payload,
    name: payload.itemName,
    trolley_no: payload.trolleyId,
    sessionId,
    session_id: sessionId,
    qty: quantity,
    price: String(unitPrice),
    line_total: lineTotal.toFixed(2)
  });

  emitCartChanged({
    operationType: "insert",
    documentId: String(created._id),
    trolleyId: created.trolleyId,
    item: created.toObject()
  });

  res.status(201).json({ item: created });
}

export async function updateCartItemQuantity(req, res) {
  const { id } = req.params;
  const { quantity } = req.body;
  const nextQty = Number(quantity);

  if (!Number.isFinite(nextQty) || nextQty <= 0) {
    return res.status(400).json({ message: "Quantity must be greater than 0" });
  }

  const existing = await CartItem.findById(id).lean();

  if (!existing) {
    return res.status(404).json({ message: "Item not found" });
  }

  const unitPrice = Number(existing.unitPrice ?? existing.price ?? 0);
  const nextLineTotal = Number((nextQty * unitPrice).toFixed(2));

  const updated = await CartItem.findByIdAndUpdate(
    id,
    {
      $set: {
        quantity: nextQty,
        qty: nextQty,
        line_total: nextLineTotal.toFixed(2)
      }
    },
    { new: true, runValidators: true }
  );

  if (!updated) {
    return res.status(404).json({ message: "Item not found" });
  }

  emitCartChanged({
    operationType: "update",
    documentId: String(updated._id),
    trolleyId: updated.trolleyId,
    item: updated.toObject()
  });

  return res.json({ item: updated });
}

export async function removeCartItem(req, res) {
  const { id } = req.params;
  const deleted = await CartItem.findByIdAndDelete(id);

  if (!deleted) {
    return res.status(404).json({ message: "Item not found" });
  }

  emitCartChanged({
    operationType: "delete",
    documentId: String(deleted._id),
    trolleyId: deleted.trolleyId,
    item: deleted.toObject()
  });

  return res.json({ message: "Deleted", item: deleted });
}
