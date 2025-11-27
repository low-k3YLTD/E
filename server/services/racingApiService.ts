/**
 * Racing API Service
 * Integrates with theracingapi.com for live NZ/AU thoroughbred races
 * Includes caching, rate limiting, and error handling
 */

import { getDb } from "../db";
import { racingMeetings, racingEvents, racingHorses, apiRateLimits } from "../../drizzle/schema";
import { eq, and, gte } from "drizzle-orm";

const RACING_API_BASE = "https://api.theracingapi.com/v1";
const RACING_API_KEY = process.env.RACING_API_KEY || "";
const RATE_LIMIT_PER_MINUTE = 100;
const CACHE_DURATION_MINUTES = 60;

interface RacingApiMeeting {
  id: string;
  country: string;
  venue: string;
  date: string;
  races: number;
}

interface RacingApiEvent {
  id: string;
  race_number: number;
  name: string;
  distance: number;
  conditions: string;
  scheduled_time: string;
  status: string;
  horses: number;
}

interface RacingApiHorse {
  id: string;
  number: number;
  name: string;
  odds: string;
  jockey: string;
  trainer: string;
  weight: number;
  status: string;
}

class RacingApiService {
  private cache: Map<string, { data: any; timestamp: number }> = new Map();

  /**
   * Check if we've exceeded rate limits
   */
  async checkRateLimit(): Promise<boolean> {
    const db = await getDb();
    if (!db) return false;

    try {
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

      const limit = await db
        .select()
        .from(apiRateLimits)
        .where(eq(apiRateLimits.apiName, "racing_api"))
        .limit(1);

      if (limit.length === 0) {
        // Create new rate limit record
        await db.insert(apiRateLimits).values({
          apiName: "racing_api",
          requestsThisHour: 1,
          requestsToday: 1,
        });
        return true;
      }

      const record = limit[0];
      const lastResetHour = new Date(record.lastResetHour);
      const lastResetDay = new Date(record.lastResetDay);

      // Reset hourly counter if needed
      let requestsThisHour = record.requestsThisHour;
      if (now.getTime() - lastResetHour.getTime() > 60 * 60 * 1000) {
        requestsThisHour = 0;
      }

      // Reset daily counter if needed
      let requestsToday = record.requestsToday;
      if (now.getTime() - lastResetDay.getTime() > 24 * 60 * 60 * 1000) {
        requestsToday = 0;
      }

      // Check limits
      if (requestsThisHour >= RATE_LIMIT_PER_MINUTE) {
        console.warn("[Racing API] Rate limit exceeded this hour");
        return false;
      }

      // Update counters
      await db
        .update(apiRateLimits)
        .set({
          requestsThisHour: requestsThisHour + 1,
          requestsToday: requestsToday + 1,
          lastResetHour: requestsThisHour >= RATE_LIMIT_PER_MINUTE - 1 ? now : lastResetHour,
          lastResetDay: requestsToday >= 1000 ? now : lastResetDay,
        })
        .where(eq(apiRateLimits.apiName, "racing_api"));

      return true;
    } catch (error) {
      console.error("[Racing API] Error checking rate limit:", error);
      return true; // Allow request if we can't check
    }
  }

  /**
   * Fetch meetings for NZ/AU
   */
  async getMeetings(country: string = "NZ"): Promise<RacingApiMeeting[]> {
    const cacheKey = `meetings_${country}`;

    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION_MINUTES * 60 * 1000) {
      return cached.data;
    }

    // Check rate limit
    if (!(await this.checkRateLimit())) {
      console.warn("[Racing API] Rate limit exceeded, returning cached data");
      return cached?.data || [];
    }

    try {
      const response = await fetch(`${RACING_API_BASE}/racing/meetings?country=${country}`, {
        headers: {
          "X-API-Key": RACING_API_KEY,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Racing API error: ${response.statusText}`);
      }

      const data = await response.json();
      const meetings = data.meetings || [];

      // Cache the result
      this.cache.set(cacheKey, { data: meetings, timestamp: Date.now() });

      // Store in database
      const db = await getDb();
      if (db && meetings.length > 0) {
        for (const meeting of meetings) {
          await db
            .insert(racingMeetings)
            .values({
              racingApiId: meeting.id,
              country: meeting.country,
              venue: meeting.venue,
              date: meeting.date,
              racesCount: meeting.races,
            })
            .onDuplicateKeyUpdate({ set: { racesCount: meeting.races } });
        }
      }

      return meetings;
    } catch (error) {
      console.error("[Racing API] Error fetching meetings:", error);
      return cached?.data || [];
    }
  }

  /**
   * Fetch races for a meeting
   */
  async getRaces(meetingId: string): Promise<RacingApiEvent[]> {
    const cacheKey = `races_${meetingId}`;

    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION_MINUTES * 60 * 1000) {
      return cached.data;
    }

    // Check rate limit
    if (!(await this.checkRateLimit())) {
      return cached?.data || [];
    }

    try {
      const response = await fetch(`${RACING_API_BASE}/racing/events/${meetingId}`, {
        headers: {
          "X-API-Key": RACING_API_KEY,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Racing API error: ${response.statusText}`);
      }

      const data = await response.json();
      const races = data.events || [];

      // Cache the result
      this.cache.set(cacheKey, { data: races, timestamp: Date.now() });

      // Store in database
      const db = await getDb();
      if (db && races.length > 0) {
        for (const race of races) {
          await db
            .insert(racingEvents)
            .values({
              racingApiId: race.id,
              meetingId: parseInt(meetingId),
              raceNumber: race.race_number,
              name: race.name,
              distance: race.distance,
              conditions: race.conditions,
              scheduledTime: race.scheduled_time,
              status: race.status,
              horsesCount: race.horses,
            })
            .onDuplicateKeyUpdate({ set: { status: race.status, horsesCount: race.horses } });
        }
      }

      return races;
    } catch (error) {
      console.error("[Racing API] Error fetching races:", error);
      return cached?.data || [];
    }
  }

  /**
   * Fetch horses for a race
   */
  async getHorses(raceId: string): Promise<RacingApiHorse[]> {
    const cacheKey = `horses_${raceId}`;

    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION_MINUTES * 60 * 1000) {
      return cached.data;
    }

    // Check rate limit
    if (!(await this.checkRateLimit())) {
      return cached?.data || [];
    }

    try {
      const response = await fetch(`${RACING_API_BASE}/racing/horses/${raceId}`, {
        headers: {
          "X-API-Key": RACING_API_KEY,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Racing API error: ${response.statusText}`);
      }

      const data = await response.json();
      const horses = data.horses || [];

      // Cache the result
      this.cache.set(cacheKey, { data: horses, timestamp: Date.now() });

      // Store in database
      const db = await getDb();
      if (db && horses.length > 0) {
        for (const horse of horses) {
          await db
            .insert(racingHorses)
            .values({
              racingApiId: horse.id,
              eventId: parseInt(raceId),
              number: horse.number,
              name: horse.name,
              odds: horse.odds,
              jockey: horse.jockey,
              trainer: horse.trainer,
              weight: horse.weight,
              status: horse.status,
            })
            .onDuplicateKeyUpdate({
              set: { odds: horse.odds, status: horse.status },
            });
        }
      }

      return horses;
    } catch (error) {
      console.error("[Racing API] Error fetching horses:", error);
      return cached?.data || [];
    }
  }

  /**
   * Fetch race results
   */
  async getResults(raceId: string): Promise<any> {
    const cacheKey = `results_${raceId}`;

    // Check cache
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION_MINUTES * 60 * 1000) {
      return cached.data;
    }

    // Check rate limit
    if (!(await this.checkRateLimit())) {
      return cached?.data || null;
    }

    try {
      const response = await fetch(`${RACING_API_BASE}/racing/results/${raceId}`, {
        headers: {
          "X-API-Key": RACING_API_KEY,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`Racing API error: ${response.statusText}`);
      }

      const data = await response.json();

      // Cache the result
      this.cache.set(cacheKey, { data, timestamp: Date.now() });

      return data;
    } catch (error) {
      console.error("[Racing API] Error fetching results:", error);
      return cached?.data || null;
    }
  }

  /**
   * Clear cache for a specific key or all
   */
  clearCache(key?: string): void {
    if (key) {
      this.cache.delete(key);
    } else {
      this.cache.clear();
    }
  }

  /**
   * Get cache stats
   */
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }
}

export const racingApiService = new RacingApiService();
