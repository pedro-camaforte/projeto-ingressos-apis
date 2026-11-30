ALTER TABLE `events` ADD `artistId` text NOT NULL REFERENCES artists(id);--> statement-breakpoint
ALTER TABLE `events` DROP COLUMN `artist`;