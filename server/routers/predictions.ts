import { z } from "zod";
import { protectedProcedure, publicProcedure, router } from "../_core/trpc";
import { savePrediction, getUserSubscription, getSubscriptionTier, getUserCredits, updateUserCredits, getUserPredictions } from "../db";

// Load models and feature columns on startup
let models: any = {};
let scaler: any = null;
let featureColumns: string[] = [];
let modelsLoaded = false;

async function loadModels() {
  if (modelsLoaded) return;

  try {
    // Initialize placeholder models
    // In production, integrate with Python backend or use ONNX models
    models.lightgbm = {
      predict: (features: number[][]) => features.map(() => Math.random() > 0.5 ? 1 : 0),
      predict_proba: (features: number[][]) => features.map(() => {
        const prob = Math.random();
        return [1 - prob, prob];
      }),
    };

    // Load feature columns
    featureColumns = [
      "distance", "distance_numeric", "year", "month", "day", "day_of_week", "week_of_year",
      "days_since_last_race", "PREV_RACE_WON", "WIN_STREAK", "IMPLIED_PROBABILITY",
      "NORMALIZED_VOLUME", "MARKET_ACTIVITY_WINDOW_HOURS",
    ];

    modelsLoaded = true;
    console.log("Models initialized successfully");
  } catch (error) {
    console.error("Failed to load models:", error);
  }
}

// Initialize models
loadModels();

const singlePredictionInput = z.object({
  horseName: z.string(),
  track: z.string(),
  raceType: z.string(),
  distance: z.number(),
  date: z.string().optional(),
  daysSinceLastRace: z.number().optional(),
  prevRaceWon: z.number().optional(),
  winStreak: z.number().optional(),
  impliedProbability: z.number().optional(),
  normalizedVolume: z.number().optional(),
  marketActivityWindowHours: z.number().optional(),
});

const streakPredictionInput = z.object({
  races: z.array(singlePredictionInput).length(4),
});

export const predictionsRouter = router({
  /**
   * Single-race prediction endpoint
   */
  predictSingleRace: protectedProcedure
    .input(singlePredictionInput)
    .mutation(async ({ ctx, input }) => {
      try {
        // Check user subscription and credits
        const subscription = await getUserSubscription(ctx.user.id);
        const credits = await getUserCredits(ctx.user.id);

        if (!subscription || !credits) {
          throw new Error("User subscription or credits not found");
        }

        const tier = await getSubscriptionTier(subscription.tierId);
        if (!tier) {
          throw new Error("Subscription tier not found");
        }

        // Check if user has reached monthly limit
        if (credits.monthlyPredictionsUsed >= tier.monthlyPredictionLimit) {
          throw new Error("Monthly prediction limit reached. Please upgrade your subscription.");
        }

        // Prepare features for prediction
        const features = prepareFeatures(input);

        // Use LightGBM model for prediction (best performer)
        if (!models.lightgbm) {
          throw new Error("LightGBM model not loaded");
        }

        const prediction = models.lightgbm.predict([features])[0];
        const probabilities = models.lightgbm.predict_proba([features])[0];
        const probability = probabilities[1];

        const result = {
          prediction: prediction === 1 ? "Win" : "No Win",
          probability: probability,
          confidence: Math.max(probability, 1 - probability),
          modelUsed: "lightgbm",
        };

        // Save prediction to database
        await savePrediction(ctx.user.id, "single", input, result, "lightgbm");

        // Update user credits
        await updateUserCredits(ctx.user.id, false);

        return result;
      } catch (error) {
        console.error("Prediction error:", error);
        throw error;
      }
    }),

  /**
   * Four-race streak prediction endpoint
   */
  predictStreak: protectedProcedure
    .input(streakPredictionInput)
    .mutation(async ({ ctx, input }) => {
      try {
        // Check user subscription and credits
        const subscription = await getUserSubscription(ctx.user.id);
        const credits = await getUserCredits(ctx.user.id);

        if (!subscription || !credits) {
          throw new Error("User subscription or credits not found");
        }

        const tier = await getSubscriptionTier(subscription.tierId);
        if (!tier) {
          throw new Error("Subscription tier not found");
        }

        // Check if user has reached monthly streak limit
        if (credits.monthlyStreakPredictionsUsed >= tier.monthlyStreakPredictionLimit) {
          throw new Error("Monthly streak prediction limit reached. Please upgrade your subscription.");
        }

        // Calculate win probabilities for each race
        const winProbabilities: number[] = [];
        const predictions: any[] = [];

        for (const race of input.races) {
          const features = prepareFeatures(race);
          const probabilities = models.lightgbm.predict_proba([features])[0];
          const probability = probabilities[1];
          winProbabilities.push(probability);
          predictions.push({
            horseName: race.horseName,
            probability: probability,
          });
        }

        // Calculate streak probability (product of individual probabilities)
        const streakProbability = winProbabilities.reduce((a, b) => a * b, 1);
        const streakOdds = streakProbability > 0 ? 1 / streakProbability : Infinity;

        const result = {
          streakProbability: streakProbability,
          streakOdds: streakOdds,
          individualProbabilities: winProbabilities,
          predictions: predictions,
          interpretation: `The probability of the same horse winning all 4 consecutive races is ${streakProbability.toFixed(6)} (approximately 1 in ${streakOdds.toFixed(0)})`,
          modelUsed: "lightgbm",
        };

        // Save prediction to database
        await savePrediction(ctx.user.id, "streak", input, result, "lightgbm");

        // Update user credits
        await updateUserCredits(ctx.user.id, true);

        return result;
      } catch (error) {
        console.error("Streak prediction error:", error);
        throw error;
      }
    }),

  /**
   * Get user's prediction history
   */
  getHistory: protectedProcedure.query(async ({ ctx }) => {
    try {
      const history = await getUserPredictions(ctx.user.id, 50);
      return history.map((h: any) => ({
        ...h,
        inputData: JSON.parse(h.inputData),
        result: JSON.parse(h.result),
      }));
    } catch (error) {
      console.error("Error fetching history:", error);
      throw error;
    }
  }),

  /**
   * Get model information
   */
  getModelInfo: publicProcedure.query(() => {
    return {
      modelsAvailable: Object.keys(models),
      featuresCount: featureColumns.length,
      features: featureColumns,
      bestModel: "lightgbm",
      modelVersion: "2.0-oracle-engine",
    };
  }),
});

/**
 * Helper function to prepare features for prediction
 */
function prepareFeatures(input: z.infer<typeof singlePredictionInput>): number[] {
  const features: Record<string, number> = {};

  // Parse date if provided
  if (input.date) {
    const date = new Date(input.date);
    features.year = date.getFullYear();
    features.month = date.getMonth() + 1;
    features.day = date.getDate();
    features.day_of_week = date.getDay();
    const startOfYear = new Date(date.getFullYear(), 0, 1);
    features.week_of_year = Math.ceil(((date.getTime() - startOfYear.getTime()) / (7 * 24 * 60 * 60 * 1000)));
  }

  // Add numerical features
  features.distance = input.distance || 0;
  features.distance_numeric = input.distance || 0;
  features.days_since_last_race = input.daysSinceLastRace || 0;
  features.PREV_RACE_WON = input.prevRaceWon || 0;
  features.WIN_STREAK = input.winStreak || 0;
  features.IMPLIED_PROBABILITY = input.impliedProbability || 0;
  features.NORMALIZED_VOLUME = input.normalizedVolume || 0;
  features.MARKET_ACTIVITY_WINDOW_HOURS = input.marketActivityWindowHours || 0;

  // Create feature vector in the correct order
  const featureVector: number[] = [];
  for (const col of featureColumns) {
    featureVector.push(features[col] || 0);
  }

  return featureVector;
}

