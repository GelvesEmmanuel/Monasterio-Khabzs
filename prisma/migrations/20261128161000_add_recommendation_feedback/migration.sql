CREATE TABLE `recommendation_feedbacks` (
    `id` VARCHAR(191) NOT NULL,
    `recommendation_id` VARCHAR(191) NOT NULL,
    `session_id` VARCHAR(191) NOT NULL,
    `alignment_choice` ENUM('VERY_ALIGNED', 'SOMEWHAT_ALIGNED', 'LOW_ALIGNMENT', 'NOT_ALIGNED') NOT NULL,
    `alignment_score` INTEGER NOT NULL,
    `reason_tag` VARCHAR(100) NULL,
    `comment` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `recommendation_feedbacks_recommendation_id_key`(`recommendation_id`),
    UNIQUE INDEX `recommendation_feedbacks_session_id_key`(`session_id`),
    INDEX `recommendation_feedbacks_alignment_choice_idx`(`alignment_choice`),
    INDEX `recommendation_feedbacks_alignment_score_idx`(`alignment_score`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `recommendation_feedbacks`
    ADD CONSTRAINT `recommendation_feedbacks_recommendation_id_fkey`
    FOREIGN KEY (`recommendation_id`) REFERENCES `recommendations`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `recommendation_feedbacks`
    ADD CONSTRAINT `recommendation_feedbacks_session_id_fkey`
    FOREIGN KEY (`session_id`) REFERENCES `sessions`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;
