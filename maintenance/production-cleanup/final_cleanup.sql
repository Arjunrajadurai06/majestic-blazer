-- MAJESTIC BLAZER — FINAL SAFETY-VALIDATED TRANSACTIONAL CLEANUP SQL
-- Generated: 2026-12-25
-- Mandatory exclusions: users.id IN (1, 22, 242), orders.id = 595, payments.id = 347
-- Pre-cleanup backup: C:\Users\arjun\OneDrive\Desktop\Aju's Things\Majestic_Blazers\backups\majestic_blazer_prod_2026-12-25_214043.dump

BEGIN;

-- Concurrency protection: block concurrent writes across all target tables during validation & deletion
LOCK TABLE
  invoices,
  order_items,
  payments,
  orders,
  addresses,
  users,
  contact_enquiries,
  email_logs,
  coupons,
  auth_handoff_codes
IN SHARE ROW EXCLUSIVE MODE;

DO $$
DECLARE
  v_users_ids int[] := ARRAY[
    2,3,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,23,24,25,26,27,
    30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,
    51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,68,69,70,71,72,73,74,75,
    76,77,78,79,80,81,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,
    100,101,102,103,104,105,106,107,108,109,111,112,113,114,115,116,117,118,
    119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,
    137,138,139,140,141,142,143,144,147,153,157,158,159,160,164,165,169,170,
    174,178,179,182,186,187,188,212,213,214,215,216,217,218,219,220,221,222,
    223,224,225,226,227,228,229,230,231,232,233,234,235,236,237,238,239,240,
    241,243,244,245,246,247,249,251,252,253,254,255,256,257,258,259,260,261,
    262,263,264,265,266,267,268,269,270,271,272,273,274,275,276,277,278,279,
    280,281,282,283,284,285,286,287,288,289,291,292,293,294,297,298,299,300,
    302,303,304,305,306,308,309,310,311,312,313,314,315,316,317,318,340,341,
    342,343,344,345,347,349
  ];
  v_addr_ids int[] := ARRAY[
    1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,29,30,31,32,33,34,35,36,
    37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,
    61,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,
    86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,116,118,119,120,
    121,122
  ];
  v_order_ids int[] := ARRAY[
    293,294,295,296,297,298,299,300,301,302,303,304,305,306,307,308,309,310,
    311,312,313,314,315,316,317,318,319,320,321,322,323,324,325,326,327,328,
    329,330,331,332,333,334,335,336,337,338,345,346,347,348,351,352,353,354,
    355,356,357,358,359,360,363,367,370,371,372,373,374,375,376,377,378,379,
    380,381,382,383,384,385,386,387,388,389,390,393,416,417,418,419,420,421,
    422,423,424,425,426,458,459,460,461,462,463,464,465,466,467,468,494,495,
    496,497,498,499,500,501,502,503,504,555,556,557,558,559,560,561,562,563,
    564,565,576,577,578,579,580,581,582,583,584,585,586,587,588,590,591,592,
    593,594,596,597,676,681,683
  ];
  v_oi_ids int[] := ARRAY[
    246,247,248,249,250,251,252,253,254,255,256,257,258,259,260,261,262,263,
    264,265,266,267,268,269,270,271,272,273,274,275,276,277,278,279,280,281,
    488,489,490,491,492,494,495,581,587
  ];
  v_pay_ids int[] := ARRAY[
    155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,
    173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,
    191,192,193,194,195,196,197,198,199,200,201,202,203,204,205,206,207,208,
    209,210,211,212,213,214,215,216,229,230,255,256,257,277,278,281,287,291,
    321,322,325,329,330,331,332,333,334,335,336,337,338,339,340,341,342,343,
    344,346,348,395,401
  ];
  v_inv_ids int[] := ARRAY[
    296,297,298,299,300,301,302,303,304,305,306,307,308,309,310,311,312,313,
    314,315,316,317,318,319,320,321,322,323,324,325,326,345,346,347,348,349,
    350,351,352,353,360,361,362,363,364,365,366,367,368,369,370,371,372,373,
    374,375,376,377,378,379,380,381,382,383,384,385,386,407,408,409,410,411,
    412,413,414,415,445,446,447,448,449,450,451,452,453,477,478,479,480,481,
    482,483,484,485,534,535,536,537,538,539,540,541,542,551,552,553,554,555,
    557,558,559,638
  ];
  v_enq_ids int[] := ARRAY[
    1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,
    26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50
  ];
  v_email_ids int[] := ARRAY[7,8,9,10,11,12,19,20,21,28];
  v_coupon_ids int[] := ARRAY[16];
  v_handoff_ids bigint[] := ARRAY[
    1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,
    31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,
    61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,
    91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,
    121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,
    151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177
  ];
  v_cnt int;
  v_cnt2 int;
BEGIN
  -- 1. Mandatory protected ID exclusion checks
  IF (1 = ANY(v_users_ids)) OR (22 = ANY(v_users_ids)) OR (242 = ANY(v_users_ids)) THEN
    RAISE EXCEPTION 'Protected user ID found in deletion list';
  END IF;
  IF 595 = ANY(v_order_ids) THEN
    RAISE EXCEPTION 'Protected order ID 595 found in deletion list';
  END IF;
  IF 347 = ANY(v_pay_ids) THEN
    RAISE EXCEPTION 'Protected payment ID 347 found in deletion list';
  END IF;

  -- 2. Strengthened relationship & classification assertions
  -- 2a. All 259 listed users still match confirmed demo classifications and role='customer'
  SELECT COUNT(*) INTO v_cnt FROM users
  WHERE id = ANY(v_users_ids)
    AND role = 'customer'
    AND (email LIKE '%@example.com' OR (email LIKE '%@majesticblazer.com' AND id <> 22) OR id BETWEEN 30 AND 50);
  IF v_cnt <> 259 THEN RAISE EXCEPTION 'User classification mismatch: expected 259, got %', v_cnt; END IF;

  -- 2b. All 151 listed orders belong to the listed 259 demo users
  SELECT COUNT(*) INTO v_cnt FROM orders WHERE id = ANY(v_order_ids) AND user_id = ANY(v_users_ids);
  IF v_cnt <> 151 THEN RAISE EXCEPTION 'Order ownership mismatch: expected 151, got %', v_cnt; END IF;

  -- 2c. All 45 listed order items belong to the listed 151 demo orders
  SELECT COUNT(*) INTO v_cnt FROM order_items WHERE id = ANY(v_oi_ids) AND order_id = ANY(v_order_ids);
  IF v_cnt <> 45 THEN RAISE EXCEPTION 'Order item parent mismatch: expected 45, got %', v_cnt; END IF;

  -- 2d. All 72 linked payments belong to listed demo orders AND all 23 orphan payments belong to listed demo users
  SELECT COUNT(*) INTO v_cnt FROM payments WHERE id = ANY(v_pay_ids) AND order_id = ANY(v_order_ids);
  IF v_cnt <> 72 THEN RAISE EXCEPTION 'Linked payment mismatch: expected 72, got %', v_cnt; END IF;
  SELECT COUNT(*) INTO v_cnt2 FROM payments WHERE id = ANY(v_pay_ids) AND order_id IS NULL AND user_id = ANY(v_users_ids);
  IF v_cnt2 <> 23 THEN RAISE EXCEPTION 'Orphan payment mismatch: expected 23, got %', v_cnt2; END IF;
  IF (v_cnt + v_cnt2) <> 95 THEN RAISE EXCEPTION 'Total payment mismatch: expected 95, got %', (v_cnt + v_cnt2); END IF;

  -- 2e. All 112 listed invoices belong to the listed 151 demo orders
  SELECT COUNT(*) INTO v_cnt FROM invoices WHERE id = ANY(v_inv_ids) AND order_id = ANY(v_order_ids);
  IF v_cnt <> 112 THEN RAISE EXCEPTION 'Invoice order mismatch: expected 112, got %', v_cnt; END IF;

  -- 2f. All 98 listed addresses belong to the listed 259 demo users
  SELECT COUNT(*) INTO v_cnt FROM addresses WHERE id = ANY(v_addr_ids) AND user_id = ANY(v_users_ids);
  IF v_cnt <> 98 THEN RAISE EXCEPTION 'Address ownership mismatch: expected 98, got %', v_cnt; END IF;

  -- 2g. No non-demo orders reference the proposed addresses
  SELECT COUNT(*) INTO v_cnt FROM orders WHERE address_id = ANY(v_addr_ids) AND NOT (id = ANY(v_order_ids));
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'Found % non-demo orders referencing target addresses', v_cnt; END IF;

  -- 2h. Standalone table & handoff assertions (with strict contact_enquiries classification check)
  SELECT COUNT(*) INTO v_cnt FROM contact_enquiries
  WHERE id = ANY(v_enq_ids)
    AND (
      (name = 'VIP Customer' AND email = 'vip@client.com')
      OR (name = 'Regression Patron' AND email = 'patron.audit@majesticblazer.com')
      OR (id IN (17, 18, 19) AND email IN ('siddharth.menon@hospital.org', 'vikram.aditya@techcorp.in', 'karthik.raja@designhouse.com'))
    );
  IF v_cnt <> 50 THEN RAISE EXCEPTION 'Contact enquiry classification mismatch: expected 50, got %', v_cnt; END IF;

  SELECT COUNT(*) INTO v_cnt FROM email_logs WHERE id = ANY(v_email_ids) AND recipient_email LIKE '%@example.com';
  IF v_cnt <> 10 THEN RAISE EXCEPTION 'Expected 10 @example.com email_logs, got %', v_cnt; END IF;

  SELECT COUNT(*) INTO v_cnt FROM coupons WHERE id = ANY(v_coupon_ids) AND code = 'TESTCOUPON';
  IF v_cnt <> 1 THEN RAISE EXCEPTION 'Expected 1 TESTCOUPON, got %', v_cnt; END IF;

  SELECT COUNT(*) INTO v_cnt FROM auth_handoff_codes WHERE id = ANY(v_handoff_ids) AND expires_at < NOW() - INTERVAL '24 hours';
  IF v_cnt <> 177 THEN RAISE EXCEPTION 'Expected 177 expired (>24h) handoff codes, got %', v_cnt; END IF;
  SELECT COUNT(*) INTO v_cnt FROM auth_handoff_codes WHERE expires_at >= NOW();
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'Found % active handoff codes', v_cnt; END IF;

  -- 3. Safe FK-ordered deletions
  DELETE FROM invoices WHERE id = ANY(v_inv_ids);
  DELETE FROM order_items WHERE id = ANY(v_oi_ids);
  DELETE FROM payments WHERE id = ANY(v_pay_ids);
  DELETE FROM orders WHERE id = ANY(v_order_ids);
  DELETE FROM addresses WHERE id = ANY(v_addr_ids);
  DELETE FROM users WHERE id = ANY(v_users_ids);
  DELETE FROM contact_enquiries WHERE id = ANY(v_enq_ids);
  DELETE FROM email_logs WHERE id = ANY(v_email_ids);
  DELETE FROM coupons WHERE id = ANY(v_coupon_ids) AND code = 'TESTCOUPON';
  DELETE FROM auth_handoff_codes WHERE id = ANY(v_handoff_ids);

  -- 4. Post-delete assertions
  SELECT COUNT(*) INTO v_cnt FROM users;
  IF v_cnt <> 21 THEN RAISE EXCEPTION 'Post-check failed: expected 21 users, got %', v_cnt; END IF;
  SELECT COUNT(*) INTO v_cnt FROM users WHERE id IN (1, 22, 242);
  IF v_cnt <> 3 THEN RAISE EXCEPTION 'Post-check failed: protected user missing'; END IF;
  SELECT COUNT(*) INTO v_cnt FROM orders;
  IF v_cnt <> 62 THEN RAISE EXCEPTION 'Post-check failed: expected 62 orders, got %', v_cnt; END IF;
  SELECT COUNT(*) INTO v_cnt FROM orders WHERE id = 595;
  IF v_cnt <> 1 THEN RAISE EXCEPTION 'Post-check failed: protected order 595 missing'; END IF;
  SELECT COUNT(*) INTO v_cnt FROM payments;
  IF v_cnt <> 46 THEN RAISE EXCEPTION 'Post-check failed: expected 46 payments, got %', v_cnt; END IF;
  SELECT COUNT(*) INTO v_cnt FROM payments WHERE id = 347;
  IF v_cnt <> 1 THEN RAISE EXCEPTION 'Post-check failed: protected payment 347 missing'; END IF;
  SELECT COUNT(*) INTO v_cnt FROM invoices;
  IF v_cnt <> 122 THEN RAISE EXCEPTION 'Post-check failed: expected 122 invoices, got %', v_cnt; END IF;
  SELECT COUNT(*) INTO v_cnt FROM addresses;
  IF v_cnt <> 11 THEN RAISE EXCEPTION 'Post-check failed: expected 11 addresses, got %', v_cnt; END IF;
  SELECT COUNT(*) INTO v_cnt FROM order_items;
  IF v_cnt <> 72 THEN RAISE EXCEPTION 'Post-check failed: expected 72 order_items, got %', v_cnt; END IF;
  SELECT COUNT(*) INTO v_cnt FROM contact_enquiries;
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'Post-check failed: expected 0 contact_enquiries, got %', v_cnt; END IF;
  SELECT COUNT(*) INTO v_cnt FROM email_logs;
  IF v_cnt <> 5 THEN RAISE EXCEPTION 'Post-check failed: expected 5 email_logs, got %', v_cnt; END IF;
  SELECT COUNT(*) INTO v_cnt FROM coupons;
  IF v_cnt <> 8 THEN RAISE EXCEPTION 'Post-check failed: expected 8 coupons, got %', v_cnt; END IF;
  SELECT COUNT(*) INTO v_cnt FROM auth_handoff_codes;
  IF v_cnt <> 0 THEN RAISE EXCEPTION 'Post-check failed: expected 0 auth_handoff_codes, got %', v_cnt; END IF;
  SELECT COUNT(*) INTO v_cnt FROM audit_logs;
  IF v_cnt <> 220 THEN RAISE EXCEPTION 'Post-check failed: expected 220 audit_logs, got %', v_cnt; END IF;
END $$;

COMMIT;
