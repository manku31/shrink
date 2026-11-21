ALTER TABLE "link_clicks"
ADD COLUMN "event_id" UUID;

CREATE UNIQUE INDEX "link_clicks_event_id_key" ON "link_clicks"("event_id");
