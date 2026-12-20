UPDATE votes
SET choice = CASE choice WHEN 'A' THEN 'B' ELSE 'A' END
WHERE topicId IN (SELECT id FROM topics WHERE slug = 'classic-51' AND optionA = '右' AND optionB = '左');
--> statement-breakpoint
UPDATE topics SET optionA = '左', optionB = '右' WHERE slug = 'classic-51' AND optionA = '右' AND optionB = '左';
--> statement-breakpoint
UPDATE votes
SET choice = CASE choice WHEN 'A' THEN 'B' ELSE 'A' END
WHERE topicId IN (SELECT id FROM topics WHERE slug = 'classic-20' AND optionA = '関東風（長命寺）' AND optionB = '関西風（道明寺）');
--> statement-breakpoint
UPDATE topics SET optionA = '関西風（道明寺）', optionB = '関東風（長命寺）' WHERE slug = 'classic-20' AND optionA = '関東風（長命寺）' AND optionB = '関西風（道明寺）';
--> statement-breakpoint
UPDATE votes
SET choice = CASE choice WHEN 'A' THEN 'B' ELSE 'A' END
WHERE topicId IN (SELECT id FROM topics WHERE slug = 'classic-11' AND optionA = '夜' AND optionB = '朝');
--> statement-breakpoint
UPDATE topics SET optionA = '朝', optionB = '夜' WHERE slug = 'classic-11' AND optionA = '夜' AND optionB = '朝';
