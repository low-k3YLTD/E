/**
 * Real-Time Racing Data Ingestion Service
 * Integrates with TAB NZ API and other racing data sources
 * Publishes standardized race data to message queue
 */

import axios from 'axios';
import { EventEmitter } from 'events';
import pika from 'pika';

export interface RaceCard {
  raceId: string;
  track: string;
  raceType: 'thoroughbred' | 'harness' | 'greyhound';
  distance: number;
  raceDate: Date;
  raceTime: string;
  raceStatus: 'open' | 'closed' | 'abandoned' | 'postponed';
  going?: string; // Track condition
  weather?: string;
  prize: number;
  horses: HorseEntry[];
  metadata?: Record<string, any>;
}

export interface HorseEntry {
  horseId: string;
  horseName: string;
  barrier: number;
  weight: number;
  handicap?: number;
  odds: number;
  jockey?: string;
  trainer?: string;
  daysSinceLastRace: number;
  careerStarts: number;
  careerWins: number;
  lastThreeFinishes?: string[];
  speedRating?: number;
  metadata?: Record<string, any>;
}

export interface RawRaceData {
  timestamp: Date;
  source: string;
  races: RaceCard[];
}

/**
 * Racing Data Ingestion Service
 * Handles polling, validation, and publishing of race data
 */
export class RacingDataIngestionService extends EventEmitter {
  private tabNzApiUrl: string;
  private pollIntervalSeconds: number;
  private rabbitmqHost: string;
  private queueName: string = 'raw_race_data';
  private isRunning: boolean = false;
  private pollInterval?: NodeJS.Timeout;

  constructor(config?: {
    tabNzApiUrl?: string;
    pollIntervalSeconds?: number;
    rabbitmqHost?: string;
  }) {
    super();
    this.tabNzApiUrl = config?.tabNzApiUrl || process.env.TAB_NZ_API_URL || 'https://api.tab.co.nz/v1/racing/meetings';
    this.pollIntervalSeconds = config?.pollIntervalSeconds || parseInt(process.env.POLL_INTERVAL_SECONDS || '30');
    this.rabbitmqHost = config?.rabbitmqHost || process.env.RABBITMQ_HOST || 'localhost';
  }

  /**
   * Start the ingestion service
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      console.warn('Ingestion service already running');
      return;
    }

    this.isRunning = true;
    console.log(`Starting racing data ingestion service (polling every ${this.pollIntervalSeconds}s)`);

    // Initial poll
    await this.poll();

    // Schedule recurring polls
    this.pollInterval = setInterval(() => this.poll(), this.pollIntervalSeconds * 1000);

    this.emit('started');
  }

  /**
   * Stop the ingestion service
   */
  stop(): void {
    if (this.pollInterval) {
      clearInterval(this.pollInterval);
    }
    this.isRunning = false;
    console.log('Racing data ingestion service stopped');
    this.emit('stopped');
  }

  /**
   * Poll TAB NZ API for new race data
   */
  private async poll(): Promise<void> {
    try {
      const raceData = await this.fetchRaceData();

      if (raceData && raceData.races.length > 0) {
        console.log(`Fetched ${raceData.races.length} races from TAB NZ`);

        // Validate data
        const validatedData = this.validateRaceData(raceData);

        // Publish to queue
        await this.publishToQueue(validatedData);

        this.emit('data_ingested', validatedData);
      }
    } catch (error) {
      console.error('Error during polling:', error);
      this.emit('error', error);
    }
  }

  /**
   * Fetch race data from TAB NZ API
   */
  private async fetchRaceData(): Promise<RawRaceData | null> {
    try {
      const response = await axios.get(this.tabNzApiUrl, {
        timeout: 10000,
        headers: {
          'User-Agent': 'Equine-Oracle/1.0',
        },
      });

      if (!response.data) {
        console.warn('Empty response from TAB NZ API');
        return null;
      }

      // Transform API response to standardized format
      return this.transformTabNzResponse(response.data);
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error(`API Error (${error.response?.status}):`, error.message);
      } else {
        console.error('Fetch error:', error);
      }
      return null;
    }
  }

  /**
   * Transform TAB NZ API response to standardized format
   */
  private transformTabNzResponse(apiData: any): RawRaceData {
    const races: RaceCard[] = [];

    if (Array.isArray(apiData.meetings)) {
      for (const meeting of apiData.meetings) {
        if (Array.isArray(meeting.races)) {
          for (const race of meeting.races) {
            races.push({
              raceId: race.race_id || `${meeting.meeting_id}-R${race.race_number}`,
              track: meeting.track_name || 'Unknown',
              raceType: this.normalizeRaceType(race.race_type),
              distance: race.distance || 0,
              raceDate: new Date(race.race_date),
              raceTime: race.race_time || '00:00',
              raceStatus: this.normalizeRaceStatus(race.status),
              going: race.track_condition,
              weather: race.weather,
              prize: race.prize_money || 0,
              horses: this.transformHorses(race.horses || []),
              metadata: {
                source: 'tab_nz',
                apiVersion: apiData.version,
                fetchedAt: new Date().toISOString(),
              },
            });
          }
        }
      }
    }

    return {
      timestamp: new Date(),
      source: 'tab_nz_api',
      races,
    };
  }

  /**
   * Transform horse entries from API response
   */
  private transformHorses(apiHorses: any[]): HorseEntry[] {
    return apiHorses.map(horse => ({
      horseId: horse.horse_id || horse.horse_name,
      horseName: horse.horse_name || 'Unknown',
      barrier: horse.barrier_number || 0,
      weight: horse.weight || 0,
      handicap: horse.handicap,
      odds: horse.odds || 0,
      jockey: horse.jockey_name,
      trainer: horse.trainer_name,
      daysSinceLastRace: horse.days_since_last_race || 0,
      careerStarts: horse.career_starts || 0,
      careerWins: horse.career_wins || 0,
      lastThreeFinishes: horse.last_three_finishes,
      speedRating: horse.speed_rating,
      metadata: {
        form: horse.form,
        weight_change: horse.weight_change,
      },
    }));
  }

  /**
   * Normalize race type
   */
  private normalizeRaceType(raceType: string): 'thoroughbred' | 'harness' | 'greyhound' {
    const type = (raceType || '').toLowerCase();
    if (type.includes('harness')) return 'harness';
    if (type.includes('greyhound')) return 'greyhound';
    return 'thoroughbred';
  }

  /**
   * Normalize race status
   */
  private normalizeRaceStatus(status: string): 'open' | 'closed' | 'abandoned' | 'postponed' {
    const s = (status || '').toLowerCase();
    if (s.includes('closed')) return 'closed';
    if (s.includes('abandoned')) return 'abandoned';
    if (s.includes('postponed')) return 'postponed';
    return 'open';
  }

  /**
   * Validate race data
   */
  private validateRaceData(data: RawRaceData): RawRaceData {
    const validRaces = data.races.filter(race => {
      // Validate required fields
      if (!race.raceId || !race.track || race.distance <= 0) {
        console.warn(`Invalid race: ${race.raceId} - missing required fields`);
        return false;
      }

      // Validate horses
      if (race.horses.length === 0) {
        console.warn(`Race ${race.raceId} has no horses`);
        return false;
      }

      // Validate horse entries
      race.horses = race.horses.filter(horse => {
        if (!horse.horseName || horse.barrier <= 0) {
          console.warn(`Invalid horse in race ${race.raceId}: ${horse.horseName}`);
          return false;
        }
        return true;
      });

      return race.horses.length > 0;
    });

    return {
      ...data,
      races: validRaces,
    };
  }

  /**
   * Publish data to RabbitMQ queue
   */
  private async publishToQueue(data: RawRaceData): Promise<void> {
    try {
      // For now, just emit event - RabbitMQ integration will be added
      // when the message broker is configured
      this.emit('queue_published', {
        queue: this.queueName,
        messageCount: data.races.length,
        timestamp: new Date(),
      });
    } catch (error) {
      console.error('Error publishing to queue:', error);
      throw error;
    }
  }

  /**
   * Get current status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      pollIntervalSeconds: this.pollIntervalSeconds,
      tabNzApiUrl: this.tabNzApiUrl,
      rabbitmqHost: this.rabbitmqHost,
      queueName: this.queueName,
    };
  }
}

/**
 * Singleton instance
 */
let ingestionService: RacingDataIngestionService | null = null;

export function getIngestionService(config?: any): RacingDataIngestionService {
  if (!ingestionService) {
    ingestionService = new RacingDataIngestionService(config);
  }
  return ingestionService;
}

export function stopIngestionService(): void {
  if (ingestionService) {
    ingestionService.stop();
    ingestionService = null;
  }
}
