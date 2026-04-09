import { Router } from "express";
import { getStoreProfile, upsertStoreProfile } from "../controllers/storeController.js";

export const storeRouter = Router();

storeRouter.get("/profile", getStoreProfile);
storeRouter.put("/profile", upsertStoreProfile);
