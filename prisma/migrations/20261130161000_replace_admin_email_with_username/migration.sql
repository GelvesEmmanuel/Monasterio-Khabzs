-- Support databases where the column was changed manually or still uses email.
SET @rename_sql = (
    SELECT IF(COUNT(*) = 1,
        'ALTER TABLE `Admin` CHANGE COLUMN `email` `username` VARCHAR(191) NOT NULL',
        'SELECT 1')
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'Admin'
      AND COLUMN_NAME = 'email'
);
PREPARE rename_statement FROM @rename_sql;
EXECUTE rename_statement;
DEALLOCATE PREPARE rename_statement;

SET @drop_index_sql = (
    SELECT IF(COUNT(*) = 1,
        'ALTER TABLE `Admin` DROP INDEX `Admin_email_key`',
        'SELECT 1')
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'Admin'
      AND INDEX_NAME = 'Admin_email_key'
);
PREPARE drop_index_statement FROM @drop_index_sql;
EXECUTE drop_index_statement;
DEALLOCATE PREPARE drop_index_statement;

SET @add_index_sql = (
    SELECT IF(COUNT(*) = 0,
        'ALTER TABLE `Admin` ADD UNIQUE INDEX `Admin_username_key`(`username`)',
        'SELECT 1')
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'Admin'
      AND INDEX_NAME = 'Admin_username_key'
);
PREPARE add_index_statement FROM @add_index_sql;
EXECUTE add_index_statement;
DEALLOCATE PREPARE add_index_statement;
