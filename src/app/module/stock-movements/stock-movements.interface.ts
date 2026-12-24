import { StockMovementType } from "@prisma/client";

export interface IStockMovementPayload {
  productId: string;
  type: StockMovementType;
  quantityDelta: number;
  reason?: string;
  referenceType?: string;
  referenceId?: string;
}

export interface IStockMovementQuery {
  page?: string;
  limit?: string;
  productId?: string;
  type?: string;
}
