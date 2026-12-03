CREATE TABLE "catalog_item_extras" (
	"item_id" uuid NOT NULL,
	"extra_id" uuid NOT NULL,
	CONSTRAINT "catalog_item_extras_item_id_extra_id_pk" PRIMARY KEY("item_id","extra_id")
);
--> statement-breakpoint
ALTER TABLE "catalog_item_extras" ADD CONSTRAINT "catalog_item_extras_item_id_catalog_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."catalog"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "catalog_item_extras" ADD CONSTRAINT "catalog_item_extras_extra_id_catalog_id_fk" FOREIGN KEY ("extra_id") REFERENCES "public"."catalog"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "catalog_item_extras_by_extra" ON "catalog_item_extras" USING btree ("extra_id");
--> statement-breakpoint
INSERT INTO "catalog_item_extras" ("item_id", "extra_id")
SELECT item.id, extra.id
FROM "catalog" AS item
CROSS JOIN "catalog" AS extra
WHERE item.kind = 'item' AND extra.kind = 'extra' AND extra.active;
