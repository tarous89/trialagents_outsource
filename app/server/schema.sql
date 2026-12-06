-- TrialAgents Outsource. Applied at start-up under an advisory lock; every statement is idempotent.
CREATE SCHEMA IF NOT EXISTS outsource;

-- One workspace per owner. plan is what Stripe last confirmed; access also needs paid_until in the
-- future and not suspended (see paidPlan in store.mjs). org_name is the sender name in emails.
CREATE TABLE IF NOT EXISTS outsource.workspace (
 id uuid PRIMARY KEY, owner_id text UNIQUE NOT NULL, title text NOT NULL, org_name text NOT NULL DEFAULT '',
 settings jsonb NOT NULL DEFAULT '{}',
 plan text CHECK(plan IN ('premium','business')), stripe_mode text, customer text, subscription text, checkout text,
 paid_until timestamptz, suspended boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(stripe_mode,customer), UNIQUE(stripe_mode,subscription)
);
CREATE TABLE IF NOT EXISTS outsource.member (
 workspace_id uuid REFERENCES outsource.workspace ON DELETE CASCADE,
 user_id text NOT NULL, email text NOT NULL, display_name text NOT NULL,
 role text NOT NULL CHECK(role IN ('owner','editor','reader')), preferences jsonb NOT NULL DEFAULT '{}',
 PRIMARY KEY(workspace_id,user_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS outsource_single_owner ON outsource.member(workspace_id) WHERE role='owner';
CREATE INDEX IF NOT EXISTS outsource_user_memberships ON outsource.member(user_id,workspace_id);

-- A project is one vendor selection. body holds description and scope (with internal notes).
CREATE TABLE IF NOT EXISTS outsource.project (
 workspace_id uuid REFERENCES outsource.workspace ON DELETE CASCADE, id uuid NOT NULL,
 name text NOT NULL, status text NOT NULL, owner_id text, owner_name text NOT NULL DEFAULT '', template text NOT NULL DEFAULT '',
 body jsonb NOT NULL, revision integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(workspace_id,id)
);
-- The example project seeded into each new workspace (app/server/example.mjs). It never emails anyone.
ALTER TABLE outsource.project ADD COLUMN IF NOT EXISTS example boolean NOT NULL DEFAULT false;
-- An archived project is read-only and listed apart; archiving closed its open requests (app/server/store.mjs).
ALTER TABLE outsource.project ADD COLUMN IF NOT EXISTS archived_at timestamptz;
ALTER TABLE outsource.project ADD COLUMN IF NOT EXISTS archived_by text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS outsource.vendor (
 workspace_id uuid NOT NULL, project_id uuid NOT NULL, id uuid NOT NULL,
 body jsonb NOT NULL, segment text NOT NULL DEFAULT 'Longlist',
 comments jsonb NOT NULL DEFAULT '[]', log jsonb NOT NULL DEFAULT '[]', qualified jsonb, notice jsonb,
 PRIMARY KEY(workspace_id,project_id,id),
 FOREIGN KEY(workspace_id,project_id) REFERENCES outsource.project ON DELETE CASCADE
);
-- A request is a draft until it is first sent; after that its body does not change.
CREATE TABLE IF NOT EXISTS outsource.request (
 workspace_id uuid NOT NULL, project_id uuid NOT NULL, id uuid NOT NULL,
 body jsonb NOT NULL, revision integer NOT NULL DEFAULT 0, created_at timestamptz NOT NULL DEFAULT now(), sent_at timestamptz,
 PRIMARY KEY(workspace_id,project_id,id),
 FOREIGN KEY(workspace_id,project_id) REFERENCES outsource.project ON DELETE CASCADE
);
-- One row per vendor in a project: each vendor receives at most one request per project.
-- token locates the request in emailed links; opening it also needs a TrialAgents sign-in with
-- one of the contacts' emails. It changes on resend, so earlier links stop working.
CREATE TABLE IF NOT EXISTS outsource.recipient (
 workspace_id uuid NOT NULL, project_id uuid NOT NULL, vendor_id uuid NOT NULL, request_id uuid NOT NULL,
 contacts jsonb NOT NULL, token text NOT NULL UNIQUE, sent_by text NOT NULL, sent_by_name text NOT NULL,
 sent_at timestamptz NOT NULL, due_at timestamptz NOT NULL, opened_at timestamptz, reminded_at timestamptz, resent_at timestamptz,
 declined_at timestamptz, decline_reason text, deactivated_at timestamptz,
 PRIMARY KEY(workspace_id,project_id,vendor_id),
 FOREIGN KEY(workspace_id,project_id,vendor_id) REFERENCES outsource.vendor ON DELETE CASCADE,
 FOREIGN KEY(workspace_id,project_id,request_id) REFERENCES outsource.request
);
CREATE TABLE IF NOT EXISTS outsource.response (
 workspace_id uuid NOT NULL, project_id uuid NOT NULL, vendor_id uuid NOT NULL, request_id uuid NOT NULL,
 answers jsonb NOT NULL DEFAULT '{}', comments jsonb NOT NULL DEFAULT '{}', files jsonb NOT NULL DEFAULT '{}',
 started_at timestamptz NOT NULL DEFAULT now(), updated_by text, submitted_at timestamptz, submitted_by text, submitted_by_name text,
 PRIMARY KEY(workspace_id,project_id,vendor_id),
 FOREIGN KEY(workspace_id,project_id,vendor_id) REFERENCES outsource.recipient ON DELETE CASCADE
);
-- Vendor questions (asked before submitting) and follow-ups (sent by the sponsor after).
CREATE TABLE IF NOT EXISTS outsource.message (
 id uuid PRIMARY KEY, workspace_id uuid NOT NULL, project_id uuid NOT NULL, vendor_id uuid NOT NULL,
 kind text NOT NULL CHECK(kind IN ('question','followup')), body text NOT NULL, files jsonb NOT NULL DEFAULT '[]',
 by_user text NOT NULL, by_name text NOT NULL, by_email text NOT NULL, at timestamptz NOT NULL DEFAULT now(),
 answer text, answer_files jsonb NOT NULL DEFAULT '[]', answer_user text, answer_name text, answer_at timestamptz,
 FOREIGN KEY(workspace_id,project_id,vendor_id) REFERENCES outsource.recipient ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS outsource_message_vendor ON outsource.message(workspace_id,project_id,vendor_id,at);
-- Ratings per scope criterion; criterion 'overall' is the verdict.
CREATE TABLE IF NOT EXISTS outsource.rating (
 workspace_id uuid NOT NULL, project_id uuid NOT NULL, vendor_id uuid NOT NULL, criterion text NOT NULL,
 rating text NOT NULL, comment text NOT NULL DEFAULT '', by_user text NOT NULL, by_name text NOT NULL, at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(workspace_id,project_id,vendor_id,criterion),
 FOREIGN KEY(workspace_id,project_id,vendor_id) REFERENCES outsource.response ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS outsource.award (
 workspace_id uuid NOT NULL, project_id uuid NOT NULL, vendor_id uuid NOT NULL,
 rationale text NOT NULL DEFAULT '', approver text NOT NULL DEFAULT '', by_user text NOT NULL, by_name text NOT NULL,
 decided_at timestamptz NOT NULL DEFAULT now(), onboarding jsonb NOT NULL DEFAULT '[]',
 PRIMARY KEY(workspace_id,project_id),
 FOREIGN KEY(workspace_id,project_id,vendor_id) REFERENCES outsource.vendor ON DELETE CASCADE
);
-- Files from either side, referenced by ID from requests, answers, messages and notes.
CREATE TABLE IF NOT EXISTS outsource.file (
 workspace_id uuid NOT NULL, id uuid NOT NULL, project_id uuid NOT NULL, vendor_id uuid,
 side text NOT NULL CHECK(side IN ('sponsor','vendor')), name text NOT NULL, size integer NOT NULL, content text NOT NULL,
 uploaded_by text NOT NULL, uploaded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(workspace_id,id),
 FOREIGN KEY(workspace_id,project_id) REFERENCES outsource.project ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS outsource.invitation (
 id uuid PRIMARY KEY, workspace_id uuid NOT NULL REFERENCES outsource.workspace ON DELETE CASCADE, email text NOT NULL,
 role text NOT NULL CHECK(role IN ('editor','reader')), digest text NOT NULL UNIQUE, expires timestamptz NOT NULL,
 UNIQUE(workspace_id,email)
);
CREATE TABLE IF NOT EXISTS outsource.accepted_invitation (
 digest text PRIMARY KEY, workspace_id uuid REFERENCES outsource.workspace ON DELETE CASCADE,
 user_id text NOT NULL, expires timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS outsource.audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, workspace_id uuid NOT NULL REFERENCES outsource.workspace ON DELETE CASCADE,
 project_id uuid, actor text NOT NULL, actor_name text NOT NULL, source text NOT NULL, action text NOT NULL, target text,
 details jsonb NOT NULL, happened_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS outsource_audit_page ON outsource.audit(workspace_id,id DESC);
CREATE TABLE IF NOT EXISTS outsource.receipt (
 workspace_id uuid NOT NULL, actor text NOT NULL, key uuid NOT NULL,
 digest text NOT NULL, result jsonb NOT NULL, PRIMARY KEY(workspace_id,actor,key)
);
CREATE TABLE IF NOT EXISTS outsource.stripe_event (mode text NOT NULL, id text NOT NULL, PRIMARY KEY(mode,id));
-- Outbox. Rows are written in the transaction that causes them and rendered at delivery from
-- template + context (app/shared/emails.js). Team rows name the member (user_id) so preferences
-- and access are checked at send time; vendor rows name the recipient row they belong to so
-- scheduled reminders are dropped once the vendor has submitted, declined or been deactivated.
CREATE TABLE IF NOT EXISTS outsource.mail (
 id uuid PRIMARY KEY, workspace_id uuid NOT NULL REFERENCES outsource.workspace ON DELETE CASCADE,
 template text NOT NULL, recipient text NOT NULL, context jsonb NOT NULL, dedupe text UNIQUE NOT NULL,
 category text, user_id text, project_id uuid, vendor_id uuid, token text, invitation_id uuid REFERENCES outsource.invitation ON DELETE CASCADE,
 due_at timestamptz NOT NULL DEFAULT now(), attempts integer NOT NULL DEFAULT 0, sent_at timestamptz
);
CREATE INDEX IF NOT EXISTS outsource_due_mail ON outsource.mail(due_at) WHERE sent_at IS NULL;
-- Custom views of a project (Assessment › Custom views), as in TrialAgents Pipeline: app/shared/views.js.
CREATE TABLE IF NOT EXISTS outsource.view (
 workspace_id uuid NOT NULL, project_id uuid NOT NULL, id uuid NOT NULL,
 title text NOT NULL, summary text NOT NULL DEFAULT '', kind text NOT NULL DEFAULT 'Table',
 renderer text NOT NULL CHECK(renderer IN ('live','static','interactive')), query jsonb, presentation text NOT NULL DEFAULT '',
 state jsonb NOT NULL DEFAULT '{}', hash text NOT NULL, version integer NOT NULL DEFAULT 1,
 author_id text NOT NULL, author_name text NOT NULL, source text NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(workspace_id,id),
 FOREIGN KEY(workspace_id,project_id) REFERENCES outsource.project ON DELETE CASCADE
);
-- Ratings an assistant drafted keep its name until a person saves the rating again.
ALTER TABLE outsource.rating ADD COLUMN IF NOT EXISTS draft_by text;
CREATE TABLE IF NOT EXISTS outsource.screen (user_id text NOT NULL, instance text NOT NULL, workspace_id uuid NOT NULL REFERENCES outsource.workspace ON DELETE CASCADE, state jsonb NOT NULL, at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id,instance));
-- Live updates: every audited change (web app, assistants, vendors, email, billing) notifies the web app when its
-- transaction commits (app/server/live.mjs). Payload: <workspace id>:<audit id>.
CREATE OR REPLACE FUNCTION outsource.notify_activity() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN PERFORM pg_notify('outsource_activity', NEW.workspace_id::text || ':' || NEW.id::text); RETURN NULL; END $$;
DROP TRIGGER IF EXISTS outsource_audit_notify ON outsource.audit;
CREATE TRIGGER outsource_audit_notify AFTER INSERT ON outsource.audit FOR EACH ROW EXECUTE FUNCTION outsource.notify_activity();
