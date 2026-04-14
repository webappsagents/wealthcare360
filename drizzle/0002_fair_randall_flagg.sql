CREATE TABLE `documents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ownerId` int NOT NULL,
	`sharedWithCoachId` int,
	`fileName` varchar(255) NOT NULL,
	`fileKey` varchar(512) NOT NULL,
	`fileUrl` text NOT NULL,
	`mimeType` varchar(128),
	`sizeBytes` int,
	`category` enum('identity','financial','medical','legal','insurance','tax','investment','other') NOT NULL DEFAULT 'other',
	`description` varchar(500),
	`uploadedAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `documents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `transactions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`plaidTransactionId` varchar(128),
	`accountId` varchar(128),
	`accountName` varchar(128),
	`date` varchar(10) NOT NULL,
	`description` varchar(500) NOT NULL,
	`merchantName` varchar(255),
	`amount` float NOT NULL,
	`currency` varchar(8) NOT NULL DEFAULT 'USD',
	`plaidCategory` varchar(128),
	`customCategory` enum('housing','food','transport','health','entertainment','shopping','education','savings','income','utilities','insurance','subscriptions','travel','personal_care','other'),
	`pending` boolean NOT NULL DEFAULT false,
	`notes` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `transactions_id` PRIMARY KEY(`id`),
	CONSTRAINT `transactions_plaidTransactionId_unique` UNIQUE(`plaidTransactionId`)
);
