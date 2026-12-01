CREATE TABLE "career" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"player_idol_id" text NOT NULL,
	"custom" boolean DEFAULT false NOT NULL,
	"decks" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"live" jsonb,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gwent_rounds" (
	"match_id" text PRIMARY KEY NOT NULL,
	"season_id" text NOT NULL,
	"rounds" jsonb NOT NULL
);
--> statement-breakpoint
ALTER TABLE "career" ADD CONSTRAINT "career_player_idol_id_idols_id_fk" FOREIGN KEY ("player_idol_id") REFERENCES "public"."idols"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gwent_rounds" ADD CONSTRAINT "gwent_rounds_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;