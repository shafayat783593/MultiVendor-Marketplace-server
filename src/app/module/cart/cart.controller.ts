import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { CartService } from "./cart.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type { ICartItemPayload } from "./cart.interface.js";

const getCart = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await CartService.getCart(user.userId);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Cart retrieved",
    data: result,
  });
});

const addItemToCart = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await CartService.addItemToCart(user.userId, req.body as ICartItemPayload);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Item added to cart",
    data: result,
  });
});

const updateCartItem = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const { quantity } = req.body as { quantity: number };
  const productId = req.params.productId as string;
  const result = await CartService.updateCartItem(user.userId, productId, quantity);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Cart item updated",
    data: result,
  });
});

const removeCartItem = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const productId = req.params.productId as string;
  await CartService.removeCartItem(user.userId, productId);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Item removed from cart",
    data: null,
  });
});

const clearCart = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  await CartService.clearCart(user.userId);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Cart cleared",
    data: null,
  });
});

export const CartController = {
  getCart,
  addItemToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
