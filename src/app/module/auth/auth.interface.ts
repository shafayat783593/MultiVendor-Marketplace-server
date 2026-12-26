import { Role } from "@prisma/client";

export interface IRegisterPayload {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
}

export interface ILoginPayload {
  email: string;
  password: string;
}

export interface IRequestUser {
  userId: string;
  name: string;
  email: string;
  role: Role;
}
