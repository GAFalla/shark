-- The role the app's queries run as (src/lib/server/db/workspace-rows.ts). It cannot log in and
-- owns nothing, so row-level security applies to it, unlike the owner that runs migrations.
-- Roles belong to the whole Postgres server, so another database on it may have made it already.
DO $$
BEGIN
	IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'shark_app') THEN
		CREATE ROLE shark_app NOLOGIN;
	END IF;
END
$$;
--> statement-breakpoint
-- The user in DATABASE_URL may act as it: the app's connection switches to it when it opens.
GRANT shark_app TO CURRENT_USER;
--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO shark_app;
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO shark_app;
--> statement-breakpoint
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO shark_app;
--> statement-breakpoint
-- Tables and sequences later migrations make are granted the same way.
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO shark_app;
--> statement-breakpoint
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO shark_app;
