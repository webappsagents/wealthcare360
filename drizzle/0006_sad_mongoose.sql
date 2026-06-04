CREATE TABLE `smart_nudges` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` varchar(64) NOT NULL,
	`message` text NOT NULL,
	`actionLabel` varchar(64),
	`actionRoute` varchar(128),
	`triggeredAt` timestamp NOT NULL DEFAULT (now()),
	`readAt` timestamp,
	CONSTRAINT `smart_nudges_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` varchar(64) NOT NULL,
	`metadata` json DEFAULT ('{}'),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `primaryGoal` varchar(120);--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `biggestChallenge` varchar(120);--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `wantsBank` boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE `user_profiles` ADD `wantsFitness` boolean DEFAULT false;