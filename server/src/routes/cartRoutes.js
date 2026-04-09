import { Router } from "express";
import {
  createCartItem,
  getCartItems,
  getTrolleyIds,
  getTrolleySnapshot,
  removeCartItem,
  updateCartItemQuantity
} from "../controllers/cartController.js";

export const cartRouter = Router();

cartRouter.get("/", getCartItems);
cartRouter.get("/trolleys", getTrolleyIds);
cartRouter.get("/trolley/:trolleyId", getTrolleySnapshot);
cartRouter.post("/", createCartItem);
cartRouter.patch("/:id/quantity", updateCartItemQuantity);
cartRouter.delete("/:id", removeCartItem);
