-- AlterTable
ALTER TABLE `recommendations` ADD COLUMN `user_comment` TEXT NULL,
    ADD COLUMN `user_rating` INTEGER NULL;
