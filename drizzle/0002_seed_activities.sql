-- Default task list (editable by admins afterwards). Ids match the live Firebase app.
INSERT INTO "activities" ("id", "name", "group", "kind", "points", "order") VALUES
  ('morning-aarti', 'Morning Aarti', 'aarti', 'main', 10, 1),
  ('evening-aarti', 'Evening Aarti', 'aarti', 'main', 10, 2),
  ('mansi-1', '1st Mansi', 'mansi', 'main', 10, 3),
  ('mansi-2', '2nd Mansi', 'mansi', 'main', 10, 4),
  ('mansi-3', '3rd Mansi', 'mansi', 'main', 10, 5),
  ('vachnamrut-vanchan', 'Vachnamrut Vanchan', 'vanchan', 'main', 10, 6),
  ('swamini-vato-vanchan', 'Swamini Vato Nu Vanchan', 'vanchan', 'main', 10, 7),
  ('nitya-prerna-shravan', 'Nitya Prerna Shravan', 'vanchan', 'main', 10, 8),
  ('chesta', 'Chesta', 'pooja', 'main', 10, 9),
  ('pooja', 'Pooja', 'pooja', 'main', 10, 10),
  ('mangla-aarti', 'Mangla Aarti', 'aarti', 'bonus', 10, 11),
  ('rajbhog-aarti', 'Rajbhog Aarti', 'aarti', 'bonus', 10, 12),
  ('shayan-aarti', 'Shayan Aarti', 'aarti', 'bonus', 10, 13),
  ('mansi-4', '4th Mansi', 'mansi', 'bonus', 10, 14),
  ('mansi-5', '5th Mansi', 'mansi', 'bonus', 10, 15),
  ('bhajan', 'Bhajan', 'other', 'bonus', 10, 16),
  ('dhyan', 'Dhyan', 'other', 'bonus', 10, 17),
  ('seva', 'Seva', 'other', 'bonus', 10, 18),
  ('satsang-sabha', 'Satsang Sabha', 'other', 'bonus', 10, 19),
  ('niyam', 'Niyam', 'other', 'bonus', 10, 20)
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
INSERT INTO "app_config" ("id", "data") VALUES ('main', '{"achievementStages":[1000,5000,10000,20000,30000,40000]}'::jsonb)
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
-- Chaturmas texts now point at task ids instead of task names.
UPDATE "chaturmas_texts" SET "task_list_match" = CASE "task_list_match"
  WHEN 'Vachnamrut Vanchan' THEN 'vachnamrut-vanchan'
  WHEN 'Swamini Vato Nu Vanchan' THEN 'swamini-vato-vanchan'
  ELSE "task_list_match" END;
