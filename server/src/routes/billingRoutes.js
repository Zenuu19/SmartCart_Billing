import { Router } from "express";
import {
	checkoutTrolley,
	createRazorpayOrder,
	listBills,
	previewCheckout,
	verifyRazorpayPaymentAndCheckout
} from "../controllers/billingController.js";

export const billingRouter = Router();

billingRouter.get("/", listBills);
billingRouter.post("/preview", previewCheckout);
billingRouter.post("/razorpay/order", createRazorpayOrder);
billingRouter.post("/razorpay/verify", verifyRazorpayPaymentAndCheckout);
billingRouter.post("/checkout", checkoutTrolley);
