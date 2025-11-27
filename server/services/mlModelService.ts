/**
 * ML Model Service
 * Bridges Node.js backend with Python ML models
 * Loads LightGBM ranker and ranking models for real predictions
 */

import { spawnSync } from "child_process";
import path from "path";
import fs from "fs";

interface HorseData {
  id: string;
  name: string;
  number?: number;
  odds?: number;
  weight?: number;
  form_rating?: number;
  jockey?: string;
  trainer?: string;
  [key: string]: any;
}

interface PredictionScore {
  horse_id: string;
  horse_name: string;
  score: number;
  confidence: number;
  odds: number;
  position?: number;
}

interface ModelPredictionResult {
  success: boolean;
  predictions: PredictionScore[];
  trifecta: {
    horses: string[];
    horse_ids: string[];
    confidence: number;
    description: string;
  } | null;
  firstFour: {
    horses: string[];
    horse_ids: string[];
    confidence: number;
    description: string;
  } | null;
  error?: string;
}

class MLModelService {
  private modelDir: string;
  private pythonScriptPath: string;
  private modelCache: Map<string, any> = new Map();
  private isInitialized: boolean = false;

  constructor() {
    // Use absolute path from project root
    const projectRoot = process.cwd();
    this.modelDir = path.join(projectRoot, "server", "models");
    this.pythonScriptPath = path.join(projectRoot, "server", "services", "predictionService.py");
  }

  /**
   * Initialize the service and verify models exist
   */
  async initialize(): Promise<boolean> {
    try {
      // Check if models exist
      const rankerPath = path.join(this.modelDir, "lightgbm_ranker_large.pkl");
      const rankingPath = path.join(this.modelDir, "ranking_model.pkl");

      if (!fs.existsSync(rankerPath) && !fs.existsSync(rankingPath)) {
        console.error("[MLModelService] No models found in", this.modelDir);
        return false;
      }

      console.log("[MLModelService] Models verified at", this.modelDir);
      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error("[MLModelService] Initialization error:", error);
      return false;
    }
  }

  /**
   * Generate predictions using Python ML models
   */
  async predictRace(horses: HorseData[]): Promise<ModelPredictionResult> {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }

      // Prepare horse data for prediction
      const horsesData = horses.map((horse) => ({
        id: horse.id || horse.number?.toString() || "unknown",
        name: horse.name || `Horse ${horse.number || "?"}`,
        odds: horse.odds || 0,
        weight: horse.weight || 50,
        form_rating: horse.form_rating || 50,
      }));

      // Call Python prediction service
      const result = await this.callPythonPredictor(horsesData);

      if (!result.success) {
        // Fallback to TypeScript-based scoring
        return this.fallbackPrediction(horsesData);
      }

      return result;
    } catch (error) {
      console.error("[MLModelService] Prediction error:", error);
      return this.fallbackPrediction(horses);
    }
  }

  /**
   * Call Python prediction service via subprocess
   */
  private async callPythonPredictor(
    horsesData: any[]
  ): Promise<ModelPredictionResult> {
    return new Promise((resolve) => {
      try {
        // Spawn Python process
        const python = spawnSync("python3", [this.pythonScriptPath], {
          input: JSON.stringify(horsesData),
          encoding: "utf-8",
          timeout: 10000, // 10 second timeout
          cwd: process.cwd(),
        });

        if (python.error) {
          console.error("[MLModelService] Python spawn error:", python.error);
          resolve(this.fallbackPrediction(horsesData));
          return;
        }

        if (python.status !== 0) {
          console.error("[MLModelService] Python error:", python.stderr);
          resolve(this.fallbackPrediction(horsesData));
          return;
        }

        // Parse Python output
        try {
          const output = python.stdout.trim();
          const jsonMatch = output.match(/\{[\s\S]*\}/);
          if (!jsonMatch) {
            console.error("[MLModelService] No JSON in output");
            resolve(this.fallbackPrediction(horsesData));
            return;
          }

          const result = JSON.parse(jsonMatch[0]);

          // Transform Python output to our format
          const predictions = (result.predictions || []).map(
            (p: any, idx: number) => ({
              horse_id: p.horse_id,
              horse_name: p.horse_name,
              score: p.score,
              confidence: p.confidence,
              odds: p.odds || 0,
              position: idx + 1,
            })
          );

          resolve({
            success: true,
            predictions,
            trifecta: result.trifecta
              ? {
                  horses: result.trifecta.horses,
                  horse_ids: result.trifecta.horse_ids,
                  confidence: result.trifecta.confidence,
                  description: result.trifecta.description,
                }
              : null,
            firstFour: result.firstFour
              ? {
                  horses: result.firstFour.horses,
                  horse_ids: result.firstFour.horse_ids,
                  confidence: result.firstFour.confidence,
                  description: result.firstFour.description,
                }
              : null,
          });
        } catch (parseError) {
          console.error("[MLModelService] Parse error:", parseError);
          resolve(this.fallbackPrediction(horsesData));
        }
      } catch (error) {
        console.error("[MLModelService] Call error:", error);
        resolve(this.fallbackPrediction(horsesData));
      }
    });
  }

  /**
   * Fallback TypeScript-based prediction when Python service unavailable
   */
  private fallbackPrediction(horses: any[]): ModelPredictionResult {
    try {
      const scored = horses.map((horse, idx) => {
        const weight = (horse.weight || 50) / 100;
        const odds = horse.odds || 1;
        const formRating = (horse.form_rating || 50) / 100;

        // Weighted scoring formula
        const baseScore = weight * 0.3 + (1 / (odds + 1)) * 0.4 + formRating * 0.3;
        const score = Math.max(0, Math.min(1, baseScore));

        return {
          horse_id: horse.id,
          horse_name: horse.name,
          score,
          confidence: Math.min(score * 100, 99.9),
          odds: horse.odds || 0,
          position: idx + 1,
        };
      });

      // Sort by score
      scored.sort((a, b) => b.score - a.score);

      const top3 = scored.slice(0, 3);
      const avgConfidence =
        top3.reduce((sum, p) => sum + p.confidence, 0) / top3.length;

      return {
        success: true,
        predictions: top3,
        trifecta: {
          horses: top3.map((p) => p.horse_name),
          horse_ids: top3.map((p) => p.horse_id),
          confidence: avgConfidence,
          description: `Boxed Trifecta: ${top3.map((p) => p.horse_name).join(", ")}`,
        },
        firstFour: {
          horses: top3.map((p) => p.horse_name),
          horse_ids: top3.map((p) => p.horse_id),
          confidence: avgConfidence,
          description: `First Four: ${top3.map((p) => p.horse_name).join(", ")}`,
        },
      };
    } catch (error) {
      console.error("[MLModelService] Fallback error:", error);
      return {
        success: false,
        predictions: [],
        trifecta: null,
        firstFour: null,
        error: String(error),
      };
    }
  }

  /**
   * Get model status
   */
  getStatus(): {
    initialized: boolean;
    modelsAvailable: string[];
    ready: boolean;
  } {
    const modelsAvailable: string[] = [];

    if (fs.existsSync(path.join(this.modelDir, "lightgbm_ranker_large.pkl"))) {
      modelsAvailable.push("lightgbm_ranker_large");
    }
    if (fs.existsSync(path.join(this.modelDir, "ranking_model.pkl"))) {
      modelsAvailable.push("ranking_model");
    }
    if (fs.existsSync(path.join(this.modelDir, "lightgbm_model.pkl"))) {
      modelsAvailable.push("lightgbm_model");
    }

    return {
      initialized: this.isInitialized,
      modelsAvailable,
      ready: modelsAvailable.length > 0,
    };
  }
}

// Export singleton instance
export const mlModelService = new MLModelService();

// Initialize on import
mlModelService.initialize().catch((error) => {
  console.error("[MLModelService] Failed to initialize:", error);
});

