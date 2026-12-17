-- AlterTable
ALTER TABLE `categories` ADD COLUMN `type` ENUM('EXPENSE', 'INCOME') NOT NULL DEFAULT 'EXPENSE';

-- CreateTable
CREATE TABLE `incomes` (
    `id` VARCHAR(191) NOT NULL,
    `title` VARCHAR(150) NOT NULL,
    `description` TEXT NULL,
    `type` ENUM('SINGLE', 'INSTALLMENT', 'RECURRENT') NOT NULL,
    `totalAmount` INTEGER NOT NULL,
    `statusRecurrence` ENUM('ACTIVE', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
    `categoryId` VARCHAR(191) NOT NULL,
    `familyAccountId` VARCHAR(191) NOT NULL,
    `createdById` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `deletedAt` DATETIME(3) NULL,

    INDEX `incomes_familyAccountId_idx`(`familyAccountId`),
    INDEX `incomes_categoryId_idx`(`categoryId`),
    INDEX `incomes_createdById_idx`(`createdById`),
    INDEX `incomes_deletedAt_idx`(`deletedAt`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `income_items` (
    `id` VARCHAR(191) NOT NULL,
    `incomeId` VARCHAR(191) NOT NULL,
    `dueDate` DATE NOT NULL,
    `installmentNumber` INTEGER NOT NULL,
    `totalInstallments` INTEGER NOT NULL,
    `expectedAmount` INTEGER NOT NULL,
    `receivedAmount` INTEGER NULL,
    `receivedAt` DATETIME(3) NULL,
    `receivedById` VARCHAR(191) NULL,
    `status` ENUM('PENDING', 'RECEIVED') NOT NULL DEFAULT 'PENDING',
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `income_items_incomeId_idx`(`incomeId`),
    INDEX `income_items_dueDate_idx`(`dueDate`),
    INDEX `income_items_status_idx`(`status`),
    INDEX `income_items_receivedById_idx`(`receivedById`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `monthly_balance_configs` (
    `id` VARCHAR(191) NOT NULL,
    `familyAccountId` VARCHAR(191) NOT NULL,
    `year` INTEGER NOT NULL,
    `month` INTEGER NOT NULL,
    `openingBalance` INTEGER NOT NULL DEFAULT 0,
    `rolloverAction` ENUM('CARRY_OVER', 'ADJUST', 'RESET') NULL,
    `rolloverConfirmedAt` DATETIME(3) NULL,
    `rolloverConfirmedById` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `monthly_balance_configs_familyAccountId_idx`(`familyAccountId`),
    UNIQUE INDEX `monthly_balance_configs_familyAccountId_year_month_key`(`familyAccountId`, `year`, `month`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `balance_adjustments` (
    `id` VARCHAR(191) NOT NULL,
    `familyAccountId` VARCHAR(191) NOT NULL,
    `year` INTEGER NOT NULL,
    `month` INTEGER NOT NULL,
    `previousBalance` INTEGER NOT NULL,
    `newBalance` INTEGER NOT NULL,
    `deltaAmount` INTEGER NOT NULL,
    `notes` VARCHAR(255) NULL,
    `createdById` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `balance_adjustments_familyAccountId_year_month_idx`(`familyAccountId`, `year`, `month`),
    INDEX `balance_adjustments_createdById_idx`(`createdById`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `categories_familyAccountId_type_idx` ON `categories`(`familyAccountId`, `type`);

-- AddForeignKey
ALTER TABLE `incomes` ADD CONSTRAINT `incomes_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `incomes` ADD CONSTRAINT `incomes_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `incomes` ADD CONSTRAINT `incomes_familyAccountId_fkey` FOREIGN KEY (`familyAccountId`) REFERENCES `family_accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `income_items` ADD CONSTRAINT `income_items_incomeId_fkey` FOREIGN KEY (`incomeId`) REFERENCES `incomes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `income_items` ADD CONSTRAINT `income_items_receivedById_fkey` FOREIGN KEY (`receivedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `monthly_balance_configs` ADD CONSTRAINT `monthly_balance_configs_familyAccountId_fkey` FOREIGN KEY (`familyAccountId`) REFERENCES `family_accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `monthly_balance_configs` ADD CONSTRAINT `monthly_balance_configs_rolloverConfirmedById_fkey` FOREIGN KEY (`rolloverConfirmedById`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `balance_adjustments` ADD CONSTRAINT `balance_adjustments_familyAccountId_fkey` FOREIGN KEY (`familyAccountId`) REFERENCES `family_accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `balance_adjustments` ADD CONSTRAINT `balance_adjustments_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
