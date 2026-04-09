import { Router } from "express";
import { searchProducts } from "../controllers/productController.js";

export const productRouter = Router();

productRouter.get("/", searchProducts);
