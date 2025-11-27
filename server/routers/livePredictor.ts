/**
 * Live Prediction tRPC Router
 * 
 * Provides real-time predictions for horse races using ML models
 * - Select meet and race
 * - Get top 3 ranked horses (from ML models)
 * - Get boxed trifecta recommendation
 * - Get first four recommendation
 */

import { z } from "zod";
import { publicProcedure, router } from "../_core/trpc";
import { getTodayRacesWithCache } from "../services/tabDataService";
import { mlModelService } from "../services/mlModelService";

// Input validation schemas
const HorseDataSchema = z.object({
  name: z.string(),
  id: z.string(),
  odds: z.number().optional().default(0),
  weight: z.number().optional().default(50),
  form_rating: z.number().optional().default(50),
});

const PredictionRequestSchema = z.object({
  meetId: z.string(),
  raceNumber: z.number(),
  horses: z.array(HorseDataSchema),
});

/**
 * Generate predictions using TypeScript (fallback when ML models unavailable)
 */
function generatePredictions(horses: any[]): any {
  try {
    // Score each horse based on available features
    const scored = horses.map((horse, idx) => {
      const weight = (horse.weight || 50) / 100;
      const odds = horse.odds || 1;
      const formRating = (horse.form_rating || 50) / 100;
      
      // Simple scoring formula
      const baseScore = weight * 0.3 + (1 / (odds + 1)) * 0.4 + formRating * 0.3;
      const score = Math.max(0, Math.min(1, baseScore));
      
      return {
        position: idx + 1,
        horse_name: horse.name,
        horse_id: horse.id,
        odds: horse.odds || 0,
        score,
        confidence: Math.min(score * 100, 99.9),
      };
    });
    
    // Sort by score descending
    scored.sort((a, b) => b.score - a.score);
    
    // Top 3
    const top3 = scored.slice(0, 3);
    
    return {
      predictions: top3,
      trifecta: {
        type: "boxed_trifecta",
        horses: top3.map((p) => p.horse_name),
        horse_ids: top3.map((p) => p.horse_id),
        confidence:
          top3.reduce((sum, p) => sum + p.confidence, 0) / top3.length,
        description: `Boxed Trifecta: ${top3.map((p) => p.horse_name).join(", ")}`,
      },
      firstFour: {
        type: "first_four",
        horses: top3.map((p) => p.horse_name),
        horse_ids: top3.map((p) => p.horse_id),
        confidence:
          top3.reduce((sum, p) => sum + p.confidence, 0) / top3.length,
        description: `First Four: ${top3.map((p) => p.horse_name).join(", ")}`,
      },
      success: true,
    };
  } catch (error) {
    console.error("Prediction generation error:", error);
    return {
      predictions: [],
      trifecta: null,
      firstFour: null,
      success: false,
      error: String(error),
    };
  }
}

export const livePredictorRouter = router({
  /**
   * Get model status and availability
   */
  modelStatus: publicProcedure.query(() => {
    const status = mlModelService.getStatus();
    return status;
  }),

  /**
   * Get today's meets
   */
  meets: publicProcedure.query(async () => {
    try {
      const races = await getTodayRacesWithCache();
      
      // Extract unique meets
      const meetsMap = new Map<string, any>();
      
      races.forEach((race: any) => {
        const meetId = race.meetId || race.meet_id || race.venue;
        const meetName = race.meetName || race.meet_name || race.venue;
        
        if (meetId && !meetsMap.has(meetId)) {
          meetsMap.set(meetId, {
            id: meetId,
            name: meetName,
            venue: race.venue,
            date: race.date,
          });
        }
      });
      
      return Array.from(meetsMap.values());
    } catch (error) {
      console.error("Error fetching meets:", error);
      return [];
    }
  }),

  /**
   * Get races for a specific meet
   */
  races: publicProcedure
    .input(z.object({ meetId: z.string() }))
    .query(async ({ input }) => {
      try {
        const races = await getTodayRacesWithCache();
        
        return races
          .filter((race: any) => {
            const meetId = race.meetId || race.meet_id || race.venue;
            return meetId === input.meetId;
          })
          .map((race: any) => ({
            id: race.raceId || race.race_id || race.id,
            number: race.raceNumber || race.race_number || race.number,
            time: race.time,
            name: race.name,
            distance: race.distance,
            conditions: race.conditions,
          }));
      } catch (error) {
        console.error("Error fetching races:", error);
        return [];
      }
    }),

  /**
   * Get horses for a specific race
   */
  horses: publicProcedure
    .input(
      z.object({
        meetId: z.string(),
        raceNumber: z.number(),
      })
    )
    .query(async ({ input }) => {
      try {
        const races = await getTodayRacesWithCache();
        
        const race = races.find((r: any) => {
          const meetId = r.meetId || r.meet_id || r.venue;
          const raceNum = r.raceNumber || r.race_number || r.number;
          return meetId === input.meetId && raceNum === input.raceNumber;
        });
        
        if (!race || !race.horses) {
          return [];
        }
        
        return race.horses.map((horse: any) => ({
          id: horse.id || horse.number,
          name: horse.name || horse.horse_name,
          number: horse.number,
          odds: horse.odds || 0,
          weight: horse.weight || 50,
          form_rating: horse.form_rating || 50,
          jockey: horse.jockey,
          trainer: horse.trainer,
        }));
      } catch (error) {
        console.error("Error fetching horses:", error);
        return [];
      }
    }),

  /**
   * Get live predictions for a race using ML models
   */
  predict: publicProcedure
    .input(PredictionRequestSchema)
    .mutation(async ({ input }) => {
      try {
        // Use ML models for prediction
        const result = await mlModelService.predictRace(input.horses);
        
        return {
          ...result,
          meetId: input.meetId,
          raceNumber: input.raceNumber,
          timestamp: new Date(),
        };
      } catch (error) {
        console.error("Prediction error:", error);
        return {
          predictions: [],
          trifecta: null,
          firstFour: null,
          success: false,
          error: String(error),
          meetId: input.meetId,
          raceNumber: input.raceNumber,
          timestamp: new Date(),
        };
      }
    }),

  /**
   * Quick predict - simplified endpoint using ML models
   */
  quickPredict: publicProcedure
    .input(
      z.object({
        meetId: z.string(),
        raceNumber: z.number(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const races = await getTodayRacesWithCache();
        
        const race = races.find((r: any) => {
          const meetId = r.meetId || r.meet_id || r.venue;
          const raceNum = r.raceNumber || r.race_number || r.number;
          return meetId === input.meetId && raceNum === input.raceNumber;
        });
        
        if (!race || !race.horses) {
          return {
            success: false,
            error: "Race not found",
            predictions: [],
            trifecta: null,
            firstFour: null,
          };
        }
        
        const horsesData = race.horses.map((horse: any) => ({
          id: horse.id || horse.number,
          name: horse.name || horse.horse_name,
          odds: horse.odds || 0,
          weight: horse.weight || 50,
          form_rating: horse.form_rating || 50,
        }));
        
        // Use ML models for prediction
        const result = await mlModelService.predictRace(horsesData);
        
        return {
          ...result,
          meetId: input.meetId,
          raceNumber: input.raceNumber,
          raceInfo: {
            name: race.name,
            time: race.time,
            distance: race.distance,
          },
          timestamp: new Date(),
        };
      } catch (error) {
        console.error("Quick predict error:", error);
        return {
          success: false,
          error: String(error),
          predictions: [],
          trifecta: null,
          firstFour: null,
          meetId: input.meetId,
          raceNumber: input.raceNumber,
          timestamp: new Date(),
        };
      }
    }),
});

