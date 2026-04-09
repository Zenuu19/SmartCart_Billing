import { Router } from "express";
import { searchCustomers } from "../controllers/customerController.js";

export const customerRouter = Router();

customerRouter.get("/", searchCustomers);
