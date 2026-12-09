export const SUPABASE_SQL_SCHEMA = `-- =====================================================================
-- PHILIPPINE GOVERNMENT ACCOUNTING MANUAL (GAM) - SUPABASE / POSTGRESQL SCHEMA
-- University Project: Web-based Government Accounting & Procurement System
-- Digitize Appendices: 60 (PR), 61 (PO), 32 (DV), 36 (JEV), 5 (GL), 6 (SL), 57 (SLC), 58 (SC), 44 (LR), 38 (RCI)
-- =====================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ---------------------------------------------------------------------
-- 1. SUPPLIERS DIRECTORY
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS suppliers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    tin VARCHAR(50) NOT NULL,
    contact_person VARCHAR(150),
    email VARCHAR(150),
    phone VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ---------------------------------------------------------------------
-- 2. INVENTORY & STOCK ITEMS
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS inventory_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stock_no VARCHAR(100) UNIQUE NOT NULL,
    item_code VARCHAR(100),
    description TEXT NOT NULL,
    unit VARCHAR(50) NOT NULL, -- e.g., 'piece', 'ream', 'box', 'set'
    unit_cost NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    reorder_point NUMERIC(15, 2) DEFAULT 10,
    current_balance NUMERIC(15, 2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ---------------------------------------------------------------------
-- 3. APPENDIX 60: PURCHASE REQUEST (PR)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS purchase_requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pr_no VARCHAR(100) UNIQUE NOT NULL,
    entity_name VARCHAR(255) NOT NULL DEFAULT 'Agusan del Sur State University',
    fund_cluster VARCHAR(100) NOT NULL DEFAULT 'MDS Current',
    office_section VARCHAR(255) NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    responsibility_center_code VARCHAR(100),
    purpose TEXT NOT NULL,
    total_amount NUMERIC(15, 2) DEFAULT 0.00,
    requested_by_name VARCHAR(150) NOT NULL,
    requested_by_designation VARCHAR(150) NOT NULL,
    approved_by_name VARCHAR(150) NOT NULL,
    approved_by_designation VARCHAR(150) NOT NULL,
    status VARCHAR(50) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'DISAPPROVED', 'PO_CREATED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS purchase_request_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    purchase_request_id UUID NOT NULL REFERENCES purchase_requests(id) ON DELETE CASCADE,
    stock_property_no VARCHAR(100),
    unit VARCHAR(50) NOT NULL,
    item_description TEXT NOT NULL,
    quantity NUMERIC(15, 2) NOT NULL CHECK (quantity > 0),
    unit_cost NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    -- Auto-calculated stored or generated total cost
    total_cost NUMERIC(15, 2) GENERATED ALWAYS AS (quantity * unit_cost) STORED,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ---------------------------------------------------------------------
-- 4. APPENDIX 61: PURCHASE ORDER (PO)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS purchase_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    po_no VARCHAR(100) UNIQUE NOT NULL,
    entity_name VARCHAR(255) NOT NULL DEFAULT 'Agusan del Sur State University',
    supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
    supplier_name VARCHAR(255) NOT NULL,
    supplier_address TEXT NOT NULL,
    supplier_tin VARCHAR(50) NOT NULL,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    mode_of_procurement VARCHAR(100) NOT NULL DEFAULT 'NP-53.9 - Small Value Procurement',
    place_of_delivery TEXT NOT NULL DEFAULT 'Supply and Property Management Office',
    date_of_delivery DATE,
    delivery_term VARCHAR(100) DEFAULT '30 Calendar Days upon receipt of PO',
    payment_term VARCHAR(100) DEFAULT 'Full payment upon complete delivery and inspection',
    fund_cluster VARCHAR(100) NOT NULL DEFAULT 'MDS Current',
    total_amount NUMERIC(15, 2) DEFAULT 0.00,
    total_amount_in_words TEXT,
    conforme_name VARCHAR(150),
    conforme_date DATE,
    authorized_official_name VARCHAR(150) NOT NULL,
    authorized_official_designation VARCHAR(150) NOT NULL,
    funds_available_name VARCHAR(150) NOT NULL,
    funds_available_designation VARCHAR(150) NOT NULL DEFAULT 'Chief Accountant',
    ors_burs_no VARCHAR(100),
    ors_burs_date DATE,
    ors_burs_amount NUMERIC(15, 2) DEFAULT 0.00,
    status VARCHAR(50) DEFAULT 'ISSUED' CHECK (status IN ('DRAFT', 'ISSUED', 'DELIVERED', 'PAID', 'CANCELLED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS purchase_order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    purchase_order_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
    stock_property_no VARCHAR(100),
    unit VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    quantity NUMERIC(15, 2) NOT NULL CHECK (quantity > 0),
    unit_cost NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    amount NUMERIC(15, 2) GENERATED ALWAYS AS (quantity * unit_cost) STORED,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ---------------------------------------------------------------------
-- 5. APPENDIX 32: DISBURSEMENT VOUCHER (DV)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS disbursement_vouchers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dv_no VARCHAR(100) UNIQUE NOT NULL,
    entity_name VARCHAR(255) NOT NULL DEFAULT 'Agusan del Sur State University',
    fund_cluster VARCHAR(100) NOT NULL DEFAULT 'MDS Current',
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    mode_of_payment VARCHAR(50) NOT NULL DEFAULT 'MDS Check' CHECK (mode_of_payment IN ('MDS Check', 'Commercial Check', 'ADA', 'Others')),
    mode_of_payment_other VARCHAR(100),
    payee VARCHAR(255) NOT NULL,
    tin_employee_no VARCHAR(100) NOT NULL,
    ors_burs_no VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    amount_due NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    
    -- Section A: Supervisor Certification
    certified_supervisor_name VARCHAR(150) NOT NULL,
    certified_supervisor_designation VARCHAR(150) NOT NULL,
    
    -- Section C: Accounting Certification
    cert_cash_available BOOLEAN DEFAULT TRUE,
    cert_subject_ada BOOLEAN DEFAULT FALSE,
    cert_docs_complete BOOLEAN DEFAULT TRUE,
    accounting_officer_name VARCHAR(150) NOT NULL,
    accounting_officer_position VARCHAR(150) NOT NULL DEFAULT 'Head, Accounting Unit',
    accounting_date DATE DEFAULT CURRENT_DATE,
    
    -- Section D: Approval
    agency_head_name VARCHAR(150) NOT NULL,
    agency_head_position VARCHAR(150) NOT NULL DEFAULT 'University President / Head of Procuring Entity',
    approval_date DATE DEFAULT CURRENT_DATE,
    
    -- Section E: Payment Receipt Details
    check_ada_no VARCHAR(100),
    check_date DATE,
    bank_name_account_no VARCHAR(150),
    jev_no VARCHAR(100),
    recipient_name VARCHAR(150),
    receipt_date DATE,
    official_receipt_no_date VARCHAR(200),
    
    status VARCHAR(50) DEFAULT 'PREPARED' CHECK (status IN ('PREPARED', 'CERTIFIED', 'APPROVED', 'DISBURSED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS dv_particulars (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    disbursement_voucher_id UUID NOT NULL REFERENCES disbursement_vouchers(id) ON DELETE CASCADE,
    particulars TEXT NOT NULL,
    responsibility_center VARCHAR(100),
    mfo_pap VARCHAR(100),
    amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS dv_accounting_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    disbursement_voucher_id UUID NOT NULL REFERENCES disbursement_vouchers(id) ON DELETE CASCADE,
    account_title VARCHAR(255) NOT NULL,
    uacs_code VARCHAR(100) NOT NULL,
    debit NUMERIC(15, 2) DEFAULT 0.00,
    credit NUMERIC(15, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ---------------------------------------------------------------------
-- 6. APPENDIX 36: JOURNAL ENTRY VOUCHER (JEV)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS journal_entry_vouchers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    jev_no VARCHAR(100) UNIQUE NOT NULL,
    entity_name VARCHAR(255) NOT NULL DEFAULT 'Agusan del Sur State University',
    fund_cluster VARCHAR(100) NOT NULL DEFAULT 'MDS Current',
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    total_debit NUMERIC(15, 2) DEFAULT 0.00,
    total_credit NUMERIC(15, 2) DEFAULT 0.00,
    prepared_by_name VARCHAR(150) NOT NULL,
    prepared_by_designation VARCHAR(150) NOT NULL DEFAULT 'Accounting Personnel',
    certified_by_name VARCHAR(150) NOT NULL,
    certified_by_designation VARCHAR(150) NOT NULL DEFAULT 'Head, Accounting Division/Unit',
    status VARCHAR(50) DEFAULT 'POSTED' CHECK (status IN ('DRAFT', 'POSTED', 'ADJUSTED')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS jev_accounting_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    journal_entry_voucher_id UUID NOT NULL REFERENCES journal_entry_vouchers(id) ON DELETE CASCADE,
    responsibility_center VARCHAR(100),
    accounts_explanation TEXT NOT NULL,
    uacs_object_code VARCHAR(100) NOT NULL,
    debit NUMERIC(15, 2) DEFAULT 0.00,
    credit NUMERIC(15, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ---------------------------------------------------------------------
-- 7. APPENDIX 5 & 6: GENERAL LEDGER & SUBSIDIARY LEDGER
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS general_ledgers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_name VARCHAR(255) NOT NULL DEFAULT 'Agusan del Sur State University',
    fund_cluster VARCHAR(100) NOT NULL DEFAULT 'MDS Current',
    account_title VARCHAR(255) NOT NULL,
    uacs_object_code VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS general_ledger_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    general_ledger_id UUID NOT NULL REFERENCES general_ledgers(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    particulars TEXT NOT NULL,
    ref VARCHAR(100), -- JEV No.
    debit NUMERIC(15, 2) DEFAULT 0.00,
    credit NUMERIC(15, 2) DEFAULT 0.00,
    balance NUMERIC(15, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS subsidiary_ledgers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_name VARCHAR(255) NOT NULL DEFAULT 'Agusan del Sur State University',
    fund_cluster VARCHAR(100) NOT NULL DEFAULT 'MDS Current',
    account_of VARCHAR(255) NOT NULL, -- Supplier / Employee / Custodian Name
    office_address TEXT,
    contact_person VARCHAR(150),
    contact_number_email VARCHAR(150),
    gl_account_code VARCHAR(100) NOT NULL,
    sl_account_code VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS subsidiary_ledger_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subsidiary_ledger_id UUID NOT NULL REFERENCES subsidiary_ledgers(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    particulars TEXT NOT NULL,
    ref VARCHAR(100),
    debit NUMERIC(15, 2) DEFAULT 0.00,
    credit NUMERIC(15, 2) DEFAULT 0.00,
    balance NUMERIC(15, 2) DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ---------------------------------------------------------------------
-- 8. APPENDIX 57: SUPPLIES LEDGER CARD & APPENDIX 58: STOCK CARD
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS stock_cards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_name VARCHAR(255) NOT NULL DEFAULT 'Agusan del Sur State University',
    fund_cluster VARCHAR(100) NOT NULL DEFAULT 'MDS Current',
    item VARCHAR(255) NOT NULL,
    stock_no VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    reorder_point NUMERIC(15, 2) DEFAULT 10,
    unit_of_measurement VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS stock_card_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    stock_card_id UUID NOT NULL REFERENCES stock_cards(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    reference VARCHAR(100), -- IAR No. / RIS No. / PO No.
    receipt_qty NUMERIC(15, 2) DEFAULT 0.00,
    issue_qty NUMERIC(15, 2) DEFAULT 0.00,
    issue_office VARCHAR(150),
    balance_qty NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    days_to_consume VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS supplies_ledger_cards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_name VARCHAR(255) NOT NULL DEFAULT 'Agusan del Sur State University',
    fund_cluster VARCHAR(100) NOT NULL DEFAULT 'MDS Current',
    item VARCHAR(255) NOT NULL,
    item_code VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    reorder_point NUMERIC(15, 2) DEFAULT 10,
    unit_of_measurement VARCHAR(50) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS supplies_ledger_card_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    supplies_ledger_card_id UUID NOT NULL REFERENCES supplies_ledger_cards(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    reference VARCHAR(100),
    receipt_qty NUMERIC(15, 2) DEFAULT 0.00,
    receipt_unit_cost NUMERIC(15, 2) DEFAULT 0.00,
    receipt_total_cost NUMERIC(15, 2) GENERATED ALWAYS AS (receipt_qty * receipt_unit_cost) STORED,
    issue_qty NUMERIC(15, 2) DEFAULT 0.00,
    issue_unit_cost NUMERIC(15, 2) DEFAULT 0.00,
    issue_total_cost NUMERIC(15, 2) GENERATED ALWAYS AS (issue_qty * issue_unit_cost) STORED,
    balance_qty NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    balance_unit_cost NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    balance_total_cost NUMERIC(15, 2) GENERATED ALWAYS AS (balance_qty * balance_unit_cost) STORED,
    days_to_consume VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ---------------------------------------------------------------------
-- 9. APPENDIX 44: LIQUIDATION REPORT (LR)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS liquidation_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    serial_no VARCHAR(100) UNIQUE NOT NULL,
    entity_name VARCHAR(255) NOT NULL DEFAULT 'Agusan del Sur State University',
    fund_cluster VARCHAR(100) NOT NULL DEFAULT 'MDS Current',
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    period_covered VARCHAR(100),
    responsibility_center_code VARCHAR(100),
    total_amount_spent NUMERIC(15, 2) DEFAULT 0.00,
    cash_advance_dv_no VARCHAR(100),
    cash_advance_dv_date DATE,
    cash_advance_amount NUMERIC(15, 2) DEFAULT 0.00,
    refund_or_no VARCHAR(100),
    refund_or_date DATE,
    refund_amount NUMERIC(15, 2) DEFAULT 0.00,
    amount_reimbursed NUMERIC(15, 2) DEFAULT 0.00,
    claimant_name VARCHAR(150) NOT NULL,
    claimant_date DATE DEFAULT CURRENT_DATE,
    supervisor_name VARCHAR(150) NOT NULL,
    supervisor_date DATE DEFAULT CURRENT_DATE,
    accounting_head_name VARCHAR(150) NOT NULL,
    accounting_date DATE DEFAULT CURRENT_DATE,
    jev_no VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS liquidation_particulars (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    liquidation_report_id UUID NOT NULL REFERENCES liquidation_reports(id) ON DELETE CASCADE,
    particulars TEXT NOT NULL,
    amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ---------------------------------------------------------------------
-- 10. APPENDIX 38: REPORT OF CHECKS ISSUED (RCI)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS report_of_checks_issued (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_name VARCHAR(255) NOT NULL DEFAULT 'Agusan del Sur State University',
    fund_cluster VARCHAR(100) NOT NULL DEFAULT 'MDS Current',
    report_no VARCHAR(100) UNIQUE NOT NULL,
    period_covered VARCHAR(150),
    bank_name_account_no VARCHAR(150),
    sheet_no VARCHAR(50),
    certifier_name VARCHAR(150),
    certifier_position VARCHAR(150),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS report_of_checks_issued_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_of_checks_issued_id UUID NOT NULL REFERENCES report_of_checks_issued(id) ON DELETE CASCADE,
    check_date DATE NOT NULL,
    serial_no VARCHAR(100) NOT NULL,
    dv_payroll_no VARCHAR(100),
    ors_burs_no VARCHAR(100),
    payee VARCHAR(255) NOT NULL,
    uacs_object_code VARCHAR(100),
    nature_of_payment TEXT,
    amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- ---------------------------------------------------------------------
-- 11. COMPLIANCE AUDIT LOGS (IMMUTABLE COMMIT TRAIL)
-- Records every document commit with User ID, Timestamp, and Document Ref No.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id VARCHAR(150) NOT NULL,
    action VARCHAR(50) NOT NULL DEFAULT 'COMMIT_LOCK',
    appendix_code VARCHAR(50) NOT NULL,
    table_name VARCHAR(100) NOT NULL,
    record_id UUID NOT NULL,
    document_reference_no VARCHAR(150) NOT NULL,
    entity_name VARCHAR(255),
    committed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT TIMEZONE('utc', NOW()),
    metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_committed_at ON audit_logs (committed_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_document_ref ON audit_logs (document_reference_no);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_record ON audit_logs (table_name, record_id);

-- ---------------------------------------------------------------------
-- 12. USER ACCOUNTS (OPERATOR AUTHENTICATION & ACCESS REGISTRY)
-- Stores salted PBKDF2-SHA256 password hashes and operator profile data
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS user_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    designation VARCHAR(150),
    role VARCHAR(50) NOT NULL DEFAULT 'ACCOUNTING_STAFF',
    password_hash TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    last_login_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_user_accounts_email_lower ON user_accounts (LOWER(email));

CREATE OR REPLACE FUNCTION normalize_user_account_email()
RETURNS TRIGGER
SET search_path = public
AS $$
BEGIN
    NEW.email := LOWER(TRIM(NEW.email));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_normalize_user_account_email ON user_accounts;
CREATE TRIGGER trg_normalize_user_account_email
BEFORE INSERT OR UPDATE ON user_accounts
FOR EACH ROW EXECUTE FUNCTION normalize_user_account_email();

-- ---------------------------------------------------------------------
-- AUTOMATED TRIGGERS FOR INITIAL HEADER TOTALS CALCULATION
-- (SECURITY DEFINER allows internal total calculation on INSERT even with append-only RLS)
-- ---------------------------------------------------------------------

-- Trigger for Purchase Requests Total Cost
CREATE OR REPLACE FUNCTION update_pr_total_amount()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE purchase_requests
    SET total_amount = (
        SELECT COALESCE(SUM(quantity * unit_cost), 0.00)
        FROM purchase_request_items
        WHERE purchase_request_id = NEW.purchase_request_id
    ),
    updated_at = NOW()
    WHERE id = NEW.purchase_request_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_pr_items_total ON purchase_request_items;
CREATE TRIGGER trg_pr_items_total
AFTER INSERT ON purchase_request_items
FOR EACH ROW EXECUTE FUNCTION update_pr_total_amount();

-- Trigger for Purchase Orders Total Amount
CREATE OR REPLACE FUNCTION update_po_total_amount()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE purchase_orders
    SET total_amount = (
        SELECT COALESCE(SUM(quantity * unit_cost), 0.00)
        FROM purchase_order_items
        WHERE purchase_order_id = NEW.purchase_order_id
    ),
    updated_at = NOW()
    WHERE id = NEW.purchase_order_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_po_items_total ON purchase_order_items;
CREATE TRIGGER trg_po_items_total
AFTER INSERT ON purchase_order_items
FOR EACH ROW EXECUTE FUNCTION update_po_total_amount();

-- Trigger for Disbursement Voucher Total Amount Due
CREATE OR REPLACE FUNCTION update_dv_total_amount()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE disbursement_vouchers
    SET amount_due = (
        SELECT COALESCE(SUM(amount), 0.00)
        FROM dv_particulars
        WHERE disbursement_voucher_id = NEW.disbursement_voucher_id
    ),
    updated_at = NOW()
    WHERE id = NEW.disbursement_voucher_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_dv_particulars_total ON dv_particulars;
CREATE TRIGGER trg_dv_particulars_total
AFTER INSERT ON dv_particulars
FOR EACH ROW EXECUTE FUNCTION update_dv_total_amount();

-- Trigger for Journal Entry Voucher Balanced Debits & Credits
CREATE OR REPLACE FUNCTION update_jev_totals()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE journal_entry_vouchers
    SET total_debit = (
        SELECT COALESCE(SUM(debit), 0.00)
        FROM jev_accounting_entries
        WHERE journal_entry_voucher_id = NEW.journal_entry_voucher_id
    ),
    total_credit = (
        SELECT COALESCE(SUM(credit), 0.00)
        FROM jev_accounting_entries
        WHERE journal_entry_voucher_id = NEW.journal_entry_voucher_id
    ),
    updated_at = NOW()
    WHERE id = NEW.journal_entry_voucher_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_jev_entries_total ON jev_accounting_entries;
CREATE TRIGGER trg_jev_entries_total
AFTER INSERT ON jev_accounting_entries
FOR EACH ROW EXECUTE FUNCTION update_jev_totals();

-- ---------------------------------------------------------------------
-- DATABASE-LEVEL IMMUTABILITY (WRITE-ONCE, READ-MANY / APPEND-ONLY)
-- Prevents UPDATE or DELETE on committed accounting records & line items
-- ---------------------------------------------------------------------

-- Parent document tables: block all DELETEs and all direct client/SQL UPDATEs
-- (Permits only nested pg_trigger_depth() > 1 total calculation fired on initial line-item INSERT)
CREATE OR REPLACE FUNCTION enforce_parent_immutability()
RETURNS TRIGGER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'IMMUTABILITY VIOLATION: Committed accounting records in "%" cannot be deleted. Audit trail integrity is enforced.', TG_TABLE_NAME;
    END IF;

    IF TG_OP = 'UPDATE' AND pg_trigger_depth() <= 1 THEN
        RAISE EXCEPTION 'IMMUTABILITY VIOLATION: Committed accounting records in "%" are read-only and cannot be modified once inserted. Create a new adjusting entry instead.', TG_TABLE_NAME;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Child line-item tables: unconditionally block ALL UPDATEs and DELETEs
CREATE OR REPLACE FUNCTION enforce_line_item_immutability()
RETURNS TRIGGER
SET search_path = public
AS $$
BEGIN
    RAISE EXCEPTION 'IMMUTABILITY VIOLATION: Committed line items in "%" cannot be edited or deleted once inserted.', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    tbl text;
    parent_tables text[] := ARRAY[
        'purchase_requests', 'purchase_orders', 'disbursement_vouchers',
        'journal_entry_vouchers', 'general_ledgers', 'subsidiary_ledgers',
        'stock_cards', 'supplies_ledger_cards', 'liquidation_reports',
        'report_of_checks_issued'
    ];
    child_tables text[] := ARRAY[
        'purchase_request_items', 'purchase_order_items', 'dv_particulars',
        'dv_accounting_entries', 'jev_accounting_entries', 'general_ledger_entries',
        'subsidiary_ledger_entries', 'stock_card_entries', 'supplies_ledger_card_entries',
        'liquidation_particulars', 'report_of_checks_issued_entries', 'audit_logs'
    ];
BEGIN
    FOREACH tbl IN ARRAY parent_tables LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_immutable_%I ON %I;', tbl, tbl);
        EXECUTE format('CREATE TRIGGER trg_immutable_%I BEFORE UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION enforce_parent_immutability();', tbl, tbl);
        EXECUTE format('REVOKE UPDATE, DELETE ON TABLE %I FROM anon, authenticated;', tbl);
    END LOOP;

    FOREACH tbl IN ARRAY child_tables LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_immutable_%I ON %I;', tbl, tbl);
        EXECUTE format('CREATE TRIGGER trg_immutable_%I BEFORE UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION enforce_line_item_immutability();', tbl, tbl);
        EXECUTE format('REVOKE UPDATE, DELETE ON TABLE %I FROM anon, authenticated;', tbl);
    END LOOP;
END;
$$;

-- ---------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) - STRICT APPEND-ONLY (SELECT + INSERT ONLY)
-- Drops any legacy policies and installs immutable SELECT + INSERT rules
-- ---------------------------------------------------------------------
DO $$
DECLARE
    tbl text;
    pol record;
    tables text[] := ARRAY[
        'suppliers', 'inventory_items', 'purchase_requests', 'purchase_request_items',
        'purchase_orders', 'purchase_order_items', 'disbursement_vouchers', 'dv_particulars',
        'dv_accounting_entries', 'journal_entry_vouchers', 'jev_accounting_entries',
        'general_ledgers', 'general_ledger_entries', 'subsidiary_ledgers', 'subsidiary_ledger_entries',
        'stock_cards', 'stock_card_entries', 'supplies_ledger_cards', 'supplies_ledger_card_entries',
        'liquidation_reports', 'liquidation_particulars', 'report_of_checks_issued',
        'report_of_checks_issued_entries', 'audit_logs'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
        FOR pol IN
            SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = tbl
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON %I;', pol.policyname, tbl);
        END LOOP;
        EXECUTE format('CREATE POLICY "Allow immutable read" ON %I FOR SELECT USING (true);', tbl);
        EXECUTE format('CREATE POLICY "Allow append-only insert" ON %I FOR INSERT WITH CHECK (true);', tbl);
    END LOOP;
END;
$$;

-- User Accounts RLS (allows registration, login lookup, and login timestamp updates; blocks client DELETE)
ALTER TABLE user_accounts ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE
    pol record;
BEGIN
    FOR pol IN
        SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_accounts'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON user_accounts;', pol.policyname);
    END LOOP;
END;
$$;
CREATE POLICY "Allow user account read" ON user_accounts FOR SELECT USING (true);
CREATE POLICY "Allow user account register" ON user_accounts FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow user account login update" ON user_accounts FOR UPDATE USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON TABLE user_accounts TO anon, authenticated;
REVOKE DELETE ON TABLE user_accounts FROM anon, authenticated;

-- =====================================================================
-- SUCCESS: Immutable (Append-Only / WORM) PhilLedger schema applied!
-- Records can be inserted & read, but NEVER updated or deleted.
-- =====================================================================
`;

export const SUPABASE_IMMUTABILITY_MIGRATION_SQL = `-- =====================================================================
-- PHILLEDGER IMMUTABILITY & AUDIT LOGS MIGRATION (EXISTING SUPABASE DB)
-- Creates immutable 'audit_logs' table + Enforces WORM across all tables
-- Safe & idempotent: keeps all existing records intact
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 0. Create Immutable Compliance Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id VARCHAR(150) NOT NULL,
    action VARCHAR(50) NOT NULL DEFAULT 'COMMIT_LOCK',
    appendix_code VARCHAR(50) NOT NULL,
    table_name VARCHAR(100) NOT NULL,
    record_id UUID NOT NULL,
    document_reference_no VARCHAR(150) NOT NULL,
    entity_name VARCHAR(255),
    committed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT TIMEZONE('utc', NOW()),
    metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_committed_at ON audit_logs (committed_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_document_ref ON audit_logs (document_reference_no);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_record ON audit_logs (table_name, record_id);

-- 0a. Create User Accounts Table for Login & Registration
CREATE TABLE IF NOT EXISTS user_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    designation VARCHAR(150),
    role VARCHAR(50) NOT NULL DEFAULT 'ACCOUNTING_STAFF',
    password_hash TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    last_login_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_user_accounts_email_lower ON user_accounts (LOWER(email));

-- 0b. Ensure Appendix 38 (Report of Checks Issued) tables exist for legacy DB migrations
CREATE TABLE IF NOT EXISTS report_of_checks_issued (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_name VARCHAR(255) NOT NULL DEFAULT 'Agusan del Sur State University',
    fund_cluster VARCHAR(100) NOT NULL DEFAULT 'MDS Current',
    report_no VARCHAR(100) UNIQUE NOT NULL,
    period_covered VARCHAR(150),
    bank_name_account_no VARCHAR(150),
    sheet_no VARCHAR(50),
    certifier_name VARCHAR(150),
    certifier_position VARCHAR(150),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

CREATE TABLE IF NOT EXISTS report_of_checks_issued_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_of_checks_issued_id UUID NOT NULL REFERENCES report_of_checks_issued(id) ON DELETE CASCADE,
    check_date DATE NOT NULL,
    serial_no VARCHAR(100) NOT NULL,
    dv_payroll_no VARCHAR(100),
    ors_burs_no VARCHAR(100),
    payee VARCHAR(255) NOT NULL,
    uacs_object_code VARCHAR(100),
    nature_of_payment TEXT,
    amount NUMERIC(15, 2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW())
);

-- 1. Upgrade total calculation triggers to SECURITY DEFINER (INSERT-only)
CREATE OR REPLACE FUNCTION update_pr_total_amount()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE purchase_requests
    SET total_amount = (
        SELECT COALESCE(SUM(quantity * unit_cost), 0.00)
        FROM purchase_request_items
        WHERE purchase_request_id = NEW.purchase_request_id
    ), updated_at = NOW()
    WHERE id = NEW.purchase_request_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_pr_items_total ON purchase_request_items;
CREATE TRIGGER trg_pr_items_total AFTER INSERT ON purchase_request_items
FOR EACH ROW EXECUTE FUNCTION update_pr_total_amount();

CREATE OR REPLACE FUNCTION update_po_total_amount()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE purchase_orders
    SET total_amount = (
        SELECT COALESCE(SUM(quantity * unit_cost), 0.00)
        FROM purchase_order_items
        WHERE purchase_order_id = NEW.purchase_order_id
    ), updated_at = NOW()
    WHERE id = NEW.purchase_order_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_po_items_total ON purchase_order_items;
CREATE TRIGGER trg_po_items_total AFTER INSERT ON purchase_order_items
FOR EACH ROW EXECUTE FUNCTION update_po_total_amount();

CREATE OR REPLACE FUNCTION update_dv_total_amount()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE disbursement_vouchers
    SET amount_due = (
        SELECT COALESCE(SUM(amount), 0.00)
        FROM dv_particulars
        WHERE disbursement_voucher_id = NEW.disbursement_voucher_id
    ), updated_at = NOW()
    WHERE id = NEW.disbursement_voucher_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_dv_particulars_total ON dv_particulars;
CREATE TRIGGER trg_dv_particulars_total AFTER INSERT ON dv_particulars
FOR EACH ROW EXECUTE FUNCTION update_dv_total_amount();

CREATE OR REPLACE FUNCTION update_jev_totals()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE journal_entry_vouchers
    SET total_debit = (
        SELECT COALESCE(SUM(debit), 0.00)
        FROM jev_accounting_entries
        WHERE journal_entry_voucher_id = NEW.journal_entry_voucher_id
    ), total_credit = (
        SELECT COALESCE(SUM(credit), 0.00)
        FROM jev_accounting_entries
        WHERE journal_entry_voucher_id = NEW.journal_entry_voucher_id
    ), updated_at = NOW()
    WHERE id = NEW.journal_entry_voucher_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_jev_entries_total ON jev_accounting_entries;
CREATE TRIGGER trg_jev_entries_total AFTER INSERT ON jev_accounting_entries
FOR EACH ROW EXECUTE FUNCTION update_jev_totals();

-- 2. Block all direct UPDATE and DELETE via PostgreSQL Triggers + Role Revoke
CREATE OR REPLACE FUNCTION enforce_parent_immutability()
RETURNS TRIGGER
SET search_path = public
AS $$
BEGIN
    IF TG_OP = 'DELETE' THEN
        RAISE EXCEPTION 'IMMUTABILITY VIOLATION: Committed accounting records in "%" cannot be deleted.', TG_TABLE_NAME;
    END IF;
    IF TG_OP = 'UPDATE' AND pg_trigger_depth() <= 1 THEN
        RAISE EXCEPTION 'IMMUTABILITY VIOLATION: Committed accounting records in "%" cannot be modified once inserted.', TG_TABLE_NAME;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION enforce_line_item_immutability()
RETURNS TRIGGER
SET search_path = public
AS $$
BEGIN
    RAISE EXCEPTION 'IMMUTABILITY VIOLATION: Committed records in "%" cannot be edited or deleted once inserted.', TG_TABLE_NAME;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
    tbl text;
    parent_tables text[] := ARRAY[
        'purchase_requests', 'purchase_orders', 'disbursement_vouchers',
        'journal_entry_vouchers', 'general_ledgers', 'subsidiary_ledgers',
        'stock_cards', 'supplies_ledger_cards', 'liquidation_reports',
        'report_of_checks_issued'
    ];
    child_tables text[] := ARRAY[
        'purchase_request_items', 'purchase_order_items', 'dv_particulars',
        'dv_accounting_entries', 'jev_accounting_entries', 'general_ledger_entries',
        'subsidiary_ledger_entries', 'stock_card_entries', 'supplies_ledger_card_entries',
        'liquidation_particulars', 'report_of_checks_issued_entries', 'audit_logs'
    ];
BEGIN
    FOREACH tbl IN ARRAY parent_tables LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_immutable_%I ON %I;', tbl, tbl);
        EXECUTE format('CREATE TRIGGER trg_immutable_%I BEFORE UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION enforce_parent_immutability();', tbl, tbl);
        EXECUTE format('REVOKE UPDATE, DELETE ON TABLE %I FROM anon, authenticated;', tbl);
    END LOOP;

    FOREACH tbl IN ARRAY child_tables LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_immutable_%I ON %I;', tbl, tbl);
        EXECUTE format('CREATE TRIGGER trg_immutable_%I BEFORE UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION enforce_line_item_immutability();', tbl, tbl);
        EXECUTE format('REVOKE UPDATE, DELETE ON TABLE %I FROM anon, authenticated;', tbl);
    END LOOP;
END;
$$;

-- 3. Enable RLS & Replace ALL Legacy Policies with Append-Only (SELECT + INSERT ONLY)
DO $$
DECLARE
    tbl text;
    pol record;
    tables text[] := ARRAY[
        'suppliers', 'inventory_items', 'purchase_requests', 'purchase_request_items',
        'purchase_orders', 'purchase_order_items', 'disbursement_vouchers', 'dv_particulars',
        'dv_accounting_entries', 'journal_entry_vouchers', 'jev_accounting_entries',
        'general_ledgers', 'general_ledger_entries', 'subsidiary_ledgers', 'subsidiary_ledger_entries',
        'stock_cards', 'stock_card_entries', 'supplies_ledger_cards', 'supplies_ledger_card_entries',
        'liquidation_reports', 'liquidation_particulars', 'report_of_checks_issued',
        'report_of_checks_issued_entries', 'audit_logs'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY;', tbl);
        FOR pol IN
            SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = tbl
        LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON %I;', pol.policyname, tbl);
        END LOOP;
        EXECUTE format('CREATE POLICY "Allow immutable read" ON %I FOR SELECT USING (true);', tbl);
        EXECUTE format('CREATE POLICY "Allow append-only insert" ON %I FOR INSERT WITH CHECK (true);', tbl);
    END LOOP;
END;
$$;

-- 4. Enable RLS on user_accounts (register, login verification, and login timestamp update; delete blocked)
ALTER TABLE user_accounts ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE
    pol record;
BEGIN
    FOR pol IN
        SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_accounts'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON user_accounts;', pol.policyname);
    END LOOP;
END;
$$;
CREATE POLICY "Allow user account read" ON user_accounts FOR SELECT USING (true);
CREATE POLICY "Allow user account register" ON user_accounts FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow user account login update" ON user_accounts FOR UPDATE USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON TABLE user_accounts TO anon, authenticated;
REVOKE DELETE ON TABLE user_accounts FROM anon, authenticated;
`;

export const SUPABASE_USER_ACCOUNTS_SQL = `-- =====================================================================
-- PHILLEDGER USER ACCOUNTS TABLE (NO EMAIL VERIFICATION REQUIRED)
-- Paste & run this in Supabase SQL Editor if your GAM tables already exist.
-- New users sign in immediately upon registration with email + password.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS user_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    designation VARCHAR(150),
    role VARCHAR(50) NOT NULL DEFAULT 'ACCOUNTING_STAFF',
    password_hash TEXT NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
    last_login_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_user_accounts_email_lower ON user_accounts (LOWER(email));

CREATE OR REPLACE FUNCTION normalize_user_account_email()
RETURNS TRIGGER
SET search_path = public
AS $$
BEGIN
    NEW.email := LOWER(TRIM(NEW.email));
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_normalize_user_account_email ON user_accounts;
CREATE TRIGGER trg_normalize_user_account_email
BEFORE INSERT OR UPDATE ON user_accounts
FOR EACH ROW EXECUTE FUNCTION normalize_user_account_email();

ALTER TABLE user_accounts ENABLE ROW LEVEL SECURITY;
DO $$
DECLARE
    pol record;
BEGIN
    FOR pol IN
        SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'user_accounts'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON user_accounts;', pol.policyname);
    END LOOP;
END;
$$;
CREATE POLICY "Allow user account read" ON user_accounts FOR SELECT USING (true);
CREATE POLICY "Allow user account register" ON user_accounts FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow user account login update" ON user_accounts FOR UPDATE USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE ON TABLE user_accounts TO anon, authenticated;
REVOKE DELETE ON TABLE user_accounts FROM anon, authenticated;
`;


