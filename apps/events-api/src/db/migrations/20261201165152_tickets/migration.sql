CREATE TABLE `tickets` (
	`id` text PRIMARY KEY,
	`eventId` text NOT NULL,
	`userId` text NOT NULL,
	`price` integer NOT NULL,
	`purchasedAt` text NOT NULL,
	CONSTRAINT `fk_tickets_eventId_events_id_fk` FOREIGN KEY (`eventId`) REFERENCES `events`(`id`),
	CONSTRAINT `fk_tickets_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`)
);
