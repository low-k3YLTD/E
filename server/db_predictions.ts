/**
 * Prediction Storage and Result Tracking Database Helpers
 */

import { eq, and, gte, lte } from 'drizzle-orm';
import { getDb } from './db';
import {
  racePredictions,
  horsePredictions,
  raceResults,
  predictionAccuracy,
  modelMetrics,
  retrainingHistory,
  trackPerformance,
  raceTypePerformance,
  type InsertRacePrediction,
  type InsertHorsePrediction,
  type InsertRaceResult,
  type InsertPredictionAccuracy,
  type InsertModelMetric,
  type InsertRetrainingHistory,
} from '../drizzle/prediction_schema';

/**
 * PREDICTION STORAGE
 */

export async function storePredictions(
  racePred: InsertRacePrediction,
  horsePreds: InsertHorsePrediction[]
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');

  try {
    // Store race prediction
    const result = await db.insert(racePredictions).values(racePred);
    const racePredictionId = (result as any).insertId;

    // Store horse predictions with race prediction ID
    const horsePredsWithId = horsePreds.map(hp => ({
      ...hp,
      racePredictionId,
    }));

    await db.insert(horsePredictions).values(horsePredsWithId);

    console.log(`Stored predictions for race ${racePred.raceId}`);
  } catch (error) {
    console.error('Failed to store predictions:', error);
    throw error;
  }
}

export async function getPredictionsForRace(raceId: string) {
  const db = await getDb();
  if (!db) return null;

  try {
    const racePred = await db
      .select()
      .from(racePredictions)
      .where(eq(racePredictions.raceId, raceId))
      .limit(1);

    if (racePred.length === 0) return null;

    const horsePreds = await db
      .select()
      .from(horsePredictions)
      .where(eq(horsePredictions.racePredictionId, racePred[0].id));

    return {
      race: racePred[0],
      horses: horsePreds,
    };
  } catch (error) {
    console.error('Failed to get predictions:', error);
    return null;
  }
}

/**
 * RESULT TRACKING
 */

export async function storeRaceResult(result: InsertRaceResult): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');

  try {
    await db.insert(raceResults).values(result);
    console.log(`Stored result for race ${result.raceId}`);
  } catch (error) {
    console.error('Failed to store race result:', error);
    throw error;
  }
}

export async function getRaceResult(raceId: string) {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db
      .select()
      .from(raceResults)
      .where(eq(raceResults.raceId, raceId))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error('Failed to get race result:', error);
    return null;
  }
}

/**
 * PREDICTION ACCURACY CALCULATION
 */

export async function calculatePredictionAccuracy(
  racePredictionId: number,
  raceResultId: number,
  raceId: string,
  modelVersion: string
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');

  try {
    const predictions = await db
      .select()
      .from(horsePredictions)
      .where(eq(horsePredictions.racePredictionId, racePredictionId));

    const result = await db
      .select()
      .from(raceResults)
      .where(eq(raceResults.id, raceResultId))
      .limit(1);

    if (predictions.length === 0 || result.length === 0) {
      console.warn(`Missing predictions or results for race ${raceId}`);
      return;
    }

    const raceResult = result[0];

    // Calculate accuracy for each prediction
    for (const pred of predictions) {
      const winnerPredicted = pred.horseName;
      const winnerActual = raceResult.winner;
      const winPredictionCorrect = winnerPredicted === winnerActual;

      // Calculate log loss for win prediction
      const actualWinProb = winPredictionCorrect ? 1 : 0;
      const predictedProb = Math.max(0.0001, Math.min(0.9999, Number(pred.winProbability)));
      const winLogLoss = -(actualWinProb * Math.log(predictedProb) + 
                           (1 - actualWinProb) * Math.log(1 - predictedProb));

      // Check place accuracy
      const placePredictionCorrect = 
        pred.horseName === raceResult.second || 
        pred.horseName === raceResult.third;

      // Check overlay accuracy
      const winningOdds = Number(raceResult.winningOdds) || 0;
      const impliedProb = winningOdds > 0 ? 1 / winningOdds : 0;
      const overlayActual = predictedProb > impliedProb * 1.15;
      const overlayCorrect = pred.overlayDetected === overlayActual;

      // Calculate ROI for value bets
      let valueBetProfit = 0;
      if (pred.valueBetSignal && Number(pred.valueBetSignal) > 0.1) {
        // Assume 1 unit bet at odds
        const odds = winningOdds || 2;
        if (winPredictionCorrect) {
          valueBetProfit = odds - 1;
        } else {
          valueBetProfit = -1;
        }
      }

      const roi = winningOdds > 0 ? (valueBetProfit / 1) * 100 : 0;

      await db.insert(predictionAccuracy).values({
        racePredictionId,
        raceResultId,
        raceId,
        modelVersion,
        winnerPredicted,
        winnerActual,
        winPredictionCorrect,
        winProbabilityActual: actualWinProb as any,
        winLogLoss: winLogLoss as any,
        placePredictionCorrect,
        overlayDetected: pred.overlayDetected,
        overlayActual,
        overlayCorrect,
        valueBetSignal: pred.valueBetSignal,
        valueBetProfit: valueBetProfit as any,
        roi: roi as any,
      });
    }

    console.log(`Calculated accuracy for race ${raceId}`);
  } catch (error) {
    console.error('Failed to calculate prediction accuracy:', error);
    throw error;
  }
}

/**
 * MODEL METRICS
 */

export async function updateModelMetrics(
  modelVersion: string,
  metrics: Partial<typeof modelMetrics.$inferInsert>
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');

  try {
    // Check if metrics exist
    const existing = await db
      .select()
      .from(modelMetrics)
      .where(eq(modelMetrics.modelVersion, modelVersion))
      .limit(1);

    if (existing.length > 0) {
      // Update existing
      await db
        .update(modelMetrics)
        .set(metrics)
        .where(eq(modelMetrics.modelVersion, modelVersion));
    } else {
      // Insert new
      await db.insert(modelMetrics).values({
        modelVersion,
        ...metrics,
      } as any);
    }

    console.log(`Updated metrics for model ${modelVersion}`);
  } catch (error) {
    console.error('Failed to update model metrics:', error);
    throw error;
  }
}

export async function getModelMetrics(modelVersion: string) {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db
      .select()
      .from(modelMetrics)
      .where(eq(modelMetrics.modelVersion, modelVersion))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error('Failed to get model metrics:', error);
    return null;
  }
}

export async function getLatestModelMetrics() {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db
      .select()
      .from(modelMetrics)
      .where(eq(modelMetrics.status, 'active'))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error('Failed to get latest model metrics:', error);
    return null;
  }
}

/**
 * RETRAINING HISTORY
 */

export async function logRetrainingEvent(
  event: InsertRetrainingHistory
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');

  try {
    await db.insert(retrainingHistory).values(event);
    console.log(`Logged retraining event for model ${event.modelVersion}`);
  } catch (error) {
    console.error('Failed to log retraining event:', error);
    throw error;
  }
}

export async function getRetrainingHistory(modelVersion: string) {
  const db = await getDb();
  if (!db) return [];

  try {
    return await db
      .select()
      .from(retrainingHistory)
      .where(eq(retrainingHistory.modelVersion, modelVersion));
  } catch (error) {
    console.error('Failed to get retraining history:', error);
    return [];
  }
}

/**
 * TRACK PERFORMANCE
 */

export async function updateTrackPerformance(
  track: string,
  modelVersion: string,
  metrics: any
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');

  try {
    const existing = await db
      .select()
      .from(trackPerformance)
      .where(
        and(
          eq(trackPerformance.track, track),
          eq(trackPerformance.modelVersion, modelVersion)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(trackPerformance)
        .set(metrics)
        .where(
          and(
            eq(trackPerformance.track, track),
            eq(trackPerformance.modelVersion, modelVersion)
          )
        );
    } else {
      await db.insert(trackPerformance).values({
        track,
        modelVersion,
        ...metrics,
      });
    }
  } catch (error) {
    console.error('Failed to update track performance:', error);
    throw error;
  }
}

export async function getTrackPerformance(track: string, modelVersion: string) {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db
      .select()
      .from(trackPerformance)
      .where(
        and(
          eq(trackPerformance.track, track),
          eq(trackPerformance.modelVersion, modelVersion)
        )
      )
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error('Failed to get track performance:', error);
    return null;
  }
}

/**
 * RACE TYPE PERFORMANCE
 */

export async function updateRaceTypePerformance(
  raceType: string,
  modelVersion: string,
  metrics: any
): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error('Database not available');

  try {
    const existing = await db
      .select()
      .from(raceTypePerformance)
      .where(
        and(
          eq(raceTypePerformance.raceType, raceType),
          eq(raceTypePerformance.modelVersion, modelVersion)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(raceTypePerformance)
        .set(metrics)
        .where(
          and(
            eq(raceTypePerformance.raceType, raceType),
            eq(raceTypePerformance.modelVersion, modelVersion)
          )
        );
    } else {
      await db.insert(raceTypePerformance).values({
        raceType,
        modelVersion,
        ...metrics,
      });
    }
  } catch (error) {
    console.error('Failed to update race type performance:', error);
    throw error;
  }
}

/**
 * ANALYTICS
 */

export async function getAccuracyStats(modelVersion: string, daysBack: number = 30) {
  const db = await getDb();
  if (!db) return null;

  try {
    const cutoffDate = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);

    const results = await db
      .select()
      .from(predictionAccuracy)
      .where(
        and(
          eq(predictionAccuracy.modelVersion, modelVersion),
          gte(predictionAccuracy.calculatedAt, cutoffDate)
        )
      );

    if (results.length === 0) return null;

    const winCorrect = results.filter(r => r.winPredictionCorrect).length;
    const placeCorrect = results.filter(r => r.placePredictionCorrect).length;
    const overlayCorrect = results.filter(r => r.overlayCorrect).length;
    const avgROI = results.reduce((sum, r) => sum + (Number(r.roi) || 0), 0) / results.length;
    const avgLogLoss = results.reduce((sum, r) => sum + (Number(r.winLogLoss) || 0), 0) / results.length;

    return {
      totalPredictions: results.length,
      winAccuracy: (winCorrect / results.length) * 100,
      placeAccuracy: (placeCorrect / results.length) * 100,
      overlayAccuracy: (overlayCorrect / results.length) * 100,
      averageROI: avgROI,
      averageLogLoss: avgLogLoss,
      period: `Last ${daysBack} days`,
    };
  } catch (error) {
    console.error('Failed to get accuracy stats:', error);
    return null;
  }
}
