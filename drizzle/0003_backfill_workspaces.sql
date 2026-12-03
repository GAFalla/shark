-- Every user who belongs to no workspace gets one of their own, as the app does for a new user
-- on their first request (src/lib/server/access.ts), and their existing notes move into it.
-- Nothing is deleted. The names are in English here; the app names new ones in the visitor's
-- language. Ids are UUID v4 (gen_random_uuid) rather than v7, because uuidv7() needs Postgres 18.
CREATE TEMP TABLE "backfill_workspace" AS
SELECT "user"."id" AS "user_id", "user"."name" AS "user_name", gen_random_uuid()::text AS "workspace_id"
FROM "user"
WHERE NOT EXISTS (SELECT 1 FROM "member" WHERE "member"."user_id" = "user"."id");
--> statement-breakpoint
INSERT INTO "organization" ("id", "name", "slug", "created_at")
SELECT "workspace_id", "user_name" || '''s workspace', "workspace_id", now() FROM "backfill_workspace";
--> statement-breakpoint
INSERT INTO "member" ("id", "organization_id", "user_id", "role", "created_at")
SELECT gen_random_uuid()::text, "workspace_id", "user_id", 'owner', now() FROM "backfill_workspace";
--> statement-breakpoint
UPDATE "note"
SET "organization_id" = (
	SELECT "member"."organization_id" FROM "member"
	WHERE "member"."user_id" = "note"."owner_id"
	ORDER BY "member"."created_at"
	LIMIT 1
)
WHERE "organization_id" IS NULL;
--> statement-breakpoint
DROP TABLE "backfill_workspace";
