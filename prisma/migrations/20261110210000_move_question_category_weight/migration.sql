ALTER TABLE `questions`
ADD COLUMN `category_id` INTEGER NULL,
ADD COLUMN `weight` DOUBLE NOT NULL DEFAULT 1.0;

UPDATE `questions` AS q
SET q.`category_id` = (
    SELECT o.`category_id`
    FROM `options` AS o
    WHERE o.`question_id` = q.`id`
    GROUP BY o.`category_id`
    ORDER BY COUNT(*) DESC, o.`category_id` ASC
    LIMIT 1
);

UPDATE `questions`
SET `category_id` = (SELECT MIN(`id`) FROM `categories`)
WHERE `category_id` IS NULL;

UPDATE `questions` AS q
JOIN (
    SELECT `question_id`, AVG(`weight`) AS average_weight
    FROM `options`
    GROUP BY `question_id`
) AS question_weights ON question_weights.`question_id` = q.`id`
SET q.`weight` = ROUND(LEAST(5.0, GREATEST(1.0, question_weights.average_weight)));

ALTER TABLE `questions`
MODIFY COLUMN `category_id` INTEGER NOT NULL,
ADD INDEX `questions_category_id_idx`(`category_id`),
ADD CONSTRAINT `questions_category_id_fkey`
    FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`)
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `options`
DROP FOREIGN KEY `options_category_id_fkey`,
DROP INDEX `options_category_id_idx`,
DROP COLUMN `category_id`,
DROP COLUMN `weight`;
