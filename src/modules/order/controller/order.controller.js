import { customAlphabet } from "nanoid";
import orderModel from "../../../../DB/models/order.model.js";
import handelAsyncError from "../../../utils/middleware/handelAsyncError.js";
import AppError from "../../../utils/services/appError.js";
import cartModel from "./../../../../DB/models/cart.model.js";
import productModel from "./../../../../DB/models/product.model.js";
import Stripe from "stripe";
import userModel from "../../../../DB/models/user.model.js";
// Secrets come from environment variables. Never write them here.
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const nanoid = customAlphabet("123456789", 10);

// Stripe counts money in whole piasters (1 EGP = 100).
let toPiasters = (amount) => Math.round(amount * 100);

// Returns why a cart cannot become an order, or nothing when it can.
let findCartProblem = async (cart) => {
  if (!cart.cartItems.length) return "cart is empty";
  for (let item of cart.cartItems) {
    // Never trust a stored quantity: it came from the client.
    if (!Number.isInteger(item.quantity) || item.quantity < 1)
      return "cart has an invalid quantity";
    let product = await productModel.findById(item.product).select("quantity");
    if (!product) return "a product in your cart no longer exists";
    if (item.quantity > product.quantity)
      return "not enough stock for a product in your cart";
  }
};

// create cash order
let createCashOrder = handelAsyncError(async (req, res, next) => {
  // Match the owner too, so nobody can order from another user's cart.
  let cart = await cartModel.findOne({ _id: req.params.id, user: req.user._id });
  if (!cart) return next(new AppError("cart not found", 404));
  let problem = await findCartProblem(cart);
  if (problem) return next(new AppError(problem, 400));
  // create order
  let order = new orderModel({
    user: req.user._id,
    cartItems: cart.cartItems,
    shippingAddress: req.body.shippingAddress,
    totalPrice: cart.tPAD,
    orderId: nanoid(8),
  });
  await order.save();
  //  update product
  if (order) {
    let option = cart.cartItems.map((item) => ({
      updateOne: {
        filter: { _id: item.product },
        update: { $inc: { sold: item.quantity, quantity: -item.quantity } },
      },
    }));
    await productModel.bulkWrite(option);
  }
  //   delete cart
  await cartModel.findByIdAndDelete(cart._id);
  res.json({ message: "success", order });
});

// get user order
let getUserOrders = handelAsyncError(async (req, res, next) => {
  let allOrders = await orderModel
    .find({ user: req.user._id })
    .populate("cartItems.product");
  res.json({ message: "success", allOrders });
});

// get all orders
let getAllOrders = handelAsyncError(async (req, res, next) => {
  let allOrders = await orderModel.find().populate("cartItems.product");
  res.json({ message: "success", allOrders });
});

// create CheckOut Order
let createCheckOutOrder = handelAsyncError(async (req, res, next) => {
  // Match the owner too, so nobody can pay for another user's cart.
  let cart = await cartModel.findOne({ _id: req.params.id, user: req.user._id });
  if (!cart) return next(new AppError("cart not found", 404));
  // Check before payment, so nobody pays for what cannot be ordered.
  let problem = await findCartProblem(cart);
  if (problem) return next(new AppError(problem, 400));
  //   create checkOut
  let success_url = `${req.protocol}://${req.get("host")}/allOrder`;
  let cancel_url = `${req.protocol}://${req.get("host")}/cart`;
  // Stripe metadata only holds text, so send each address part on its own.
  let { city = "", street = "", phone = "" } = req.body.shippingAddress || {};
  let session = await stripe.checkout.sessions.create({
    line_items: [
      {
        price_data: {
          currency: "egp",
          unit_amount: toPiasters(cart.tPAD),
          product_data: {
            name: req.user.name,
          },
        },
        quantity: 1,
      },
    ],
    mode: "payment",
    success_url,
    cancel_url,
    customer_email: req.user.email,
    client_reference_id: req.params.id,
    metadata: { city, street, phone },
  });
  res.json({ message: "success", session });
});

//online Order confirm
let onlineOrder = handelAsyncError(async (req, res, next) => {
  const sig = req.headers["stripe-signature"].toString();
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    return next(new AppError(err.message, 400));
  }
  // Handle the event
  if (event.type == "checkout.session.completed") {
    const checkoutSessionCompleted = event.data.object;
    // Stripe can send the same event again. Answer it without a second order.
    let stripeSessionId = checkoutSessionCompleted.id;
    if (await orderModel.exists({ stripeSessionId }))
      return res.json({ message: "success" });
    // get cart with id
    let cart = await cartModel.findById(
      checkoutSessionCompleted.client_reference_id
    );
    if (!cart) return next(new AppError("cart not found", 404));
    // The order must match what was actually paid.
    if (checkoutSessionCompleted.amount_total !== toPiasters(cart.tPAD)) {
      console.error(
        `Stripe session ${stripeSessionId}: paid amount differs from the cart. Refund or review it.`
      );
      return next(new AppError("paid amount does not match the cart", 409));
    }
    let user = await userModel.findOne({
      email: checkoutSessionCompleted.customer_email,
    });
    // create order
    let { city, street, phone } = checkoutSessionCompleted.metadata;
    let order = new orderModel({
      user: user._id,
      cartItems: cart.cartItems,
      shippingAddress: { city, street, phone },
      totalPrice: cart.tPAD,
      paymentMethod: "card",
      isPaid: true,
      orderId: nanoid(8),
      stripeSessionId,
    });
    await order.save();
    //  update product
    if (order) {
      let option = cart.cartItems.map((item) => ({
        updateOne: {
          filter: { _id: item.product },
          update: { $inc: { sold: item.quantity, quantity: -item.quantity } },
        },
      }));
      await productModel.bulkWrite(option);
    }
    //   delete cart
    await cartModel.findByIdAndDelete(cart._id);
    return res.json({ message: "success", order });
  } else {
    return next(new AppError("error payment", 400));
  }
});

export {
  createCashOrder,
  getUserOrders,
  getAllOrders,
  createCheckOutOrder,
  onlineOrder,
};
