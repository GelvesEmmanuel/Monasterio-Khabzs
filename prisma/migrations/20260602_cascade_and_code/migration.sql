-- AlterTable: Add `code` column (nullable first to populate existing rows)
ALTER TABLE `recommendations` ADD COLUMN `code` VARCHAR(191) NULL;

-- Backfill existing rows with unique codes
UPDATE `recommendations` SET `code` = CONCAT('REC-', UPPER(SUBSTRING(MD5(RAND()), 1, 6)));

-- Make code NOT NULL and UNIQUE
ALTER TABLE `recommendations` MODIFY `code` VARCHAR(191) NOT NULL;
ALTER TABLE `recommendations` ADD UNIQUE INDEX `recommendations_code_key`(`code`);

-- Drop old RESTRICT foreign key on user_responses.option_id
ALTER TABLE `user_responses` DROP FOREIGN KEY `user_responses_option_id_fkey`;

-- Re-add with CASCADE
ALTER TABLE `user_responses` ADD CONSTRAINT `user_responses_option_id_fkey` FOREIGN KEY (`option_id`) REFERENCES `options`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
