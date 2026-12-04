CREATE TABLE "outbox_delivery" (
	"id" uuid PRIMARY KEY NOT NULL,
	"event_id" uuid NOT NULL,
	"handler" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"available_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_error" text,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "outbox_event" (
	"id" uuid PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"occurred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dispatched_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "invitation" ADD COLUMN "undeliverable_at" timestamp;--> statement-breakpoint
ALTER TABLE "outbox_delivery" ADD CONSTRAINT "outbox_delivery_event_id_outbox_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."outbox_event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "outbox_delivery_eventId_handler_idx" ON "outbox_delivery" USING btree ("event_id","handler");--> statement-breakpoint
CREATE INDEX "outbox_delivery_due_idx" ON "outbox_delivery" USING btree ("available_at") WHERE "outbox_delivery"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "outbox_event_undispatched_idx" ON "outbox_event" USING btree ("occurred_at") WHERE "outbox_event"."dispatched_at" is null;