import { SellerStatus } from "@prisma/client";

export interface ISellerProfilePayload {
  businessName: string;
  tradeLicenseNo?: string;
  phone: string;
  email: string;
  address: string;
}

export interface ISellerStatusUpdatePayload {
  status: SellerStatus;
  rejectionReason?: string;
}

export interface ISellerQuery {
  page?: string;
  limit?: string;
  status?: string;
  search?: string;
}
