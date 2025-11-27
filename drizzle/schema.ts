import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Subscription tiers for the Oracle Engine
 */
export const subscriptionTiers = mysqlTable("subscription_tiers", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 64 }).notNull(),
  monthlyPredictionLimit: int("monthly_prediction_limit").notNull(),
  monthlyStreakPredictionLimit: int("monthly_streak_prediction_limit").notNull(),
  apiAccessAllowed: int("api_access_allowed").default(0).notNull(),
  monthlyPrice: int("monthly_price").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SubscriptionTier = typeof subscriptionTiers.$inferSelect;

/**
 * User subscriptions and tier assignments
 */
export const userSubscriptions = mysqlTable("user_subscriptions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  tierId: int("tier_id").notNull(),
  startDate: timestamp("start_date").defaultNow().notNull(),
  endDate: timestamp("end_date"),
  isActive: int("is_active").default(1).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserSubscription = typeof userSubscriptions.$inferSelect;
export type InsertUserSubscription = typeof userSubscriptions.$inferInsert;

/**
 * User API keys for programmatic access
 */
export const apiKeys = mysqlTable("api_keys", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  keyHash: varchar("key_hash", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 128 }).notNull(),
  isActive: int("is_active").default(1).notNull(),
  lastUsedAt: timestamp("last_used_at"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertApiKey = typeof apiKeys.$inferInsert;

/**
 * Prediction history and results
 */
export const predictions = mysqlTable("predictions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull(),
  predictionType: varchar("prediction_type", { length: 32 }).notNull(),
  inputData: text("input_data").notNull(),
  result: text("result").notNull(),
  modelUsed: varchar("model_used", { length: 64 }).notNull(),
  accuracy: int("accuracy"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Prediction = typeof predictions.$inferSelect;
export type InsertPrediction = typeof predictions.$inferInsert;

/**
 * User credit tracking for API usage
 */
export const userCredits = mysqlTable("user_credits", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("user_id").notNull().unique(),
  monthlyPredictionsUsed: int("monthly_predictions_used").default(0).notNull(),
  monthlyStreakPredictionsUsed: int("monthly_streak_predictions_used").default(0).notNull(),
  monthResetDate: timestamp("month_reset_date").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type UserCredit = typeof userCredits.$inferSelect;
export type InsertUserCredit = typeof userCredits.$inferInsert;


/**
 * Racing API meetings and races
 */
export const racingMeetings = mysqlTable("racing_meetings", {
  id: int("id").autoincrement().primaryKey(),
  racingApiId: varchar("racing_api_id", { length: 128 }).notNull().unique(),
  country: varchar("country", { length: 2 }).notNull(), // NZ, AU, etc.
  venue: varchar("venue", { length: 128 }).notNull(),
  date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD
  status: varchar("status", { length: 32 }).default("upcoming").notNull(), // upcoming, in_progress, completed
  racesCount: int("races_count").default(0).notNull(),
  cachedAt: timestamp("cached_at").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RacingMeeting = typeof racingMeetings.$inferSelect;
export type InsertRacingMeeting = typeof racingMeetings.$inferInsert;

/**
 * Racing events (individual races)
 */
export const racingEvents = mysqlTable("racing_events", {
  id: int("id").autoincrement().primaryKey(),
  racingApiId: varchar("racing_api_id", { length: 128 }).notNull().unique(),
  meetingId: int("meeting_id").notNull(),
  raceNumber: int("race_number").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  distance: int("distance").notNull(), // meters
  conditions: varchar("conditions", { length: 128 }), // good, soft, etc.
  scheduledTime: varchar("scheduled_time", { length: 8 }), // HH:MM
  status: varchar("status", { length: 32 }).default("upcoming").notNull(), // upcoming, running, finished
  horsesCount: int("horses_count").default(0).notNull(),
  cachedAt: timestamp("cached_at").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RacingEvent = typeof racingEvents.$inferSelect;
export type InsertRacingEvent = typeof racingEvents.$inferInsert;

/**
 * Racing horses (participants in races)
 */
export const racingHorses = mysqlTable("racing_horses", {
  id: int("id").autoincrement().primaryKey(),
  racingApiId: varchar("racing_api_id", { length: 128 }).notNull().unique(),
  eventId: int("event_id").notNull(),
  number: int("number").notNull(), // barrier number
  name: varchar("name", { length: 255 }).notNull(),
  odds: varchar("odds", { length: 20 }),
  jockey: varchar("jockey", { length: 128 }),
  trainer: varchar("trainer", { length: 128 }),
  weight: int("weight"), // kg
  status: varchar("status", { length: 32 }).default("active").notNull(), // active, scratched, etc.
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RacingHorse = typeof racingHorses.$inferSelect;
export type InsertRacingHorse = typeof racingHorses.$inferInsert;

/**
 * Race predictions (our model predictions)
 */
export const racePredictions = mysqlTable("race_predictions", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("event_id").notNull(),
  predictedTop1: varchar("predicted_top1", { length: 255 }).notNull(),
  predictedTop2: varchar("predicted_top2", { length: 255 }).notNull(),
  predictedTop3: varchar("predicted_top3", { length: 255 }).notNull(),
  top1Confidence: varchar("top1_confidence", { length: 10 }).notNull(),
  top2Confidence: varchar("top2_confidence", { length: 10 }).notNull(),
  top3Confidence: varchar("top3_confidence", { length: 10 }).notNull(),
  trifectaHorses: varchar("trifecta_horses", { length: 255 }), // comma-separated
  trifectaConfidence: varchar("trifecta_confidence", { length: 10 }),
  firstFourHorses: varchar("first_four_horses", { length: 255 }), // comma-separated
  firstFourConfidence: varchar("first_four_confidence", { length: 10 }),
  modelVersion: varchar("model_version", { length: 32 }).default("lightgbm_v1").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RacePrediction = typeof racePredictions.$inferSelect;
export type InsertRacePrediction = typeof racePredictions.$inferInsert;

/**
 * Race results and hit rate tracking
 */
export const raceResults = mysqlTable("race_results", {
  id: int("id").autoincrement().primaryKey(),
  eventId: int("event_id").notNull().unique(),
  predictionId: int("prediction_id"),
  actualWinner: varchar("actual_winner", { length: 255 }).notNull(),
  actualSecond: varchar("actual_second", { length: 255 }),
  actualThird: varchar("actual_third", { length: 255 }),
  predictedTop1Hit: int("predicted_top1_hit").default(0).notNull(), // 1 if correct, 0 if not
  predictedTop3Hit: int("predicted_top3_hit").default(0).notNull(), // 1 if in top 3, 0 if not
  trifectaHit: int("trifecta_hit").default(0).notNull(), // 1 if trifecta correct, 0 if not
  firstFourHit: int("first_four_hit").default(0).notNull(), // 1 if first four correct, 0 if not
  finishedAt: timestamp("finished_at").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RaceResult = typeof raceResults.$inferSelect;
export type InsertRaceResult = typeof raceResults.$inferInsert;

/**
 * Hit rate statistics (aggregated by day/week/month)
 */
export const hitRateStats = mysqlTable("hit_rate_stats", {
  id: int("id").autoincrement().primaryKey(),
  period: varchar("period", { length: 32 }).notNull(), // daily, weekly, monthly
  periodDate: varchar("period_date", { length: 10 }).notNull(), // YYYY-MM-DD
  totalRaces: int("total_races").default(0).notNull(),
  top1Hits: int("top1_hits").default(0).notNull(),
  top3Hits: int("top3_hits").default(0).notNull(),
  trifectaHits: int("trifecta_hits").default(0).notNull(),
  firstFourHits: int("first_four_hits").default(0).notNull(),
  top1HitRate: varchar("top1_hit_rate", { length: 10 }).default("0").notNull(),
  top3HitRate: varchar("top3_hit_rate", { length: 10 }).default("0").notNull(),
  trifectaHitRate: varchar("trifecta_hit_rate", { length: 10 }).default("0").notNull(),
  firstFourHitRate: varchar("first_four_hit_rate", { length: 10 }).default("0").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type HitRateStat = typeof hitRateStats.$inferSelect;
export type InsertHitRateStat = typeof hitRateStats.$inferInsert;

/**
 * API rate limit tracking
 */
export const apiRateLimits = mysqlTable("api_rate_limits", {
  id: int("id").autoincrement().primaryKey(),
  apiName: varchar("api_name", { length: 64 }).notNull(), // "racing_api"
  requestsToday: int("requests_today").default(0).notNull(),
  requestsThisHour: int("requests_this_hour").default(0).notNull(),
  lastResetHour: timestamp("last_reset_hour").defaultNow().notNull(),
  lastResetDay: timestamp("last_reset_day").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ApiRateLimit = typeof apiRateLimits.$inferSelect;
export type InsertApiRateLimit = typeof apiRateLimits.$inferInsert;

