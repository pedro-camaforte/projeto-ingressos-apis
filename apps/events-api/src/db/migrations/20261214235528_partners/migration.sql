CREATE TABLE `partners` (
	`id` text PRIMARY KEY,
	`name` text NOT NULL,
	`apiKeyHash` text NOT NULL UNIQUE,
	`active` integer DEFAULT true NOT NULL
);
