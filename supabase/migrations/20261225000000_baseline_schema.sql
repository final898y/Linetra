


SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;


CREATE SCHEMA IF NOT EXISTS "public";


ALTER SCHEMA "public" OWNER TO "pg_database_owner";


COMMENT ON SCHEMA "public" IS 'standard public schema';



CREATE TYPE "public"."key_note_category" AS ENUM (
    'procedure',
    'leader_instruction',
    'reminder',
    'website'
);


ALTER TYPE "public"."key_note_category" OWNER TO "postgres";


CREATE TYPE "public"."key_note_status" AS ENUM (
    'active',
    'archived'
);


ALTER TYPE "public"."key_note_status" OWNER TO "postgres";


CREATE TYPE "public"."report_item_type" AS ENUM (
    'submission_method',
    'detail',
    'note',
    'agenda',
    'link',
    'meeting_time',
    'location',
    'participants',
    'materials',
    'meeting_end_time'
);


ALTER TYPE "public"."report_item_type" OWNER TO "postgres";


CREATE TYPE "public"."report_status" AS ENUM (
    'pending',
    'completed',
    'overdue',
    'archived',
    'deleted'
);


ALTER TYPE "public"."report_status" OWNER TO "postgres";


CREATE TYPE "public"."template_type" AS ENUM (
    'general',
    'meeting',
    'weekly_report',
    'briefing',
    'announcement',
    'task',
    'meeting_simple',
    'youth_policy_update'
);


ALTER TYPE "public"."template_type" OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_new_user"() RETURNS "trigger"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO 'public'
    AS $$
begin
  insert into public.users (id, email, name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do update
  set
    email = excluded.email,
    name = excluded.name,
    avatar_url = excluded.avatar_url,
    updated_at = now();

  return new;
end;
$$;


ALTER FUNCTION "public"."handle_new_user"() OWNER TO "postgres";


CREATE OR REPLACE FUNCTION "public"."handle_updated_at"() RETURNS "trigger"
    LANGUAGE "plpgsql"
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


ALTER FUNCTION "public"."handle_updated_at"() OWNER TO "postgres";

SET default_tablespace = '';

SET default_table_access_method = "heap";


CREATE TABLE IF NOT EXISTS "public"."document_template_versions" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "template_id" "uuid" NOT NULL,
    "version_no" integer NOT NULL,
    "content_markdown" "text" NOT NULL,
    "created_by" "uuid" NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "document_template_versions_version_no_check" CHECK (("version_no" > 0))
);


ALTER TABLE "public"."document_template_versions" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."document_templates" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "name" "text" NOT NULL,
    "category" "text",
    "is_active" boolean DEFAULT true NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL
);


ALTER TABLE "public"."document_templates" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."key_note_links" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "note_id" "uuid" NOT NULL,
    "label" "text" NOT NULL,
    "url" "text" NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "key_note_links_url_check" CHECK (("url" ~* '^https://'::"text"))
);


ALTER TABLE "public"."key_note_links" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."key_notes" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "title" "text" NOT NULL,
    "category" "public"."key_note_category" NOT NULL,
    "content" "text" DEFAULT ''::"text" NOT NULL,
    "is_pinned" boolean DEFAULT false NOT NULL,
    "sort_order" integer DEFAULT 0 NOT NULL,
    "status" "public"."key_note_status" DEFAULT 'active'::"public"."key_note_status" NOT NULL,
    "valid_from" "date",
    "valid_until" "date",
    "created_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT "now"() NOT NULL,
    CONSTRAINT "key_notes_check" CHECK ((("valid_until" IS NULL) OR ("valid_from" IS NULL) OR ("valid_until" >= "valid_from")))
);


ALTER TABLE "public"."key_notes" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."report_items" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "report_id" "uuid" NOT NULL,
    "item_type" "public"."report_item_type" NOT NULL,
    "content" "text" NOT NULL,
    "sort_order" smallint DEFAULT 0
);


ALTER TABLE "public"."report_items" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."report_tags" (
    "report_id" "uuid" NOT NULL,
    "tag_id" "uuid" NOT NULL
);


ALTER TABLE "public"."report_tags" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."reports" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "user_id" "uuid" NOT NULL,
    "template_type" "public"."template_type" NOT NULL,
    "department" "text",
    "subject" "text" NOT NULL,
    "formatted_content" "text",
    "actual_due_at" timestamp with time zone,
    "announced_due_at" timestamp with time zone,
    "sent_at" timestamp with time zone,
    "importance_flag" boolean DEFAULT false,
    "status" "public"."report_status" DEFAULT 'pending'::"public"."report_status",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"(),
    "remarks" "text",
    "tags" "text"[] DEFAULT '{}'::"text"[]
);


ALTER TABLE "public"."reports" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."tags" (
    "id" "uuid" DEFAULT "gen_random_uuid"() NOT NULL,
    "name" "text" NOT NULL,
    "user_id" "uuid" NOT NULL
);


ALTER TABLE "public"."tags" OWNER TO "postgres";


CREATE TABLE IF NOT EXISTS "public"."users" (
    "id" "uuid" NOT NULL,
    "email" "text" NOT NULL,
    "name" "text",
    "avatar_url" "text",
    "created_at" timestamp with time zone DEFAULT "now"(),
    "updated_at" timestamp with time zone DEFAULT "now"()
);


ALTER TABLE "public"."users" OWNER TO "postgres";


ALTER TABLE ONLY "public"."document_template_versions"
    ADD CONSTRAINT "document_template_versions_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."document_template_versions"
    ADD CONSTRAINT "document_template_versions_template_id_version_no_key" UNIQUE ("template_id", "version_no");



ALTER TABLE ONLY "public"."document_templates"
    ADD CONSTRAINT "document_templates_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."key_note_links"
    ADD CONSTRAINT "key_note_links_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."key_notes"
    ADD CONSTRAINT "key_notes_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."report_items"
    ADD CONSTRAINT "report_items_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."report_tags"
    ADD CONSTRAINT "report_tags_pkey" PRIMARY KEY ("report_id", "tag_id");



ALTER TABLE ONLY "public"."reports"
    ADD CONSTRAINT "reports_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."tags"
    ADD CONSTRAINT "tags_pkey" PRIMARY KEY ("id");



ALTER TABLE ONLY "public"."tags"
    ADD CONSTRAINT "tags_user_id_name_key" UNIQUE ("user_id", "name");



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_pkey" PRIMARY KEY ("id");



CREATE INDEX "idx_document_templates_owner_active" ON "public"."document_templates" USING "btree" ("user_id", "is_active", "category");



CREATE INDEX "idx_key_note_links_order" ON "public"."key_note_links" USING "btree" ("note_id", "sort_order");



CREATE INDEX "idx_key_notes_owner_status" ON "public"."key_notes" USING "btree" ("user_id", "status", "category", "is_pinned", "sort_order");



CREATE INDEX "idx_reports_status_pending" ON "public"."reports" USING "btree" ("status", "announced_due_at") WHERE ("status" = 'pending'::"public"."report_status");



CREATE INDEX "idx_reports_user_status_due" ON "public"."reports" USING "btree" ("user_id", "status", "announced_due_at");



CREATE INDEX "idx_template_versions_latest" ON "public"."document_template_versions" USING "btree" ("template_id", "version_no" DESC);



CREATE OR REPLACE TRIGGER "tr_document_templates_updated_at" BEFORE UPDATE ON "public"."document_templates" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "tr_key_notes_updated_at" BEFORE UPDATE ON "public"."key_notes" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



CREATE OR REPLACE TRIGGER "tr_reports_updated_at" BEFORE UPDATE ON "public"."reports" FOR EACH ROW EXECUTE FUNCTION "public"."handle_updated_at"();



ALTER TABLE ONLY "public"."document_template_versions"
    ADD CONSTRAINT "document_template_versions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE RESTRICT;



ALTER TABLE ONLY "public"."document_template_versions"
    ADD CONSTRAINT "document_template_versions_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "public"."document_templates"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."document_templates"
    ADD CONSTRAINT "document_templates_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."key_note_links"
    ADD CONSTRAINT "key_note_links_note_id_fkey" FOREIGN KEY ("note_id") REFERENCES "public"."key_notes"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."key_notes"
    ADD CONSTRAINT "key_notes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."report_items"
    ADD CONSTRAINT "report_items_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."report_tags"
    ADD CONSTRAINT "report_tags_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "public"."reports"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."report_tags"
    ADD CONSTRAINT "report_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "public"."tags"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."reports"
    ADD CONSTRAINT "reports_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."tags"
    ADD CONSTRAINT "tags_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE;



ALTER TABLE ONLY "public"."users"
    ADD CONSTRAINT "users_id_fkey" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE CASCADE;



CREATE POLICY "Users can manage their own document templates" ON "public"."document_templates" TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can manage their own key note links" ON "public"."key_note_links" TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."key_notes"
  WHERE (("key_notes"."id" = "key_note_links"."note_id") AND ("key_notes"."user_id" = "auth"."uid"()))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."key_notes"
  WHERE (("key_notes"."id" = "key_note_links"."note_id") AND ("key_notes"."user_id" = "auth"."uid"())))));



CREATE POLICY "Users can manage their own key notes" ON "public"."key_notes" TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can manage their own report items" ON "public"."report_items" TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."reports"
  WHERE (("reports"."id" = "report_items"."report_id") AND ("reports"."user_id" = "auth"."uid"()))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."reports"
  WHERE (("reports"."id" = "report_items"."report_id") AND ("reports"."user_id" = "auth"."uid"())))));



CREATE POLICY "Users can manage their own report tags" ON "public"."report_tags" TO "authenticated" USING (((EXISTS ( SELECT 1
   FROM "public"."reports"
  WHERE (("reports"."id" = "report_tags"."report_id") AND ("reports"."user_id" = "auth"."uid"())))) AND (EXISTS ( SELECT 1
   FROM "public"."tags"
  WHERE (("tags"."id" = "report_tags"."tag_id") AND ("tags"."user_id" = "auth"."uid"())))))) WITH CHECK (((EXISTS ( SELECT 1
   FROM "public"."reports"
  WHERE (("reports"."id" = "report_tags"."report_id") AND ("reports"."user_id" = "auth"."uid"())))) AND (EXISTS ( SELECT 1
   FROM "public"."tags"
  WHERE (("tags"."id" = "report_tags"."tag_id") AND ("tags"."user_id" = "auth"."uid"()))))));



CREATE POLICY "Users can manage their own reports" ON "public"."reports" TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can manage their own tags" ON "public"."tags" TO "authenticated" USING (("auth"."uid"() = "user_id")) WITH CHECK (("auth"."uid"() = "user_id"));



CREATE POLICY "Users can manage their own template versions" ON "public"."document_template_versions" TO "authenticated" USING ((EXISTS ( SELECT 1
   FROM "public"."document_templates"
  WHERE (("document_templates"."id" = "document_template_versions"."template_id") AND ("document_templates"."user_id" = "auth"."uid"()))))) WITH CHECK ((EXISTS ( SELECT 1
   FROM "public"."document_templates"
  WHERE (("document_templates"."id" = "document_template_versions"."template_id") AND ("document_templates"."user_id" = "auth"."uid"())))));



CREATE POLICY "Users can update their own profile" ON "public"."users" FOR UPDATE TO "authenticated" USING (("auth"."uid"() = "id")) WITH CHECK (("auth"."uid"() = "id"));



CREATE POLICY "Users can view their own profile" ON "public"."users" FOR SELECT TO "authenticated" USING (("auth"."uid"() = "id"));



ALTER TABLE "public"."document_template_versions" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."document_templates" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."key_note_links" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."key_notes" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."report_items" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."report_tags" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."reports" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."tags" ENABLE ROW LEVEL SECURITY;


ALTER TABLE "public"."users" ENABLE ROW LEVEL SECURITY;


GRANT USAGE ON SCHEMA "public" TO "postgres";
GRANT USAGE ON SCHEMA "public" TO "anon";
GRANT USAGE ON SCHEMA "public" TO "authenticated";
GRANT USAGE ON SCHEMA "public" TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_new_user"() TO "service_role";



GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "anon";
GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "authenticated";
GRANT ALL ON FUNCTION "public"."handle_updated_at"() TO "service_role";



GRANT ALL ON TABLE "public"."document_template_versions" TO "anon";
GRANT ALL ON TABLE "public"."document_template_versions" TO "authenticated";
GRANT ALL ON TABLE "public"."document_template_versions" TO "service_role";



GRANT ALL ON TABLE "public"."document_templates" TO "anon";
GRANT ALL ON TABLE "public"."document_templates" TO "authenticated";
GRANT ALL ON TABLE "public"."document_templates" TO "service_role";



GRANT ALL ON TABLE "public"."key_note_links" TO "anon";
GRANT ALL ON TABLE "public"."key_note_links" TO "authenticated";
GRANT ALL ON TABLE "public"."key_note_links" TO "service_role";



GRANT ALL ON TABLE "public"."key_notes" TO "anon";
GRANT ALL ON TABLE "public"."key_notes" TO "authenticated";
GRANT ALL ON TABLE "public"."key_notes" TO "service_role";



GRANT ALL ON TABLE "public"."report_items" TO "anon";
GRANT ALL ON TABLE "public"."report_items" TO "authenticated";
GRANT ALL ON TABLE "public"."report_items" TO "service_role";



GRANT ALL ON TABLE "public"."report_tags" TO "anon";
GRANT ALL ON TABLE "public"."report_tags" TO "authenticated";
GRANT ALL ON TABLE "public"."report_tags" TO "service_role";



GRANT ALL ON TABLE "public"."reports" TO "anon";
GRANT ALL ON TABLE "public"."reports" TO "authenticated";
GRANT ALL ON TABLE "public"."reports" TO "service_role";



GRANT ALL ON TABLE "public"."tags" TO "anon";
GRANT ALL ON TABLE "public"."tags" TO "authenticated";
GRANT ALL ON TABLE "public"."tags" TO "service_role";



GRANT ALL ON TABLE "public"."users" TO "anon";
GRANT ALL ON TABLE "public"."users" TO "authenticated";
GRANT ALL ON TABLE "public"."users" TO "service_role";



ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON SEQUENCES TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON FUNCTIONS TO "service_role";






ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "postgres";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "anon";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "authenticated";
ALTER DEFAULT PRIVILEGES FOR ROLE "postgres" IN SCHEMA "public" GRANT ALL ON TABLES TO "service_role";







-- Auth trigger (not included in `--schema public` dump)
DROP TRIGGER IF EXISTS "on_auth_user_synced" ON "auth"."users";

CREATE TRIGGER "on_auth_user_synced"
    AFTER INSERT OR UPDATE OF "email", "raw_user_meta_data"
    ON "auth"."users"
    FOR EACH ROW
    EXECUTE FUNCTION "public"."handle_new_user"();
