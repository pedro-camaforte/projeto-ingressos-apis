CREATE TABLE `artists` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`registeredAt` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `events` (
	`id` text PRIMARY KEY,
	`slug` text NOT NULL UNIQUE,
	`name` text NOT NULL,
	`artist` text NOT NULL,
	`city` text NOT NULL,
	`date` text NOT NULL,
	`active` integer DEFAULT true NOT NULL
);
