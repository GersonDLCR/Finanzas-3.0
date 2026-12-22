-- Run after migration 001 on a disposable PostgreSQL instance. Rolls back all test rows.
BEGIN;
INSERT INTO gliwy.app_user(id,display_name) VALUES ('10000000-0000-0000-0000-000000000001','Test actor');
INSERT INTO gliwy.workspace(id,name,kind) VALUES
 ('20000000-0000-0000-0000-000000000001','Test organization A','personal'),
 ('20000000-0000-0000-0000-000000000002','Test organization B','business');
INSERT INTO gliwy.membership(workspace_id,user_id,role) VALUES
 ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','owner');
INSERT INTO gliwy.ledger_account(workspace_id,id,code,name,account_type) VALUES
 ('20000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000001','101','Cash','asset'),
 ('20000000-0000-0000-0000-000000000001','30000000-0000-0000-0000-000000000002','701','Income','income'),
 ('20000000-0000-0000-0000-000000000002','30000000-0000-0000-0000-000000000003','101','Other cash','asset');
INSERT INTO gliwy.ledger_event(workspace_id,id,idempotency_key,created_by,event_date,label,currency,kind)
 VALUES('20000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','2026-12-22','Test event','PEN','income');
INSERT INTO gliwy.ledger_posting(workspace_id,event_id,line_no,account_id,debit_minor,credit_minor) VALUES
 ('20000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001',1,'30000000-0000-0000-0000-000000000001',100,0);
DO $$
BEGIN
 BEGIN
  UPDATE gliwy.ledger_event SET status='posted',posted_at=now() WHERE id='40000000-0000-0000-0000-000000000001';
  RAISE EXCEPTION 'test failed: allowed imbalance';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM<>'Unbalanced event' THEN RAISE; END IF;
 END;
 BEGIN
  INSERT INTO gliwy.ledger_posting(workspace_id,event_id,line_no,account_id,debit_minor,credit_minor) VALUES
   ('20000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001',2,'30000000-0000-0000-0000-000000000003',0,100);
  RAISE EXCEPTION 'test failed: cross-workspace account';
 EXCEPTION WHEN foreign_key_violation THEN NULL;
 END;
END $$;
INSERT INTO gliwy.ledger_posting(workspace_id,event_id,line_no,account_id,debit_minor,credit_minor) VALUES
 ('20000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001',2,'30000000-0000-0000-0000-000000000002',0,100);
UPDATE gliwy.ledger_event SET status='posted',posted_at=now() WHERE id='40000000-0000-0000-0000-000000000001';
DO $$
BEGIN
 BEGIN
  UPDATE gliwy.ledger_posting SET debit_minor=200 WHERE event_id='40000000-0000-0000-0000-000000000001' AND line_no=1;
  RAISE EXCEPTION 'test failed: changed posted line';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM<>'Posted lines are immutable' THEN RAISE; END IF;
 END;
 BEGIN
  DELETE FROM gliwy.ledger_event WHERE id='40000000-0000-0000-0000-000000000001';
  RAISE EXCEPTION 'test failed: deleted posted event';
 EXCEPTION WHEN raise_exception THEN
  IF SQLERRM<>'Posted event is immutable' THEN RAISE; END IF;
 END;
END $$;
INSERT INTO gliwy.ledger_event(workspace_id,id,idempotency_key,created_by,event_date,label,currency,kind,reversal_of)
 VALUES('20000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000002','50000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','2026-12-22','Test reversal','PEN','reversal','40000000-0000-0000-0000-000000000001');
INSERT INTO gliwy.ledger_posting(workspace_id,event_id,line_no,account_id,debit_minor,credit_minor) VALUES
 ('20000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000002',1,'30000000-0000-0000-0000-000000000001',0,100),
 ('20000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000002',2,'30000000-0000-0000-0000-000000000002',100,0);
UPDATE gliwy.ledger_event SET status='posted',posted_at=now() WHERE id='40000000-0000-0000-0000-000000000002';
DO $$
BEGIN
 IF EXISTS(SELECT account_id FROM gliwy.ledger_posting GROUP BY account_id HAVING sum(debit_minor)<>sum(credit_minor)) THEN RAISE EXCEPTION 'test failed: reversal did not cancel'; END IF;
 BEGIN
  INSERT INTO gliwy.ledger_event(workspace_id,idempotency_key,created_by,event_date,label,currency,kind,reversal_of)
  VALUES('20000000-0000-0000-0000-000000000001','50000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000001','2026-12-22','Duplicate reversal','PEN','reversal','40000000-0000-0000-0000-000000000001');
  RAISE EXCEPTION 'test failed: duplicate reversal';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
END $$;
ROLLBACK;
