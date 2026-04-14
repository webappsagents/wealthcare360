CREATE TABLE `plaid_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`plaidItemId` varchar(128) NOT NULL,
	`plaidAccessToken` varchar(512) NOT NULL,
	`institutionId` varchar(64),
	`institutionName` varchar(128),
	`lastSyncedAt` timestamp,
	`syncCursor` varchar(512),
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `plaid_items_id` PRIMARY KEY(`id`),
	CONSTRAINT `plaid_items_plaidItemId_unique` UNIQUE(`plaidItemId`)
);
--> statement-breakpoint
CREATE TABLE `spending_alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`coachId` int NOT NULL,
	`clientId` int NOT NULL,
	`category` enum('housing','food','transport','health','entertainment','shopping','education','savings','income','utilities','insurance','subscriptions','travel','personal_care','other') NOT NULL,
	`thresholdAmount` float NOT NULL,
	`period` enum('weekly','monthly','rolling_30','rolling_120') NOT NULL DEFAULT 'monthly',
	`isActive` boolean NOT NULL DEFAULT true,
	`lastFiredAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `spending_alerts_id` PRIMARY KEY(`id`)
);
