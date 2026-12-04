CREATE TABLE "banks" (
	"user_id" text NOT NULL,
	"id" text NOT NULL,
	"nombre" text NOT NULL,
	"color" text NOT NULL,
	"tasa_ea" numeric(7, 4) NOT NULL,
	"fecha_actualizacion_tasa" date NOT NULL,
	"monto_minimo" bigint DEFAULT 0 NOT NULL,
	"plazos_disponibles" integer[] DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "banks_pkey" PRIMARY KEY("user_id","id"),
	CONSTRAINT "banks_id_len" CHECK (char_length("banks"."id") between 1 and 100),
	CONSTRAINT "banks_nombre_len" CHECK (char_length(btrim("banks"."nombre")) between 1 and 80),
	CONSTRAINT "banks_color_hex" CHECK ("banks"."color" ~ '^#[0-9a-fA-F]{6}$'),
	CONSTRAINT "banks_tasa_rango" CHECK ("banks"."tasa_ea" >= 0 and "banks"."tasa_ea" <= 100),
	CONSTRAINT "banks_monto_minimo" CHECK ("banks"."monto_minimo" >= 0),
	CONSTRAINT "banks_plazos_max" CHECK (cardinality("banks"."plazos_disponibles") <= 50)
);
--> statement-breakpoint
CREATE TABLE "cdts" (
	"user_id" text NOT NULL,
	"id" text NOT NULL,
	"bank_id" text NOT NULL,
	"monto_invertido" bigint NOT NULL,
	"tasa_ea" numeric(7, 4) NOT NULL,
	"plazo_dias" integer NOT NULL,
	"fecha_apertura" date NOT NULL,
	"fecha_vencimiento" date NOT NULL,
	"periodicidad_pago" text NOT NULL,
	"base_dias" smallint DEFAULT 360 NOT NULL,
	"estado" text DEFAULT 'activo' NOT NULL,
	"renovacion_automatica" boolean DEFAULT false NOT NULL,
	"renovado_desde" text,
	"notas" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "cdts_pkey" PRIMARY KEY("user_id","id"),
	CONSTRAINT "cdts_id_len" CHECK (char_length("cdts"."id") between 1 and 100),
	CONSTRAINT "cdts_monto_positivo" CHECK ("cdts"."monto_invertido" > 0),
	CONSTRAINT "cdts_tasa_rango" CHECK ("cdts"."tasa_ea" > 0 and "cdts"."tasa_ea" <= 100),
	CONSTRAINT "cdts_plazo_rango" CHECK ("cdts"."plazo_dias" between 1 and 3650),
	CONSTRAINT "cdts_periodicidad" CHECK ("cdts"."periodicidad_pago" in ('mensual', 'trimestral', 'semestral', 'al_vencimiento')),
	CONSTRAINT "cdts_base_dias" CHECK ("cdts"."base_dias" in (360, 365)),
	CONSTRAINT "cdts_estado" CHECK ("cdts"."estado" in ('activo', 'vencido', 'renovado', 'cancelado')),
	CONSTRAINT "cdts_notas_len" CHECK (char_length("cdts"."notas") <= 500),
	CONSTRAINT "cdts_vencimiento_consistente" CHECK ("cdts"."fecha_vencimiento" = "cdts"."fecha_apertura" + "cdts"."plazo_dias")
);
--> statement-breakpoint
CREATE TABLE "user_settings" (
	"user_id" text PRIMARY KEY NOT NULL,
	"inflacion_anual" numeric(7, 4) DEFAULT 5 NOT NULL,
	"aporte_mensual" bigint DEFAULT 0 NOT NULL,
	"meta_ahorro" bigint DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settings_inflacion" CHECK ("user_settings"."inflacion_anual" > -50 and "user_settings"."inflacion_anual" <= 500),
	CONSTRAINT "settings_aporte" CHECK ("user_settings"."aporte_mensual" >= 0),
	CONSTRAINT "settings_meta" CHECK ("user_settings"."meta_ahorro" >= 0)
);
--> statement-breakpoint
ALTER TABLE "cdts" ADD CONSTRAINT "cdts_bank_fk" FOREIGN KEY ("user_id","bank_id") REFERENCES "public"."banks"("user_id","id") ON DELETE restrict ON UPDATE cascade;--> statement-breakpoint
CREATE INDEX "cdts_user_estado_idx" ON "cdts" USING btree ("user_id","estado");--> statement-breakpoint
CREATE INDEX "cdts_user_apertura_idx" ON "cdts" USING btree ("user_id","fecha_apertura" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "cdts_user_bank_idx" ON "cdts" USING btree ("user_id","bank_id");