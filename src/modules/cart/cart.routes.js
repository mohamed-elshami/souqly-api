import { Router } from "express";
import { protectedRoute } from "../../utils/middleware/protected.routes.js";
import { validation } from "../../utils/middleware/validator.js";
import * as cartController from "./controller/cart.controller.js";
import {
  addSchema,
  idSchema,
  updateSchema,
} from "./controller/cart.validation.js";

let cartRouter = Router();

cartRouter
  .route("/")
  .get(protectedRoute, cartController.getUserCart)
  .post(protectedRoute, validation(addSchema), cartController.addToCart);

cartRouter
  .route("/:id")
  .delete(protectedRoute, validation(idSchema), cartController.deleteCart)
  .put(
    protectedRoute,
    validation(updateSchema),
    cartController.updateProductQuantity
  )
  .patch(protectedRoute, validation(idSchema), cartController.removeCartItem);

export default cartRouter;
