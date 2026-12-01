-- Alta del cliente: de aquí salen los clientes nuevos del dashboard.
ALTER TABLE "customer" ADD COLUMN "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
