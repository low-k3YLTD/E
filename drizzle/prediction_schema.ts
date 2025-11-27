import {
  int,
  varchar,
  text,
  timestamp,
  decimal,
  mysqlEnum,
  mysqlTable,
  json,
  boolean,
} from 'drizzle-orm/mysql-core';

/**
 * Prediction System Schema
 * Stores predictions, results, and model performance metrics
 */

/**
 * Race predictions - Store all predictions made
 */
export const racePredictions = mysqlTable('race_predictions', {
  id: int('id').autoincrement().primaryKey(),
  raceId: varchar('race_id', { length: 100 }).notNull(),
  track: varchar('track', { length: 100 }).notNull(),
  raceDate: timestamp('race_date').notNull(),
  raceType: varchar('race_type', { length: 50 }).notNull(),
  distance: int('distance').notNull(),
  going: varchar('going', { length: 50 }),
  weather: varchar('weather', { length: 50 }),
  modelVersion: varchar('model_version', { length: 50 }).notNull(),
  generatedAt: timestamp('generated_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  metadata: json('metadata'),
});

export type RacePrediction = typeof racePredictions.$inferSelect;
export type InsertRacePrediction = typeof racePredictions.$inferInsert;

/**
 * Horse predictions - Individual horse predictions within a race
 */
export const horsePredictions = mysqlTable('horse_predictions', {
  id: int('id').autoincrement().primaryKey(),
  racePredictionId: int('race_prediction_id').notNull(),
  raceId: varchar('race_id', { length: 100 }).notNull(),
  horseId: varchar('horse_id', { length: 100 }).notNull(),
  horseName: varchar('horse_name', { length: 255 }).notNull(),
  barrier: int('barrier'),
  winProbability: decimal('win_probability', { precision: 5, scale: 4 }).notNull(),
  placeProbability: decimal('place_probability', { precision: 5, scale: 4 }).notNull(),
  exactaLikelihood: decimal('exacta_likelihood', { precision: 5, scale: 4 }),
  quinellaLikelihood: decimal('quinella_likelihood', { precision: 5, scale: 4 }),
  overlayDetected: boolean('overlay_detected').default(false),
  valueBetSignal: decimal('value_bet_signal', { precision: 5, scale: 4 }),
  confidence: decimal('confidence', { precision: 5, scale: 4 }).notNull(),
  modelVersion: varchar('model_version', { length: 50 }).notNull(),
  predictedAt: timestamp('predicted_at').defaultNow().notNull(),
  features: json('features'),
  metadata: json('metadata'),
});

export type HorsePrediction = typeof horsePredictions.$inferSelect;
export type InsertHorsePrediction = typeof horsePredictions.$inferInsert;

/**
 * Race results - Actual race outcomes
 */
export const raceResults = mysqlTable('race_results', {
  id: int('id').autoincrement().primaryKey(),
  raceId: varchar('race_id', { length: 100 }).notNull().unique(),
  track: varchar('track', { length: 100 }).notNull(),
  raceDate: timestamp('race_date').notNull(),
  raceStatus: mysqlEnum('race_status', ['completed', 'abandoned', 'postponed']).default('completed'),
  winner: varchar('winner', { length: 255 }),
  winnerHorseId: varchar('winner_horse_id', { length: 100 }),
  second: varchar('second', { length: 255 }),
  secondHorseId: varchar('second_horse_id', { length: 100 }),
  third: varchar('third', { length: 255 }),
  thirdHorseId: varchar('third_horse_id', { length: 100 }),
  winningOdds: decimal('winning_odds', { precision: 6, scale: 2 }),
  placingOdds: json('placing_odds'),
  exactaOdds: decimal('exacta_odds', { precision: 8, scale: 2 }),
  quinellaOdds: decimal('quinella_odds', { precision: 8, scale: 2 }),
  recordedAt: timestamp('recorded_at').defaultNow().notNull(),
  metadata: json('metadata'),
});

export type RaceResult = typeof raceResults.$inferSelect;
export type InsertRaceResult = typeof raceResults.$inferInsert;

/**
 * Prediction accuracy - Match predictions to results
 */
export const predictionAccuracy = mysqlTable('prediction_accuracy', {
  id: int('id').autoincrement().primaryKey(),
  racePredictionId: int('race_prediction_id').notNull(),
  raceResultId: int('race_result_id').notNull(),
  raceId: varchar('race_id', { length: 100 }).notNull(),
  modelVersion: varchar('model_version', { length: 50 }).notNull(),
  
  // Win prediction accuracy
  winnerPredicted: varchar('winner_predicted', { length: 255 }),
  winnerActual: varchar('winner_actual', { length: 255 }),
  winPredictionCorrect: boolean('win_prediction_correct'),
  winProbabilityActual: decimal('win_probability_actual', { precision: 5, scale: 4 }),
  winLogLoss: decimal('win_log_loss', { precision: 6, scale: 4 }),
  
  // Place prediction accuracy
  placePredictionCorrect: boolean('place_prediction_correct'),
  placeProbabilityActual: decimal('place_probability_actual', { precision: 5, scale: 4 }),
  
  // Exacta accuracy
  exactaPredictionCorrect: boolean('exacta_prediction_correct'),
  
  // Quinella accuracy
  quinellaPredictionCorrect: boolean('quinella_prediction_correct'),
  
  // Overlay detection accuracy
  overlayDetected: boolean('overlay_detected'),
  overlayActual: boolean('overlay_actual'),
  overlayCorrect: boolean('overlay_correct'),
  
  // Value bet accuracy
  valueBetSignal: decimal('value_bet_signal', { precision: 5, scale: 4 }),
  valueBetProfit: decimal('value_bet_profit', { precision: 8, scale: 2 }),
  
  // ROI calculation
  roi: decimal('roi', { precision: 6, scale: 2 }),
  
  calculatedAt: timestamp('calculated_at').defaultNow().notNull(),
  metadata: json('metadata'),
});

export type PredictionAccuracy = typeof predictionAccuracy.$inferSelect;
export type InsertPredictionAccuracy = typeof predictionAccuracy.$inferInsert;

/**
 * Model performance metrics
 */
export const modelMetrics = mysqlTable('model_metrics', {
  id: int('id').autoincrement().primaryKey(),
  modelVersion: varchar('model_version', { length: 50 }).notNull(),
  
  // Accuracy metrics
  topOneAccuracy: decimal('top_one_accuracy', { precision: 5, scale: 4 }),
  topThreeHitRate: decimal('top_three_hit_rate', { precision: 5, scale: 4 }),
  placeAccuracy: decimal('place_accuracy', { precision: 5, scale: 4 }),
  
  // Calibration
  calibrationScore: decimal('calibration_score', { precision: 5, scale: 4 }),
  
  // Loss metrics
  logLoss: decimal('log_loss', { precision: 6, scale: 4 }),
  meanSquaredError: decimal('mean_squared_error', { precision: 6, scale: 4 }),
  
  // Betting metrics
  averageROI: decimal('average_roi', { precision: 6, scale: 2 }),
  profitLoss: decimal('profit_loss', { precision: 10, scale: 2 }),
  overlayDetectionAccuracy: decimal('overlay_detection_accuracy', { precision: 5, scale: 4 }),
  valueBetSuccessRate: decimal('value_bet_success_rate', { precision: 5, scale: 4 }),
  
  // Sample size
  racesEvaluated: int('races_evaluated'),
  predictionsEvaluated: int('predictions_evaluated'),
  
  // Evaluation period
  evaluationPeriodStart: timestamp('evaluation_period_start'),
  evaluationPeriodEnd: timestamp('evaluation_period_end'),
  
  // Status
  status: mysqlEnum('status', ['active', 'inactive', 'deprecated']).default('active'),
  
  calculatedAt: timestamp('calculated_at').defaultNow().notNull(),
  metadata: json('metadata'),
});

export type ModelMetric = typeof modelMetrics.$inferSelect;
export type InsertModelMetric = typeof modelMetrics.$inferInsert;

/**
 * Retraining triggers and history
 */
export const retrainingHistory = mysqlTable('retraining_history', {
  id: int('id').autoincrement().primaryKey(),
  modelVersion: varchar('model_version', { length: 50 }).notNull(),
  newModelVersion: varchar('new_model_version', { length: 50 }),
  
  // Trigger reason
  triggerReason: mysqlEnum('trigger_reason', [
    'accuracy_drop',
    'scheduled',
    'manual',
    'data_drift',
    'concept_drift',
    'performance_threshold',
  ]).notNull(),
  
  // Performance metrics that triggered retraining
  previousAccuracy: decimal('previous_accuracy', { precision: 5, scale: 4 }),
  accuracyThreshold: decimal('accuracy_threshold', { precision: 5, scale: 4 }),
  
  // Retraining details
  trainingStartedAt: timestamp('training_started_at'),
  trainingCompletedAt: timestamp('training_completed_at'),
  trainingDurationSeconds: int('training_duration_seconds'),
  
  // Results
  newAccuracy: decimal('new_accuracy', { precision: 5, scale: 4 }),
  accuracyImprovement: decimal('accuracy_improvement', { precision: 5, scale: 4 }),
  
  // Status
  status: mysqlEnum('status', ['pending', 'in_progress', 'completed', 'failed']).default('pending'),
  errorMessage: text('error_message'),
  
  // Deployment
  deployedAt: timestamp('deployed_at'),
  deployed: boolean('deployed').default(false),
  
  metadata: json('metadata'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type RetrainingHistory = typeof retrainingHistory.$inferSelect;
export type InsertRetrainingHistory = typeof retrainingHistory.$inferInsert;

/**
 * Prediction performance by track
 */
export const trackPerformance = mysqlTable('track_performance', {
  id: int('id').autoincrement().primaryKey(),
  track: varchar('track', { length: 100 }).notNull(),
  modelVersion: varchar('model_version', { length: 50 }).notNull(),
  
  accuracy: decimal('accuracy', { precision: 5, scale: 4 }),
  racesEvaluated: int('races_evaluated'),
  roi: decimal('roi', { precision: 6, scale: 2 }),
  
  evaluationPeriodStart: timestamp('evaluation_period_start'),
  evaluationPeriodEnd: timestamp('evaluation_period_end'),
  
  calculatedAt: timestamp('calculated_at').defaultNow().notNull(),
  metadata: json('metadata'),
});

export type TrackPerformance = typeof trackPerformance.$inferSelect;
export type InsertTrackPerformance = typeof trackPerformance.$inferInsert;

/**
 * Prediction performance by race type
 */
export const raceTypePerformance = mysqlTable('race_type_performance', {
  id: int('id').autoincrement().primaryKey(),
  raceType: varchar('race_type', { length: 50 }).notNull(),
  modelVersion: varchar('model_version', { length: 50 }).notNull(),
  
  accuracy: decimal('accuracy', { precision: 5, scale: 4 }),
  racesEvaluated: int('races_evaluated'),
  roi: decimal('roi', { precision: 6, scale: 2 }),
  
  evaluationPeriodStart: timestamp('evaluation_period_start'),
  evaluationPeriodEnd: timestamp('evaluation_period_end'),
  
  calculatedAt: timestamp('calculated_at').defaultNow().notNull(),
  metadata: json('metadata'),
});

export type RaceTypePerformance = typeof raceTypePerformance.$inferSelect;
export type InsertRaceTypePerformance = typeof raceTypePerformance.$inferInsert;
