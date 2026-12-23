import handelAsyncError from "../../../utils/middleware/handelAsyncError.js";
import productModel from "../../../../DB/models/product.model.js";
import cartModel from "../../../../DB/models/cart.model.js";
import AppError from "../../../utils/services/appError.js";

/*===================
 *  Handler Method  
 ====================*/

function calcPrice(cart) {
  let total = 0;
  cart.cartItems.forEach((item) => {
    total += item.price * item.quantity;
  });
  cart.totalPrice = total;
}

function calcDiscount(cart) {
  if (cart.discount > 0) {
    let discount = (cart.totalPrice * cart.discount) / 100;
    if (discount > 500) discount = 500;
    cart.tPAD = cart.totalPrice - discount;
  } else {
    cart.tPAD = cart.totalPrice;
  }
}

//  add to cart
let addToCart = handelAsyncError(async (req, res, next) => {
  // Take only the product and quantity from the client. The price is ours.
  let { product } = req.body;
  let quantity = Number(req.body.quantity ?? 1);
  let found = await productModel
    .findById(product)
    .select("paymentPrice quantity");
  if (!found) return next(new AppError("product not found", 404));
  let cart =
    (await cartModel.findOne({ user: req.user._id })) ??
    new cartModel({ user: req.user._id, cartItems: [] });
  let item = cart.cartItems.find((ele) => ele.product?.equals(product));
  // Count what is already in the cart, not only what is being added.
  if ((item?.quantity ?? 0) + quantity > found.quantity)
    return next(new AppError("not enough stock", 400));
  if (item) item.quantity += quantity;
  else cart.cartItems.push({ product, quantity, price: found.paymentPrice });
  calcPrice(cart);
  calcDiscount(cart);
  await cart.save();
  res.json({ message: "success", cart });
});

// delete cart
let deleteCart = handelAsyncError(async (req, res, next) => {
  let { id } = req.params;
  let exist = await cartModel.findOne({ user: req.user._id, _id: id });
  if (!exist) return next(new AppError("cart already deleted", 404));
  await cartModel.findByIdAndDelete(id);
  res.json({ message: "success" });
});

// remove cart item
let removeCartItem = handelAsyncError(async (req, res, next) => {
  let { id } = req.params;
  let cart = await cartModel.findOne({ user: req.user._id });
  if (!cart) return next(new AppError("Cart is Empty Go Shopping", 404));
  // Say so when the item is not there, instead of a false success.
  if (!cart.cartItems.id(id))
    return next(new AppError("cart Product not exist", 404));
  cart.cartItems.pull(id);
  calcPrice(cart);
  calcDiscount(cart);
  await cart.save();
  res.json({ message: "success", cart });
});

// update cart quantity
let updateProductQuantity = handelAsyncError(async (req, res, next) => {
  let { id } = req.params;
  let cart = await cartModel.findOne({ user: req.user._id });
  if (!cart) return next(new AppError("cart not exist", 404));
  let item = cart.cartItems.find((item) => item._id == id);
  if (!item) return next(new AppError("cart Product not exist", 404));
  let quantity = Number(req.body.quantity);
  let found = await productModel.findById(item.product).select("quantity");
  if (!found) return next(new AppError("product not found", 404));
  if (quantity > found.quantity)
    return next(new AppError("not enough stock", 400));
  item.quantity = quantity;
  calcPrice(cart);
  calcDiscount(cart);
  await cart.save();
  res.json({ message: "success", cart });
});

//  get user cart
let getUserCart = handelAsyncError(async (req, res, next) => {
  let cart = await cartModel.findOne({ user: req.user._id });
  res.json({ message: "success", cart });
});

export {
  addToCart,
  deleteCart,
  getUserCart,
  removeCartItem,
  updateProductQuantity,
};
