import { AppError } from "../../utils/AppError.js";
import { prisma } from "../../lib/prisma.js";
import type { ICartItemPayload } from "./cart.interface.js";

const getCart = async (userId: string) => {
  let cart = await prisma.cart.findUnique({
    where: { userId },
    include: {
      items: {
        include: { product: { include: { inventory: true } } },
      },
    },
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: { userId },
      include: {
        items: {
          include: { product: { include: { inventory: true } } },
        },
      },
    });
  }

  return cart;
};

const addItemToCart = async (userId: string, payload: ICartItemPayload) => {
  let cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { userId } });
  }

  const product = await prisma.product.findUnique({
    where: { id: payload.productId },
    include: { inventory: true },
  });
  if (!product) throw new AppError(404, "Product not found");
  if (product.status !== "ACTIVE") throw new AppError(400, "Product is not available");

  const existingItem = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId: payload.productId } },
  });

  if (existingItem) {
    return prisma.cartItem.update({
      where: { id: existingItem.id },
      data: { quantity: existingItem.quantity + payload.quantity },
      include: { product: true },
    });
  }

  return prisma.cartItem.create({
    data: { cartId: cart.id, productId: payload.productId, quantity: payload.quantity },
    include: { product: true },
  });
};

const updateCartItem = async (userId: string, productId: string, quantity: number) => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) throw new AppError(404, "Cart not found");

  const item = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId } },
  });
  if (!item) throw new AppError(404, "Item not found in cart");

  return prisma.cartItem.update({
    where: { id: item.id },
    data: { quantity },
    include: { product: true },
  });
};

const removeCartItem = async (userId: string, productId: string) => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) throw new AppError(404, "Cart not found");

  const item = await prisma.cartItem.findUnique({
    where: { cartId_productId: { cartId: cart.id, productId } },
  });
  if (!item) throw new AppError(404, "Item not found in cart");

  return prisma.cartItem.delete({ where: { id: item.id } });
};

const clearCart = async (userId: string) => {
  const cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) return;

  return prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
};

export const CartService = {
  getCart,
  addItemToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
