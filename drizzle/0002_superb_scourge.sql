CREATE TABLE `api_rate_limits` (
	`id` int AUTO_INCREMENT NOT NULL,
	`api_name` varchar(64) NOT NULL,
	`requests_today` int NOT NULL DEFAULT 0,
	`requests_this_hour` int NOT NULL DEFAULT 0,
	`last_reset_hour` timestamp NOT NULL DEFAULT (now()),
	`last_reset_day` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `api_rate_limits_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `hit_rate_stats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`period` varchar(32) NOT NULL,
	`period_date` varchar(10) NOT NULL,
	`total_races` int NOT NULL DEFAULT 0,
	`top1_hits` int NOT NULL DEFAULT 0,
	`top3_hits` int NOT NULL DEFAULT 0,
	`trifecta_hits` int NOT NULL DEFAULT 0,
	`first_four_hits` int NOT NULL DEFAULT 0,
	`top1_hit_rate` varchar(10) NOT NULL DEFAULT '0',
	`top3_hit_rate` varchar(10) NOT NULL DEFAULT '0',
	`trifecta_hit_rate` varchar(10) NOT NULL DEFAULT '0',
	`first_four_hit_rate` varchar(10) NOT NULL DEFAULT '0',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `hit_rate_stats_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `race_predictions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`event_id` int NOT NULL,
	`predicted_top1` varchar(255) NOT NULL,
	`predicted_top2` varchar(255) NOT NULL,
	`predicted_top3` varchar(255) NOT NULL,
	`top1_confidence` varchar(10) NOT NULL,
	`top2_confidence` varchar(10) NOT NULL,
	`top3_confidence` varchar(10) NOT NULL,
	`trifecta_horses` varchar(255),
	`trifecta_confidence` varchar(10),
	`first_four_horses` varchar(255),
	`first_four_confidence` varchar(10),
	`model_version` varchar(32) NOT NULL DEFAULT 'lightgbm_v1',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `race_predictions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `race_results` (
	`id` int AUTO_INCREMENT NOT NULL,
	`event_id` int NOT NULL,
	`prediction_id` int,
	`actual_winner` varchar(255) NOT NULL,
	`actual_second` varchar(255),
	`actual_third` varchar(255),
	`predicted_top1_hit` int NOT NULL DEFAULT 0,
	`predicted_top3_hit` int NOT NULL DEFAULT 0,
	`trifecta_hit` int NOT NULL DEFAULT 0,
	`first_four_hit` int NOT NULL DEFAULT 0,
	`finished_at` timestamp NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `race_results_id` PRIMARY KEY(`id`),
	CONSTRAINT `race_results_event_id_unique` UNIQUE(`event_id`)
);
--> statement-breakpoint
CREATE TABLE `racing_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`racing_api_id` varchar(128) NOT NULL,
	`meeting_id` int NOT NULL,
	`race_number` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`distance` int NOT NULL,
	`conditions` varchar(128),
	`scheduled_time` varchar(8),
	`status` varchar(32) NOT NULL DEFAULT 'upcoming',
	`horses_count` int NOT NULL DEFAULT 0,
	`cached_at` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `racing_events_id` PRIMARY KEY(`id`),
	CONSTRAINT `racing_events_racing_api_id_unique` UNIQUE(`racing_api_id`)
);
--> statement-breakpoint
CREATE TABLE `racing_horses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`racing_api_id` varchar(128) NOT NULL,
	`event_id` int NOT NULL,
	`number` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`odds` varchar(20),
	`jockey` varchar(128),
	`trainer` varchar(128),
	`weight` int,
	`status` varchar(32) NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `racing_horses_id` PRIMARY KEY(`id`),
	CONSTRAINT `racing_horses_racing_api_id_unique` UNIQUE(`racing_api_id`)
);
--> statement-breakpoint
CREATE TABLE `racing_meetings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`racing_api_id` varchar(128) NOT NULL,
	`country` varchar(2) NOT NULL,
	`venue` varchar(128) NOT NULL,
	`date` varchar(10) NOT NULL,
	`status` varchar(32) NOT NULL DEFAULT 'upcoming',
	`races_count` int NOT NULL DEFAULT 0,
	`cached_at` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `racing_meetings_id` PRIMARY KEY(`id`),
	CONSTRAINT `racing_meetings_racing_api_id_unique` UNIQUE(`racing_api_id`)
);
