/**
 * Horse Racing Feature Engineering Service
 * Computes predictive features from raw race data
 * Handles all horse racing-specific feature calculations
 */

import { RaceCard, HorseEntry } from './racingDataIngestion';

export interface HorseFeatures {
  horseId: string;
  horseName: string;
  raceId: string;
  // Form and performance features
  lastStartFigures: number;
  speedRating: number;
  parTime: number;
  classChange: number; // -1 (down), 0 (same), 1 (up)
  
  // Pace and distance
  paceProjection: number;
  distanceChangeEfficiency: number;
  distancePreference: number;
  
  // Track and conditions
  barrierBias: number;
  trackConditionPerformance: number;
  weatherPerformance: number;
  
  // Jockey and trainer
  jockeyUplift: number;
  trainerPattern: number;
  jockeyTrainerCombo: number;
  
  // Weight and handicap
  weightHandicap: number;
  weightChange: number;
  
  // Market signals
  oddsMovement: number;
  marketMomentum: number;
  smartMoneySignal: number;
  
  // Composite scores
  formScore: number; // 0-100
  fitnessScore: number; // 0-100
  valueScore: number; // -100 to 100 (negative = undervalued)
  
  // Metadata
  dataQuality: number; // 0-100
  lastUpdated: Date;
  metadata?: Record<string, any>;
}

export interface EnrichedRaceData {
  raceId: string;
  track: string;
  raceType: string;
  distance: number;
  raceDate: Date;
  going?: string;
  weather?: string;
  horseFeatures: HorseFeatures[];
  enrichedAt: Date;
}

/**
 * Feature Engineering Service
 */
export class FeatureEngineeringService {
  private historicalData: Map<string, any> = new Map();
  private trainerStats: Map<string, any> = new Map();
  private jockeyStats: Map<string, any> = new Map();

  /**
   * Enrich raw race data with engineered features
   */
  async enrichRaceData(race: RaceCard): Promise<EnrichedRaceData> {
    const horseFeatures: HorseFeatures[] = [];

    for (const horse of race.horses) {
      const features = this.computeHorseFeatures(horse, race);
      horseFeatures.push(features);
    }

    return {
      raceId: race.raceId,
      track: race.track,
      raceType: race.raceType,
      distance: race.distance,
      raceDate: race.raceDate,
      going: race.going,
      weather: race.weather,
      horseFeatures,
      enrichedAt: new Date(),
    };
  }

  /**
   * Compute all features for a single horse
   */
  private computeHorseFeatures(horse: HorseEntry, race: RaceCard): HorseFeatures {
    const horseId = horse.horseId;

    return {
      horseId,
      horseName: horse.horseName,
      raceId: race.raceId,
      
      // Form and performance
      lastStartFigures: this.computeLastStartFigures(horse),
      speedRating: horse.speedRating || 0,
      parTime: this.computeParTime(race.distance, race.raceType),
      classChange: this.computeClassChange(horse),
      
      // Pace and distance
      paceProjection: this.computePaceProjection(horse, race),
      distanceChangeEfficiency: this.computeDistanceChangeEfficiency(horse, race),
      distancePreference: this.computeDistancePreference(horse, race),
      
      // Track and conditions
      barrierBias: this.computeBarrierBias(horse.barrier, race.track),
      trackConditionPerformance: this.computeTrackConditionPerformance(horse, race.going),
      weatherPerformance: this.computeWeatherPerformance(horse, race.weather),
      
      // Jockey and trainer
      jockeyUplift: this.computeJockeyUplift(horse.jockey),
      trainerPattern: this.computeTrainerPattern(horse.trainer),
      jockeyTrainerCombo: this.computeJockeyTrainerCombo(horse.jockey, horse.trainer),
      
      // Weight and handicap
      weightHandicap: this.computeWeightHandicap(horse.weight, horse.handicap),
      weightChange: this.computeWeightChange(horse),
      
      // Market signals
      oddsMovement: this.computeOddsMovement(horse.odds),
      marketMomentum: this.computeMarketMomentum(horse.odds),
      smartMoneySignal: this.computeSmartMoneySignal(horse.odds),
      
      // Composite scores
      formScore: this.computeFormScore(horse),
      fitnessScore: this.computeFitnessScore(horse),
      valueScore: this.computeValueScore(horse),
      
      // Metadata
      dataQuality: this.computeDataQuality(horse),
      lastUpdated: new Date(),
      metadata: {
        careerStarts: horse.careerStarts,
        careerWins: horse.careerWins,
        winRate: horse.careerStarts > 0 ? (horse.careerWins / horse.careerStarts) * 100 : 0,
        daysSinceLastRace: horse.daysSinceLastRace,
      },
    };
  }

  /**
   * Last start figures (1-10 scale based on finishing position)
   */
  private computeLastStartFigures(horse: HorseEntry): number {
    if (!horse.lastThreeFinishes || horse.lastThreeFinishes.length === 0) {
      return 5; // Neutral
    }

    const lastFinish = horse.lastThreeFinishes[0];
    const position = parseInt(lastFinish) || 0;

    if (position === 0) return 10; // Win
    if (position === 1) return 9; // Second
    if (position === 2) return 8; // Third
    if (position <= 5) return 7;
    if (position <= 10) return 5;
    return 3;
  }

  /**
   * Par time for distance and race type
   */
  private computeParTime(distance: number, raceType: string): number {
    // Simplified par time calculation
    // In production, use historical track data
    const baseTime = distance / 10; // Rough estimate
    const typeMultiplier = raceType === 'harness' ? 1.2 : 1.0;
    return baseTime * typeMultiplier;
  }

  /**
   * Class change indicator
   */
  private computeClassChange(horse: HorseEntry): number {
    // -1 = down in class, 0 = same, 1 = up in class
    // In production, compare current race class to last race
    return 0; // Placeholder
  }

  /**
   * Pace projection for the race
   */
  private computePaceProjection(horse: HorseEntry, race: RaceCard): number {
    // Estimate pace based on barrier, speed rating, and field
    const barrierFactor = (11 - horse.barrier) / 10;
    const speedFactor = (horse.speedRating || 50) / 100;
    return (barrierFactor + speedFactor) / 2;
  }

  /**
   * Distance change efficiency
   */
  private computeDistanceChangeEfficiency(horse: HorseEntry, race: RaceCard): number {
    // How well horse performs at different distances
    // In production, analyze historical distance performance
    return 0.5; // Placeholder
  }

  /**
   * Distance preference
   */
  private computeDistancePreference(horse: HorseEntry, race: RaceCard): number {
    // Preference score for this specific distance
    // In production, use historical win rate at distance
    return 0.5; // Placeholder
  }

  /**
   * Barrier bias for track
   */
  private computeBarrierBias(barrier: number, track: string): number {
    // Different tracks have different barrier biases
    // In production, use track-specific statistics
    const trackBias: Record<string, number> = {
      'Ellerslie': 0.5,
      'Riccarton': 0.3,
      'Trentham': 0.4,
    };

    const baseBias = trackBias[track] || 0.5;
    const barrierFactor = barrier <= 5 ? 1 + (barrier / 10) : 1 - ((barrier - 5) / 20);
    return baseBias * barrierFactor;
  }

  /**
   * Track condition performance
   */
  private computeTrackConditionPerformance(horse: HorseEntry, going?: string): number {
    // Performance on different track conditions
    const conditionPreference: Record<string, number> = {
      'Good': 0.5,
      'Firm': 0.6,
      'Soft': 0.4,
      'Heavy': 0.3,
    };

    return conditionPreference[going || 'Good'] || 0.5;
  }

  /**
   * Weather performance
   */
  private computeWeatherPerformance(horse: HorseEntry, weather?: string): number {
    // Performance in different weather conditions
    return 0.5; // Placeholder
  }

  /**
   * Jockey uplift/downside
   */
  private computeJockeyUplift(jockey?: string): number {
    if (!jockey) return 0;

    // In production, use jockey statistics
    const jockeyStats = this.jockeyStats.get(jockey) || { winRate: 0.15 };
    return jockeyStats.winRate > 0.20 ? 0.3 : jockeyStats.winRate < 0.10 ? -0.2 : 0;
  }

  /**
   * Trainer pattern
   */
  private computeTrainerPattern(trainer?: string): number {
    if (!trainer) return 0;

    // In production, use trainer statistics
    const trainerStats = this.trainerStats.get(trainer) || { winRate: 0.15 };
    return trainerStats.winRate > 0.20 ? 0.3 : trainerStats.winRate < 0.10 ? -0.2 : 0;
  }

  /**
   * Jockey-trainer combination effect
   */
  private computeJockeyTrainerCombo(jockey?: string, trainer?: string): number {
    // Synergy between jockey and trainer
    if (!jockey || !trainer) return 0;
    return 0.1; // Placeholder
  }

  /**
   * Weight handicap adjustment
   */
  private computeWeightHandicap(weight: number, handicap?: number): number {
    // Normalize weight impact
    const baseWeight = 60; // kg
    const weightDiff = weight - baseWeight;
    const handicapFactor = (handicap || 0) / 100;
    return (weightDiff / 10) + handicapFactor;
  }

  /**
   * Weight change from last race
   */
  private computeWeightChange(horse: HorseEntry): number {
    // In production, compare to last race weight
    return 0; // Placeholder
  }

  /**
   * Odds movement signal
   */
  private computeOddsMovement(odds: number): number {
    // Detect if odds are shortening (positive signal) or lengthening
    // In production, track odds over time
    return 0; // Placeholder
  }

  /**
   * Market momentum
   */
  private computeMarketMomentum(odds: number): number {
    // Detect if horse is being backed or laid
    // In production, track betting volume and direction
    return 0; // Placeholder
  }

  /**
   * Smart money signal
   */
  private computeSmartMoneySignal(odds: number): number {
    // Detect professional/smart money backing
    // In production, analyze large bets and odds movement
    return 0; // Placeholder
  }

  /**
   * Overall form score (0-100)
   */
  private computeFormScore(horse: HorseEntry): number {
    const winRate = horse.careerStarts > 0 ? (horse.careerWins / horse.careerStarts) * 100 : 0;
    const recencyFactor = Math.max(0, 100 - (horse.daysSinceLastRace * 2));
    const formScore = (winRate * 0.6) + (recencyFactor * 0.4);
    return Math.min(100, Math.max(0, formScore));
  }

  /**
   * Fitness score (0-100)
   */
  private computeFitnessScore(horse: HorseEntry): number {
    // Based on days since last race and career activity
    const optimalGap = 14; // days
    const gapDiff = Math.abs(horse.daysSinceLastRace - optimalGap);
    const fitnessScore = 100 - (gapDiff * 2);
    return Math.min(100, Math.max(0, fitnessScore));
  }

  /**
   * Value score (-100 to 100)
   * Negative = undervalued, Positive = overvalued
   */
  private computeValueScore(horse: HorseEntry): number {
    // Compare model probability to market probability
    // In production, use trained model probabilities
    const impliedProbability = 1 / horse.odds;
    const formScore = this.computeFormScore(horse);
    const modelProbability = formScore / 100;
    
    const valueScore = ((modelProbability - impliedProbability) / impliedProbability) * 100;
    return Math.min(100, Math.max(-100, valueScore));
  }

  /**
   * Data quality score (0-100)
   */
  private computeDataQuality(horse: HorseEntry): number {
    let quality = 100;

    // Penalize missing data
    if (!horse.speedRating) quality -= 10;
    if (!horse.jockey) quality -= 5;
    if (!horse.trainer) quality -= 5;
    if (horse.careerStarts === 0) quality -= 20;
    if (!horse.lastThreeFinishes || horse.lastThreeFinishes.length === 0) quality -= 15;

    return Math.max(0, quality);
  }
}

/**
 * Singleton instance
 */
let featureService: FeatureEngineeringService | null = null;

export function getFeatureEngineeringService(): FeatureEngineeringService {
  if (!featureService) {
    featureService = new FeatureEngineeringService();
  }
  return featureService;
}
