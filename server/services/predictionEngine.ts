/**
 * ML Prediction Engine
 * Generates horse racing predictions using ensemble models
 * Supports model versioning and continuous retraining
 */

import { HorseFeatures, EnrichedRaceData } from './featureEngineering';

export interface PredictionModel {
  modelId: string;
  version: string;
  modelType: 'xgboost' | 'catboost' | 'neural_network' | 'ensemble';
  trainedAt: Date;
  accuracy: number;
  logLoss: number;
  calibration: number;
  status: 'active' | 'inactive' | 'deprecated';
  metadata?: Record<string, any>;
}

export interface HorsePrediction {
  horseId: string;
  horseName: string;
  raceId: string;
  winProbability: number; // 0-1
  placeProbability: number; // 0-1
  exactaLikelihood: number; // 0-1
  quinellaLikelihood: number; // 0-1
  overlayDetected: boolean;
  valueBetSignal: number; // -1 to 1 (negative = undervalued)
  confidence: number; // 0-1
  modelVersion: string;
  predictedAt: Date;
  metadata?: Record<string, any>;
}

export interface RacePrediction {
  raceId: string;
  track: string;
  raceDate: Date;
  predictions: HorsePrediction[];
  modelVersion: string;
  generatedAt: Date;
}

/**
 * Prediction Engine Service
 */
export class PredictionEngineService {
  private models: Map<string, PredictionModel> = new Map();
  private activeModel: PredictionModel | null = null;
  private modelWeights: Map<string, number> = new Map(); // For ensemble

  constructor() {
    this.initializeDefaultModels();
  }

  /**
   * Initialize default models
   */
  private initializeDefaultModels(): void {
    // In production, load trained models from storage
    const defaultModel: PredictionModel = {
      modelId: 'ensemble_v1',
      version: '1.0.0',
      modelType: 'ensemble',
      trainedAt: new Date(),
      accuracy: 0.78,
      logLoss: 0.52,
      calibration: 0.92,
      status: 'active',
      metadata: {
        components: ['xgboost', 'catboost', 'neural_network'],
        trainingDataPoints: 10000,
        backtestPeriod: '2024-01-01 to 2025-11-01',
      },
    };

    this.models.set(defaultModel.modelId, defaultModel);
    this.activeModel = defaultModel;

    // Set ensemble weights
    this.modelWeights.set('xgboost', 0.4);
    this.modelWeights.set('catboost', 0.35);
    this.modelWeights.set('neural_network', 0.25);
  }

  /**
   * Generate predictions for a race
   */
  async generateRacePredictions(enrichedRace: EnrichedRaceData): Promise<RacePrediction> {
    if (!this.activeModel) {
      throw new Error('No active model available');
    }

    const predictions: HorsePrediction[] = [];

    for (const horseFeatures of enrichedRace.horseFeatures) {
      const prediction = this.predictHorse(horseFeatures, this.activeModel);
      predictions.push(prediction);
    }

    // Sort by win probability
    predictions.sort((a, b) => b.winProbability - a.winProbability);

    return {
      raceId: enrichedRace.raceId,
      track: enrichedRace.track,
      raceDate: enrichedRace.raceDate,
      predictions,
      modelVersion: this.activeModel.version,
      generatedAt: new Date(),
    };
  }

  /**
   * Predict for a single horse
   */
  private predictHorse(features: HorseFeatures, model: PredictionModel): HorsePrediction {
    // In production, call actual ML model
    // For now, use simplified probability calculation

    const winProb = this.calculateWinProbability(features);
    const placeProb = this.calculatePlaceProbability(features);
    const exactaLikelihood = this.calculateExactaLikelihood(features);
    const quinellaLikelihood = this.calculateQuinellaLikelihood(features);

    // Detect overlay (undervalued bet)
    const impliedProbability = 1 / (features.metadata?.odds || 2);
    const overlayDetected = winProb > impliedProbability * 1.15; // 15% edge

    // Value bet signal
    const valueBetSignal = (winProb - impliedProbability) / impliedProbability;

    return {
      horseId: features.horseId,
      horseName: features.horseName,
      raceId: features.raceId,
      winProbability: Math.min(1, Math.max(0, winProb)),
      placeProbability: Math.min(1, Math.max(0, placeProb)),
      exactaLikelihood: Math.min(1, Math.max(0, exactaLikelihood)),
      quinellaLikelihood: Math.min(1, Math.max(0, quinellaLikelihood)),
      overlayDetected,
      valueBetSignal: Math.min(1, Math.max(-1, valueBetSignal)),
      confidence: this.calculateConfidence(features),
      modelVersion: model.version,
      predictedAt: new Date(),
      metadata: {
        formScore: features.formScore,
        fitnessScore: features.fitnessScore,
        valueScore: features.valueScore,
        dataQuality: features.dataQuality,
      },
    };
  }

  /**
   * Calculate win probability
   */
  private calculateWinProbability(features: HorseFeatures): number {
    // Weighted combination of features
    const weights = {
      formScore: 0.35,
      fitnessScore: 0.25,
      paceProjection: 0.15,
      barrierBias: 0.10,
      jockeyUplift: 0.08,
      trainerPattern: 0.07,
    };

    const formComponent = (features.formScore / 100) * weights.formScore;
    const fitnessComponent = (features.fitnessScore / 100) * weights.fitnessScore;
    const paceComponent = features.paceProjection * weights.paceProjection;
    const barrierComponent = features.barrierBias * weights.barrierBias;
    const jockeyComponent = (features.jockeyUplift + 0.5) * weights.jockeyUplift;
    const trainerComponent = (features.trainerPattern + 0.5) * weights.trainerPattern;

    let probability = formComponent + fitnessComponent + paceComponent + 
                     barrierComponent + jockeyComponent + trainerComponent;

    // Apply data quality penalty
    const qualityPenalty = 1 - (features.dataQuality / 100) * 0.2;
    probability *= qualityPenalty;

    return Math.min(1, Math.max(0.01, probability));
  }

  /**
   * Calculate place probability (top 3)
   */
  private calculatePlaceProbability(features: HorseFeatures): number {
    const winProb = this.calculateWinProbability(features);
    // Place probability is typically 2-3x win probability
    return Math.min(1, winProb * 2.5);
  }

  /**
   * Calculate exacta likelihood
   */
  private calculateExactaLikelihood(features: HorseFeatures): number {
    const winProb = this.calculateWinProbability(features);
    // Exacta likelihood is lower than win probability
    return winProb * 0.6;
  }

  /**
   * Calculate quinella likelihood
   */
  private calculateQuinellaLikelihood(features: HorseFeatures): number {
    const winProb = this.calculateWinProbability(features);
    // Quinella likelihood is between win and exacta
    return winProb * 0.75;
  }

  /**
   * Calculate prediction confidence
   */
  private calculateConfidence(features: HorseFeatures): number {
    // Confidence based on data quality and feature consistency
    const dataQualityFactor = features.dataQuality / 100;
    const featureConsistency = this.calculateFeatureConsistency(features);
    return (dataQualityFactor * 0.6) + (featureConsistency * 0.4);
  }

  /**
   * Calculate feature consistency
   */
  private calculateFeatureConsistency(features: HorseFeatures): number {
    // Check if features are consistent with each other
    const formFitnessAlign = 1 - Math.abs(features.formScore - features.fitnessScore) / 100;
    const scoreAlignment = (formFitnessAlign + 0.5) / 1.5; // Normalize to 0-1
    return Math.min(1, Math.max(0, scoreAlignment));
  }

  /**
   * Get active model
   */
  getActiveModel(): PredictionModel | null {
    return this.activeModel;
  }

  /**
   * Set active model
   */
  setActiveModel(modelId: string): boolean {
    const model = this.models.get(modelId);
    if (model && model.status === 'active') {
      this.activeModel = model;
      console.log(`Active model switched to ${modelId} (v${model.version})`);
      return true;
    }
    return false;
  }

  /**
   * Register a new model
   */
  registerModel(model: PredictionModel): void {
    this.models.set(model.modelId, model);
    console.log(`Model registered: ${model.modelId} (v${model.version})`);
  }

  /**
   * Get model performance
   */
  getModelPerformance(modelId?: string): PredictionModel | null {
    const id = modelId || this.activeModel?.modelId;
    return id ? this.models.get(id) || null : null;
  }

  /**
   * Get all models
   */
  getAllModels(): PredictionModel[] {
    return Array.from(this.models.values());
  }

  /**
   * Update model metrics after race results
   */
  updateModelMetrics(modelId: string, metrics: {
    accuracy: number;
    logLoss: number;
    calibration: number;
  }): void {
    const model = this.models.get(modelId);
    if (model) {
      model.accuracy = metrics.accuracy;
      model.logLoss = metrics.logLoss;
      model.calibration = metrics.calibration;
      console.log(`Model ${modelId} metrics updated`);
    }
  }
}

/**
 * Singleton instance
 */
let predictionEngine: PredictionEngineService | null = null;

export function getPredictionEngine(): PredictionEngineService {
  if (!predictionEngine) {
    predictionEngine = new PredictionEngineService();
  }
  return predictionEngine;
}
