-- Add SKIPPED status and audit fields on payment_items and income_items
ALTER TABLE `payment_items`
  MODIFY COLUMN `status` ENUM('PENDING', 'PAID', 'SKIPPED') NOT NULL DEFAULT 'PENDING',
  ADD COLUMN `skippedAt` DATETIME(3) NULL,
  ADD COLUMN `skippedById` VARCHAR(191) NULL,
  ADD COLUMN `skippedReason` VARCHAR(255) NULL;

CREATE INDEX `payment_items_skippedById_idx` ON `payment_items`(`skippedById`);

ALTER TABLE `payment_items`
  ADD CONSTRAINT `payment_items_skippedById_fkey`
  FOREIGN KEY (`skippedById`) REFERENCES `users`(`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `income_items`
  MODIFY COLUMN `status` ENUM('PENDING', 'RECEIVED', 'SKIPPED') NOT NULL DEFAULT 'PENDING',
  ADD COLUMN `skippedAt` DATETIME(3) NULL,
  ADD COLUMN `skippedById` VARCHAR(191) NULL,
  ADD COLUMN `skippedReason` VARCHAR(255) NULL;

CREATE INDEX `income_items_skippedById_idx` ON `income_items`(`skippedById`);

ALTER TABLE `income_items`
  ADD CONSTRAINT `income_items_skippedById_fkey`
  FOREIGN KEY (`skippedById`) REFERENCES `users`(`id`)
  ON DELETE SET NULL ON UPDATE CASCADE;
