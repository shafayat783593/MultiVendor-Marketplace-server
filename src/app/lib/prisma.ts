import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import config from "../config/index.js";

const connectionString = config.database_url;
const adapter = new PrismaPg(new Pool({ connectionString }));
// password hashes never leave the database unless a query asks for them (login)
const prisma = new PrismaClient({ adapter, omit: { user: { passwordHash: true } } });

export { prisma };
