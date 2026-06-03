-- Add nullable category_id to options
ALTER TABLE `options` ADD COLUMN `category_id` INTEGER NULL;

-- Backfill options.category_id from linked question
UPDATE `options` o
INNER JOIN `questions` q ON q.`id` = o.`question_id`
SET o.`category_id` = q.`category_id`
WHERE o.`category_id` IS NULL;

-- Make category_id required after backfill
ALTER TABLE `options` MODIFY `category_id` INTEGER NOT NULL;

-- Add index and FK on options.category_id
CREATE INDEX `options_category_id_idx` ON `options`(`category_id`);
ALTER TABLE `options` ADD CONSTRAINT `options_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Remove old question->category relation
ALTER TABLE `questions` DROP FOREIGN KEY `questions_category_id_fkey`;
DROP INDEX `questions_category_id_idx` ON `questions`;
ALTER TABLE `questions` DROP COLUMN `category_id`;
