import { Router } from "express";
import {
  allowTo,
  protectedRoute,
} from "../../utils/middleware/protected.routes.js";
import {
  createCashOrder,
  createCheckOutOrder,
  getAllOrders,
  getUserOrders,
} from "./controller/order.controller.js";

let orderRouter = Router();

// Admin only: this lists every customer's address, phone and purchases.
orderRouter.get("/", protectedRoute, allowTo("admin"), getAllOrders);
orderRouter.get("/user", protectedRoute, getUserOrders);
orderRouter.post("/:id", protectedRoute, createCashOrder);
orderRouter.post("/checkout-session/:id", protectedRoute, createCheckOutOrder);

export default orderRouter;
