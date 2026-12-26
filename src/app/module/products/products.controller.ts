import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync.js";
import { ProductService } from "./products.service.js";
import { sendResponse } from "../../utils/sendResponse.js";
import httpStatus from "http-status";
import type {
  IProductPayload,
  IProductQuery,
  IProductUpdatePayload,
} from "./products.interface.js";

const listProducts = catchAsync(async (req: Request, res: Response) => {
  const user = req.user;
  const result = await ProductService.listProducts(
    req.query as unknown as IProductQuery,
    user?.sellerId,
    user?.role,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Products retrieved",
    data: result,
  });
});

const getProductById = catchAsync(async (req: Request, res: Response) => {
  const result = await ProductService.getProductById(req.params.id as string);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Product retrieved",
    data: result,
  });
});

const createProduct = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await ProductService.createProduct(user.sellerId!, req.body as IProductPayload);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Product created",
    data: result,
  });
});

const updateProduct = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const result = await ProductService.updateProduct(
    req.params.id as string,
    user.sellerId!,
    user.role,
    req.body as IProductUpdatePayload,
  );
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Product updated",
    data: result,
  });
});

const deleteProduct = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  await ProductService.deleteProduct(req.params.id as string, user.sellerId!, user.role);
  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Product deleted",
    data: null,
  });
});

export const ProductController = {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
