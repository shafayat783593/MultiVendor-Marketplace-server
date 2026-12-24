-- Add CHECK constraints on Inventory
ALTER TABLE "Inventory" ADD CONSTRAINT "inventory_physical_quantity_non_negative" CHECK ("physicalQuantity" >= 0);
ALTER TABLE "Inventory" ADD CONSTRAINT "inventory_reserved_quantity_non_negative" CHECK ("reservedQuantity" >= 0);
ALTER TABLE "Inventory" ADD CONSTRAINT "inventory_physical_gte_reserved" CHECK ("physicalQuantity" >= "reservedQuantity");
