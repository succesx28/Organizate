-- CreateTable
CREATE TABLE `user` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(120) NOT NULL,
    `email` VARCHAR(254) NOT NULL,
    `email_verified` BOOLEAN NOT NULL DEFAULT false,
    `image` VARCHAR(500) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `user_email_key`(`email`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `session` (
    `id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `token` VARCHAR(255) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `ip_address` VARCHAR(64) NULL,
    `user_agent` VARCHAR(500) NULL,
    `active_law_firm_id` CHAR(36) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `session_token_key`(`token`),
    INDEX `session_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `account` (
    `id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `account_id` VARCHAR(255) NOT NULL,
    `provider_id` VARCHAR(64) NOT NULL,
    `access_token` TEXT NULL,
    `refresh_token` TEXT NULL,
    `id_token` TEXT NULL,
    `access_token_expires_at` DATETIME(3) NULL,
    `refresh_token_expires_at` DATETIME(3) NULL,
    `scope` VARCHAR(500) NULL,
    `password` VARCHAR(255) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `account_user_id_idx`(`user_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `verification` (
    `id` CHAR(36) NOT NULL,
    `identifier` VARCHAR(255) NOT NULL,
    `value` TEXT NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `verification_identifier_idx`(`identifier`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `rate_limit` (
    `id` CHAR(36) NOT NULL,
    `key` VARCHAR(255) NOT NULL,
    `count` INTEGER NOT NULL,
    `last_request` BIGINT NOT NULL,

    UNIQUE INDEX `rate_limit_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `law_firm` (
    `id` CHAR(36) NOT NULL,
    `name` VARCHAR(160) NOT NULL,
    `time_zone` VARCHAR(64) NOT NULL DEFAULT 'America/Lima',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `law_firm_member` (
    `id` CHAR(36) NOT NULL,
    `law_firm_id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NOT NULL,
    `role` ENUM('admin', 'lawyer', 'assistant', 'read_only') NOT NULL,
    `status` ENUM('invited', 'active', 'disabled') NOT NULL DEFAULT 'active',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `law_firm_member_user_id_idx`(`user_id`),
    UNIQUE INDEX `law_firm_member_law_firm_id_user_id_key`(`law_firm_id`, `user_id`),
    UNIQUE INDEX `law_firm_member_id_law_firm_id_key`(`id`, `law_firm_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `member_permission_override` (
    `id` CHAR(36) NOT NULL,
    `law_firm_id` CHAR(36) NOT NULL,
    `member_id` CHAR(36) NOT NULL,
    `permission` VARCHAR(64) NOT NULL,
    `granted` BOOLEAN NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `member_permission_override_law_firm_id_idx`(`law_firm_id`),
    UNIQUE INDEX `member_permission_override_member_id_permission_key`(`member_id`, `permission`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `person` (
    `id` CHAR(36) NOT NULL,
    `law_firm_id` CHAR(36) NOT NULL,
    `first_name` VARCHAR(120) NOT NULL,
    `last_name` VARCHAR(120) NOT NULL,
    `second_last_name` VARCHAR(120) NULL,
    `search_name` VARCHAR(380) NOT NULL,
    `document_type` ENUM('dni', 'ce', 'passport', 'other') NOT NULL,
    `document_number_ciphertext` TEXT NOT NULL,
    `document_number_lookup_hash` CHAR(64) NOT NULL,
    `document_number_suffix` VARCHAR(2) NOT NULL,
    `birth_date_ciphertext` TEXT NULL,
    `document_issue_date_ciphertext` TEXT NULL,
    `address_ciphertext` TEXT NULL,
    `phone_ciphertext` TEXT NULL,
    `email_ciphertext` TEXT NULL,
    `notes` TEXT NULL,
    `created_by_user_id` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `archived_at` DATETIME(3) NULL,

    INDEX `person_law_firm_id_last_name_first_name_idx`(`law_firm_id`, `last_name`, `first_name`),
    INDEX `person_law_firm_id_search_name_idx`(`law_firm_id`, `search_name`),
    INDEX `person_law_firm_id_archived_at_updated_at_idx`(`law_firm_id`, `archived_at`, `updated_at`),
    UNIQUE INDEX `person_id_law_firm_id_key`(`id`, `law_firm_id`),
    UNIQUE INDEX `person_law_firm_id_document_type_document_number_lookup_hash_key`(`law_firm_id`, `document_type`, `document_number_lookup_hash`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `legal_case` (
    `id` CHAR(36) NOT NULL,
    `law_firm_id` CHAR(36) NOT NULL,
    `case_number` VARCHAR(80) NOT NULL,
    `case_number_normalized` VARCHAR(80) NOT NULL,
    `judicial_district` VARCHAR(120) NULL,
    `court` VARCHAR(200) NULL,
    `specialty` VARCHAR(120) NULL,
    `subject` VARCHAR(200) NULL,
    `status` ENUM('active', 'monitoring', 'suspended', 'concluded', 'archived') NOT NULL DEFAULT 'active',
    `description` VARCHAR(500) NULL,
    `context` TEXT NULL,
    `started_on` DATE NULL,
    `created_by_user_id` CHAR(36) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `archived_at` DATETIME(3) NULL,

    INDEX `legal_case_law_firm_id_case_number_normalized_idx`(`law_firm_id`, `case_number_normalized`),
    INDEX `legal_case_law_firm_id_status_updated_at_idx`(`law_firm_id`, `status`, `updated_at`),
    UNIQUE INDEX `legal_case_id_law_firm_id_key`(`id`, `law_firm_id`),
    FULLTEXT INDEX `legal_case_case_number_subject_description_context_idx`(`case_number`, `subject`, `description`, `context`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `case_participant` (
    `id` CHAR(36) NOT NULL,
    `law_firm_id` CHAR(36) NOT NULL,
    `case_id` CHAR(36) NOT NULL,
    `person_id` CHAR(36) NOT NULL,
    `role` ENUM('plaintiff', 'defendant', 'complainant', 'reported_party', 'aggrieved', 'investigated', 'charged', 'accused', 'third_party', 'representative', 'other') NOT NULL,
    `notes` VARCHAR(1000) NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `case_participant_law_firm_id_person_id_idx`(`law_firm_id`, `person_id`),
    UNIQUE INDEX `case_participant_case_id_person_id_role_key`(`case_id`, `person_id`, `role`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `document` (
    `id` CHAR(36) NOT NULL,
    `law_firm_id` CHAR(36) NOT NULL,
    `case_id` CHAR(36) NULL,
    `person_id` CHAR(36) NULL,
    `uploaded_by_user_id` CHAR(36) NOT NULL,
    `name` VARCHAR(200) NOT NULL,
    `kind` ENUM('identity_document', 'lawsuit', 'criminal_complaint', 'resolution', 'notification', 'contract', 'brief', 'other') NOT NULL,
    `description` VARCHAR(1000) NULL,
    `document_date` DATE NULL,
    `storage_key` VARCHAR(200) NOT NULL,
    `mime_type` VARCHAR(100) NOT NULL,
    `size_bytes` INTEGER NOT NULL,
    `checksum_sha256` CHAR(64) NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,
    `deleted_at` DATETIME(3) NULL,

    UNIQUE INDEX `document_storage_key_key`(`storage_key`),
    INDEX `document_law_firm_id_deleted_at_created_at_idx`(`law_firm_id`, `deleted_at`, `created_at`),
    INDEX `document_law_firm_id_case_id_idx`(`law_firm_id`, `case_id`),
    INDEX `document_law_firm_id_person_id_idx`(`law_firm_id`, `person_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `tag` (
    `id` CHAR(36) NOT NULL,
    `law_firm_id` CHAR(36) NOT NULL,
    `name` VARCHAR(60) NOT NULL,
    `color` VARCHAR(20) NOT NULL DEFAULT 'gray',
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `tag_law_firm_id_name_key`(`law_firm_id`, `name`),
    UNIQUE INDEX `tag_id_law_firm_id_key`(`id`, `law_firm_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `person_tag` (
    `person_id` CHAR(36) NOT NULL,
    `tag_id` CHAR(36) NOT NULL,
    `law_firm_id` CHAR(36) NOT NULL,

    INDEX `person_tag_law_firm_id_tag_id_idx`(`law_firm_id`, `tag_id`),
    PRIMARY KEY (`person_id`, `tag_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `case_tag` (
    `case_id` CHAR(36) NOT NULL,
    `tag_id` CHAR(36) NOT NULL,
    `law_firm_id` CHAR(36) NOT NULL,

    INDEX `case_tag_law_firm_id_tag_id_idx`(`law_firm_id`, `tag_id`),
    PRIMARY KEY (`case_id`, `tag_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_log` (
    `id` CHAR(36) NOT NULL,
    `law_firm_id` CHAR(36) NOT NULL,
    `user_id` CHAR(36) NULL,
    `action` VARCHAR(64) NOT NULL,
    `entity_type` VARCHAR(32) NOT NULL,
    `entity_id` CHAR(36) NULL,
    `metadata` JSON NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_log_law_firm_id_created_at_idx`(`law_firm_id`, `created_at`),
    INDEX `audit_log_law_firm_id_entity_type_entity_id_idx`(`law_firm_id`, `entity_type`, `entity_id`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `session` ADD CONSTRAINT `session_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `account` ADD CONSTRAINT `account_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `law_firm_member` ADD CONSTRAINT `law_firm_member_law_firm_id_fkey` FOREIGN KEY (`law_firm_id`) REFERENCES `law_firm`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `law_firm_member` ADD CONSTRAINT `law_firm_member_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `member_permission_override` ADD CONSTRAINT `member_permission_override_member_id_law_firm_id_fkey` FOREIGN KEY (`member_id`, `law_firm_id`) REFERENCES `law_firm_member`(`id`, `law_firm_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `person` ADD CONSTRAINT `person_law_firm_id_fkey` FOREIGN KEY (`law_firm_id`) REFERENCES `law_firm`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `legal_case` ADD CONSTRAINT `legal_case_law_firm_id_fkey` FOREIGN KEY (`law_firm_id`) REFERENCES `law_firm`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `case_participant` ADD CONSTRAINT `case_participant_case_id_law_firm_id_fkey` FOREIGN KEY (`case_id`, `law_firm_id`) REFERENCES `legal_case`(`id`, `law_firm_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `case_participant` ADD CONSTRAINT `case_participant_person_id_law_firm_id_fkey` FOREIGN KEY (`person_id`, `law_firm_id`) REFERENCES `person`(`id`, `law_firm_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `document` ADD CONSTRAINT `document_law_firm_id_fkey` FOREIGN KEY (`law_firm_id`) REFERENCES `law_firm`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `document` ADD CONSTRAINT `document_case_id_law_firm_id_fkey` FOREIGN KEY (`case_id`, `law_firm_id`) REFERENCES `legal_case`(`id`, `law_firm_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `document` ADD CONSTRAINT `document_person_id_law_firm_id_fkey` FOREIGN KEY (`person_id`, `law_firm_id`) REFERENCES `person`(`id`, `law_firm_id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `tag` ADD CONSTRAINT `tag_law_firm_id_fkey` FOREIGN KEY (`law_firm_id`) REFERENCES `law_firm`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `person_tag` ADD CONSTRAINT `person_tag_person_id_law_firm_id_fkey` FOREIGN KEY (`person_id`, `law_firm_id`) REFERENCES `person`(`id`, `law_firm_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `person_tag` ADD CONSTRAINT `person_tag_tag_id_law_firm_id_fkey` FOREIGN KEY (`tag_id`, `law_firm_id`) REFERENCES `tag`(`id`, `law_firm_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `case_tag` ADD CONSTRAINT `case_tag_case_id_law_firm_id_fkey` FOREIGN KEY (`case_id`, `law_firm_id`) REFERENCES `legal_case`(`id`, `law_firm_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `case_tag` ADD CONSTRAINT `case_tag_tag_id_law_firm_id_fkey` FOREIGN KEY (`tag_id`, `law_firm_id`) REFERENCES `tag`(`id`, `law_firm_id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_log` ADD CONSTRAINT `audit_log_law_firm_id_fkey` FOREIGN KEY (`law_firm_id`) REFERENCES `law_firm`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

