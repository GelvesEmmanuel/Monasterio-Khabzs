-- DropForeignKey
ALTER TABLE `recommendations` DROP FOREIGN KEY `recommendations_category_id_fkey`;

-- DropForeignKey
ALTER TABLE `recommendations` DROP FOREIGN KEY `recommendations_session_id_fkey`;

-- DropForeignKey
ALTER TABLE `recommendations` DROP FOREIGN KEY `recommendations_spiritual_plan_id_fkey`;

-- DropIndex
DROP INDEX `recommendations_category_id_fkey` ON `recommendations`;

-- DropIndex
DROP INDEX `recommendations_spiritual_plan_id_fkey` ON `recommendations`;

-- AddForeignKey
ALTER TABLE `recommendations` ADD CONSTRAINT `recommendations_session_id_fkey` FOREIGN KEY (`session_id`) REFERENCES `sessions`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recommendations` ADD CONSTRAINT `recommendations_category_id_fkey` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `recommendations` ADD CONSTRAINT `recommendations_spiritual_plan_id_fkey` FOREIGN KEY (`spiritual_plan_id`) REFERENCES `spiritual_plans`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
