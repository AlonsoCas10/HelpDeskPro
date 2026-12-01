USE FactSafeDB;

SET XACT_ABORT ON;

BEGIN TRANSACTION;

IF COL_LENGTH('dbo.factura_simulada', 'fecha_emision') IS NULL
    ALTER TABLE dbo.factura_simulada
    ADD fecha_emision DATE NULL;

IF COL_LENGTH('dbo.factura_simulada', 'fecha_vencimiento') IS NULL
    ALTER TABLE dbo.factura_simulada
    ADD fecha_vencimiento DATE NULL;

IF COL_LENGTH('dbo.factura_simulada', 'cuenta_bancaria') IS NULL
    ALTER TABLE dbo.factura_simulada
    ADD cuenta_bancaria VARCHAR(255) NULL;

COMMIT TRANSACTION;
