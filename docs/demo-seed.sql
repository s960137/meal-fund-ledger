-- Fictional records for local demonstrations only. Run once after the migration.
INSERT INTO accounts (account_name, child_name, low_balance_threshold) VALUES
  ('小安', '小安家長', 500),
  ('小晴', '小晴家長', 500),
  ('宇辰', '宇辰家長', 500),
  ('樂樂', '樂樂家長', 500),
  ('棠棠', '棠棠家長', 500),
  ('珮珮', '珮珮家長', 500);

INSERT INTO transactions (account_id, transaction_date, type, amount, note) VALUES
  (1, '2026-12-01', 'topup', 1500, '家長加值'),
  (2, '2026-12-01', 'topup', 2000, '家長加值'),
  (3, '2026-12-01', 'topup', 1000, '家長加值'),
  (4, '2026-12-01', 'topup', 1500, '家長加值'),
  (5, '2026-12-01', 'topup', 1200, '家長加值'),
  (6, '2026-12-01', 'topup', 800, '家長加值'),
  (1, '2026-12-09', 'deduction', -100, '雞腿便當'),
  (2, '2026-12-09', 'deduction', -100, '雞腿便當'),
  (3, '2026-12-09', 'deduction', -100, '雞腿便當'),
  (4, '2026-12-09', 'deduction', -100, '雞腿便當'),
  (5, '2026-12-09', 'deduction', -100, '雞腿便當'),
  (6, '2026-12-09', 'deduction', -400, '午餐與晚餐');
