-- E02-D: proposal for an empty managed PostgreSQL database.
-- Do not apply to an existing populated database without a migration review.
-- Execute as the migration owner, never as a browser/client role.
BEGIN;
CREATE SCHEMA gliwy;
REVOKE ALL ON SCHEMA gliwy FROM PUBLIC;

CREATE TABLE gliwy.app_user (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 display_name text NOT NULL CHECK(length(trim(display_name)) BETWEEN 1 AND 120),
 created_at timestamptz NOT NULL DEFAULT now(),
 disabled_at timestamptz
);
CREATE TABLE gliwy.external_identity (
 issuer text NOT NULL CHECK(length(issuer) BETWEEN 1 AND 500),
 subject text NOT NULL CHECK(length(subject) BETWEEN 1 AND 500),
 user_id uuid NOT NULL REFERENCES gliwy.app_user(id),
 email_verified_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(issuer,subject)
);
-- No unique email or automatic account linking.
CREATE TABLE gliwy.workspace (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 name text NOT NULL CHECK(length(trim(name)) BETWEEN 2 AND 120),
 kind text NOT NULL CHECK(kind IN ('personal','family','business','work')),
 functional_currency text NOT NULL DEFAULT 'PEN' CHECK(functional_currency ~ '^[A-Z]{3}$'),
 timezone text NOT NULL DEFAULT 'America/Lima',
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(id,functional_currency)
);
CREATE TABLE gliwy.membership (
 workspace_id uuid NOT NULL REFERENCES gliwy.workspace(id),
 user_id uuid NOT NULL REFERENCES gliwy.app_user(id),
 role text NOT NULL CHECK(role IN ('owner','admin','operator','reader')),
 active boolean NOT NULL DEFAULT true,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(workspace_id,user_id)
);
CREATE INDEX membership_user_idx ON gliwy.membership(user_id,workspace_id) WHERE active;

CREATE TABLE gliwy.ledger_account (
 workspace_id uuid NOT NULL REFERENCES gliwy.workspace(id),
 id uuid NOT NULL DEFAULT gen_random_uuid(),
 code text NOT NULL CHECK(length(trim(code)) BETWEEN 1 AND 40),
 name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 120),
 account_type text NOT NULL CHECK(account_type IN ('asset','liability','equity','income','expense')),
 active boolean NOT NULL DEFAULT true,
 PRIMARY KEY(workspace_id,id),
 UNIQUE(workspace_id,code)
);
CREATE TABLE gliwy.ledger_event (
 workspace_id uuid NOT NULL,
 id uuid NOT NULL DEFAULT gen_random_uuid(),
 idempotency_key uuid NOT NULL,
 created_by uuid NOT NULL,
 event_date date NOT NULL,
 label text NOT NULL CHECK(length(trim(label)) BETWEEN 1 AND 200),
 currency text NOT NULL,
 kind text NOT NULL CHECK(kind IN ('income','expense','transfer','reversal','opening')),
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','posted')),
 reversal_of uuid,
 created_at timestamptz NOT NULL DEFAULT now(),
 posted_at timestamptz,
 PRIMARY KEY(workspace_id,id),
 UNIQUE(workspace_id,idempotency_key),
 UNIQUE(workspace_id,reversal_of),
 FOREIGN KEY(workspace_id,created_by) REFERENCES gliwy.membership(workspace_id,user_id),
 FOREIGN KEY(workspace_id,currency) REFERENCES gliwy.workspace(id,functional_currency),
 FOREIGN KEY(workspace_id,reversal_of) REFERENCES gliwy.ledger_event(workspace_id,id),
 CHECK((kind='reversal')=(reversal_of IS NOT NULL)),
 CHECK(reversal_of IS NULL OR reversal_of<>id),
 CHECK((status='posted')=(posted_at IS NOT NULL))
);
CREATE INDEX ledger_event_date_idx ON gliwy.ledger_event(workspace_id,event_date);
CREATE TABLE gliwy.ledger_posting (
 workspace_id uuid NOT NULL,
 event_id uuid NOT NULL,
 line_no integer NOT NULL CHECK(line_no>0),
 account_id uuid NOT NULL,
 debit_minor bigint NOT NULL DEFAULT 0 CHECK(debit_minor>=0),
 credit_minor bigint NOT NULL DEFAULT 0 CHECK(credit_minor>=0),
 PRIMARY KEY(workspace_id,event_id,line_no),
 FOREIGN KEY(workspace_id,event_id) REFERENCES gliwy.ledger_event(workspace_id,id),
 FOREIGN KEY(workspace_id,account_id) REFERENCES gliwy.ledger_account(workspace_id,id),
 CHECK((debit_minor>0 AND credit_minor=0) OR (credit_minor>0 AND debit_minor=0))
);
CREATE INDEX ledger_posting_account_idx ON gliwy.ledger_posting(workspace_id,account_id);

-- Only drafts can change; finalization checks line totals and inverse postings
-- under the event row lock; later posting mutations acquire that same lock.
CREATE FUNCTION gliwy.guard_posting() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,gliwy AS $$
DECLARE current_status text;
BEGIN
 IF TG_OP<>'INSERT' THEN
  SELECT status INTO current_status FROM gliwy.ledger_event WHERE workspace_id=OLD.workspace_id AND id=OLD.event_id FOR UPDATE;
  IF current_status IS DISTINCT FROM 'draft' THEN RAISE EXCEPTION 'Posted lines are immutable'; END IF;
 END IF;
 IF TG_OP<>'DELETE' THEN
  IF TG_OP='UPDATE' AND (NEW.workspace_id,NEW.event_id,NEW.line_no) IS DISTINCT FROM (OLD.workspace_id,OLD.event_id,OLD.line_no) THEN RAISE EXCEPTION 'Posting identity is immutable'; END IF;
  SELECT status INTO current_status FROM gliwy.ledger_event WHERE workspace_id=NEW.workspace_id AND id=NEW.event_id FOR UPDATE;
  IF current_status IS DISTINCT FROM 'draft' THEN RAISE EXCEPTION 'Only draft events accept lines'; END IF;
  RETURN NEW;
 END IF;
 RETURN OLD;
END $$;
CREATE TRIGGER guard_posting BEFORE INSERT OR UPDATE OR DELETE ON gliwy.ledger_posting FOR EACH ROW EXECUTE FUNCTION gliwy.guard_posting();

CREATE FUNCTION gliwy.guard_event() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,gliwy AS $$
DECLARE n bigint; balance numeric;
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.status<>'draft' THEN RAISE EXCEPTION 'Event must begin as draft'; END IF;
  RETURN NEW;
 END IF;
 IF OLD.status='posted' THEN RAISE EXCEPTION 'Posted event is immutable'; END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF (NEW.workspace_id,NEW.id,NEW.idempotency_key) IS DISTINCT FROM (OLD.workspace_id,OLD.id,OLD.idempotency_key) THEN RAISE EXCEPTION 'Event identity is immutable'; END IF;
 IF NEW.status='posted' THEN
  SELECT count(*),coalesce(sum(debit_minor)-sum(credit_minor),0) INTO n,balance FROM gliwy.ledger_posting WHERE workspace_id=NEW.workspace_id AND event_id=NEW.id;
  IF n<2 OR balance<>0 THEN RAISE EXCEPTION 'Unbalanced event'; END IF;
  IF NEW.kind='reversal' THEN
   IF NOT EXISTS(SELECT 1 FROM gliwy.ledger_event WHERE workspace_id=NEW.workspace_id AND id=NEW.reversal_of AND status='posted' AND kind<>'reversal' AND event_date<=NEW.event_date) THEN RAISE EXCEPTION 'Invalid reversal'; END IF;
   IF EXISTS(
    SELECT account_id FROM gliwy.ledger_posting WHERE workspace_id=NEW.workspace_id AND event_id IN(NEW.id,NEW.reversal_of)
    GROUP BY account_id HAVING sum(debit_minor)<>sum(credit_minor)
   ) OR EXISTS(
    SELECT account_id, debit_minor, credit_minor FROM gliwy.ledger_posting WHERE workspace_id=NEW.workspace_id AND event_id=NEW.id
    EXCEPT ALL
    SELECT account_id, credit_minor, debit_minor FROM gliwy.ledger_posting WHERE workspace_id=NEW.workspace_id AND event_id=NEW.reversal_of
   ) OR EXISTS(
    SELECT account_id, credit_minor, debit_minor FROM gliwy.ledger_posting WHERE workspace_id=NEW.workspace_id AND event_id=NEW.reversal_of
    EXCEPT ALL
    SELECT account_id, debit_minor, credit_minor FROM gliwy.ledger_posting WHERE workspace_id=NEW.workspace_id AND event_id=NEW.id
   ) THEN RAISE EXCEPTION 'Reversal must mirror original lines'; END IF;
  END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_event BEFORE INSERT OR UPDATE OR DELETE ON gliwy.ledger_event FOR EACH ROW EXECUTE FUNCTION gliwy.guard_event();

-- Deny all unconfigured runtime roles. Future migrations must introduce explicit
-- least-privilege grants and policies with trusted, transaction-scoped identity.
-- Do not use a role with BYPASSRLS or the migration owner as the web runtime.
ALTER TABLE gliwy.app_user ENABLE ROW LEVEL SECURITY;
ALTER TABLE gliwy.external_identity ENABLE ROW LEVEL SECURITY;
ALTER TABLE gliwy.workspace ENABLE ROW LEVEL SECURITY;
ALTER TABLE gliwy.membership ENABLE ROW LEVEL SECURITY;
ALTER TABLE gliwy.ledger_account ENABLE ROW LEVEL SECURITY;
ALTER TABLE gliwy.ledger_event ENABLE ROW LEVEL SECURITY;
ALTER TABLE gliwy.ledger_posting ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA gliwy FROM PUBLIC;
COMMIT;
