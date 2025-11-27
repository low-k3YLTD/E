-- Migration script for creating the hitRateLogs table

CREATE TABLE `hitRateLogs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`raceId` varchar(255) NOT NULL,
	`meetId` varchar(255) NOT NULL,
	`predictedTop3` text NOT NULL,
	`actualTop3` text NOT NULL,
	`hitRate` int NOT NULL,
	`modelVersion` varchar(255) NOT NULL,
	`predictionTimestamp` timestamp NOT NULL,
	`resultTimestamp` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `hitRateLogs_id` PRIMARY KEY(`id`)
);
