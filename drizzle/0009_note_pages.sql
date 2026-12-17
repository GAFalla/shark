DROP INDEX "note_organizationId_idx";--> statement-breakpoint
CREATE INDEX "note_organizationId_id_idx" ON "note" USING btree ("organization_id","id");