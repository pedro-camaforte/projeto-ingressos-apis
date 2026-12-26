CREATE TABLE `purchases` (
	`id` text PRIMARY KEY,
	`userId` text NOT NULL,
	`purchasedAt` text NOT NULL,
	CONSTRAINT `fk_purchases_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`)
);
--> statement-breakpoint
CREATE TABLE `sectors` (
	`id` text PRIMARY KEY,
	`eventId` text NOT NULL,
	`name` text NOT NULL,
	`price` integer NOT NULL,
	CONSTRAINT `fk_sectors_eventId_events_id_fk` FOREIGN KEY (`eventId`) REFERENCES `events`(`id`),
	CONSTRAINT `sectors_eventId_name_unique` UNIQUE(`eventId`,`name`)
);
--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_tickets` (
	`id` text PRIMARY KEY,
	`purchaseId` text NOT NULL,
	`eventId` text NOT NULL,
	`seatId` integer NOT NULL,
	`price` integer NOT NULL,
	CONSTRAINT `fk_tickets_purchaseId_purchases_id_fk` FOREIGN KEY (`purchaseId`) REFERENCES `purchases`(`id`),
	CONSTRAINT `fk_tickets_eventId_events_id_fk` FOREIGN KEY (`eventId`) REFERENCES `events`(`id`),
	CONSTRAINT `tickets_eventId_seatId_unique` UNIQUE(`eventId`,`seatId`)
);
--> statement-breakpoint
INSERT INTO `__new_tickets`(`id`, `eventId`, `price`) SELECT `id`, `eventId`, `price` FROM `tickets`;--> statement-breakpoint
DROP TABLE `tickets`;--> statement-breakpoint
ALTER TABLE `__new_tickets` RENAME TO `tickets`;--> statement-breakpoint
PRAGMA foreign_keys=ON;