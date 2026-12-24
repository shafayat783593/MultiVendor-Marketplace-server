import { SupplierStatus } from "@prisma/client";

export interface ISupplierPayload {
  businessName: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
}

export interface ISupplierStatusUpdatePayload {
  status: SupplierStatus;
}

export interface ISupplierQuery {
  page?: string;
  limit?: string;
  status?: string;
  search?: string;
}
