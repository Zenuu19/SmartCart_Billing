import { z } from "zod";
import { StoreProfile } from "../models/StoreProfile.js";

const storeProfileSchema = z.object({
  storeName: z.string().min(1),
  branchName: z.string().optional(),
  addressLine1: z.string().optional(),
  addressLine2: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  postalCode: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  gstin: z.string().optional(),
  invoicePrefix: z.string().min(2).max(8).optional(),
  taxPercent: z.number().min(0).max(30).optional(),
  currencyCode: z.string().min(3).max(3).optional(),
  footerMessage: z.string().optional(),
  returnPolicy: z.string().optional()
});

export async function getStoreProfile(_req, res) {
  let profile = await StoreProfile.findOne({ key: "primary" }).lean();

  if (!profile) {
    profile = (await StoreProfile.create({ key: "primary" })).toObject();
  }

  return res.json({ profile });
}

export async function upsertStoreProfile(req, res) {
  const payload = storeProfileSchema.parse(req.body);

  const profile = await StoreProfile.findOneAndUpdate(
    { key: "primary" },
    { $set: payload },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  return res.json({ message: "Store profile updated", profile });
}
