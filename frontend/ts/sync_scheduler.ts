/**
 * Sync Scheduler - Manages automatic data synchronization with cron jobs
 * Handles scheduled syncs, retries, caching, and error recovery
 */

import { syncLiveRacecards } from './data_ingestion';

interface SyncJob {
  id: string;
  name: string;
  schedule: string; // cron expression
  lastRun?: Date;
  nextRun?: Date;
  status: 'idle' | 'running' | 'failed';
  errorCount: number;
  maxRetries: number;
}

interface SyncCache {
  date: string;
  data: any;
  timestamp: number;
  ttl: number; // time to live in milliseconds
}

class DataSyncScheduler {
  private jobs: Map<string, SyncJob> = new Map();
  private cache: Map<string, SyncCache> = new Map();
  private isInitialized = false;
  private cron: any; // Will be imported dynamically

  constructor() {
    this.initializeJobs();
  }

  /**
   * Initialize sync jobs
   */
  private initializeJobs(): void {
    // Job 1: Sync today's races every 30 minutes during racing hours (8 AM - 10 PM)
    this.jobs.set('sync-today', {
      id: 'sync-today',
      name: 'Sync Today\'s Races',
      schedule: '*/30 8-22 * * *', // Every 30 minutes, 8 AM to 10 PM
      status: 'idle',
      errorCount: 0,
      maxRetries: 3,
    });

    // Job 2: Sync tomorrow's races once daily at 11 PM
    this.jobs.set('sync-tomorrow', {
      id: 'sync-tomorrow',
      name: 'Sync Tomorrow\'s Races',
      schedule: '0 23 * * *', // 11 PM daily
      status: 'idle',
      errorCount: 0,
      maxRetries: 3,
    });

    // Job 3: Clear cache every 6 hours
    this.jobs.set('clear-cache', {
      id: 'clear-cache',
      name: 'Clear Sync Cache',
      schedule: '0 */6 * * *', // Every 6 hours
      status: 'idle',
      errorCount: 0,
      maxRetries: 1,
    });

    // Job 4: Health check every hour
    this.jobs.set('health-check', {
      id: 'health-check',
      name: 'Sync Health Check',
      schedule: '0 * * * *', // Every hour
      status: 'idle',
      errorCount: 0,
      maxRetries: 1,
    });
  }

  /**
   * Start the scheduler - initialize cron jobs
   */
  public async start(): Promise<void> {
    if (this.isInitialized) {
      console.log('[Sync Scheduler] Already initialized');
      return;
    }

    try {
      // Dynamically import node-cron
      this.cron = await import('node-cron');

      console.log('[Sync Scheduler] Starting scheduler...');

      // Schedule each job
      for (const [jobId, job] of this.jobs) {
        this.scheduleJob(job);
      }

      this.isInitialized = true;
      console.log('[Sync Scheduler] Scheduler initialized successfully');
      console.log(`[Sync Scheduler] ${this.jobs.size} jobs scheduled`);
    } catch (error) {
      console.error('[Sync Scheduler] Failed to initialize:', error);
      throw error;
    }
  }

  /**
   * Schedule a single job
   */
  private scheduleJob(job: SyncJob): void {
    try {
      this.cron.schedule(job.schedule, async () => {
        await this.executeJob(job);
      });

      console.log(`[Sync Scheduler] Job scheduled: ${job.name} (${job.schedule})`);
    } catch (error) {
      console.error(`[Sync Scheduler] Failed to schedule job ${job.name}:`, error);
    }
  }

  /**
   * Execute a sync job with retry logic
   */
  private async executeJob(job: SyncJob): Promise<void> {
    if (job.status === 'running') {
      console.log(`[Sync Scheduler] Job ${job.name} already running, skipping...`);
      return;
    }

    job.status = 'running';
    job.lastRun = new Date();

    try {
      switch (job.id) {
        case 'sync-today':
          await this.syncTodayWithRetry();
          job.errorCount = 0;
          break;

        case 'sync-tomorrow':
          await this.syncTomorrowWithRetry();
          job.errorCount = 0;
          break;

        case 'clear-cache':
          this.clearCache();
          job.errorCount = 0;
          break;

        case 'health-check':
          await this.healthCheck();
          job.errorCount = 0;
          break;

        default:
          console.warn(`[Sync Scheduler] Unknown job: ${job.id}`);
      }

      job.status = 'idle';
      console.log(`[Sync Scheduler] Job completed: ${job.name}`);
    } catch (error) {
      job.errorCount++;
      console.error(`[Sync Scheduler] Job failed (${job.errorCount}/${job.maxRetries}): ${job.name}`, error);

      if (job.errorCount >= job.maxRetries) {
        job.status = 'failed';
        console.error(`[Sync Scheduler] Job ${job.name} exceeded max retries`);
        // TODO: Send alert to admin
      } else {
        job.status = 'idle';
      }
    }
  }

  /**
   * Sync today's races with retry logic
   */
  private async syncTodayWithRetry(): Promise<void> {
    const cacheKey = `today-${new Date().toISOString().split('T')[0]}`;

    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      console.log('[Sync Scheduler] Using cached data for today\'s races');
      return;
    }

    try {
      const result = await syncLiveRacecards('today');

      if (result.success) {
        this.setCache(cacheKey, result, 30 * 60 * 1000); // 30 minute TTL
        console.log(`[Sync Scheduler] Successfully synced today's races: ${result.racesCount} races, ${result.horsesCount} horses`);
      } else {
        throw new Error(result.error || 'Unknown sync error');
      }
    } catch (error) {
      throw new Error(`Failed to sync today's races: ${error}`);
    }
  }

  /**
   * Sync tomorrow's races with retry logic
   */
  private async syncTomorrowWithRetry(): Promise<void> {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const cacheKey = `tomorrow-${tomorrow.toISOString().split('T')[0]}`;

    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      console.log('[Sync Scheduler] Using cached data for tomorrow\'s races');
      return;
    }

    try {
      const result = await syncLiveRacecards('tomorrow');

      if (result.success) {
        this.setCache(cacheKey, result, 6 * 60 * 60 * 1000); // 6 hour TTL
        console.log(`[Sync Scheduler] Successfully synced tomorrow's races: ${result.racesCount} races, ${result.horsesCount} horses`);
      } else {
        throw new Error(result.error || 'Unknown sync error');
      }
    } catch (error) {
      throw new Error(`Failed to sync tomorrow's races: ${error}`);
    }
  }

  /**
   * Health check - verify sync system is operational
   */
  private async healthCheck(): Promise<void> {
    const jobStats = {
      totalJobs: this.jobs.size,
      idleJobs: Array.from(this.jobs.values()).filter(j => j.status === 'idle').length,
      runningJobs: Array.from(this.jobs.values()).filter(j => j.status === 'running').length,
      failedJobs: Array.from(this.jobs.values()).filter(j => j.status === 'failed').length,
      cacheSize: this.cache.size,
    };

    console.log('[Sync Scheduler] Health Check:', jobStats);

    // Alert if too many failed jobs
    if (jobStats.failedJobs > 0) {
      console.warn('[Sync Scheduler] WARNING: Some jobs have failed');
      // TODO: Send alert to admin
    }
  }

  /**
   * Cache management - check if cache is valid
   */
  private isCacheValid(key: string): boolean {
    const cached = this.cache.get(key);
    if (!cached) return false;

    const age = Date.now() - cached.timestamp;
    const isValid = age < cached.ttl;

    if (!isValid) {
      this.cache.delete(key);
    }

    return isValid;
  }

  /**
   * Set cache entry
   */
  private setCache(key: string, data: any, ttl: number): void {
    this.cache.set(key, {
      date: new Date().toISOString(),
      data,
      timestamp: Date.now(),
      ttl,
    });

    console.log(`[Sync Scheduler] Cache set: ${key} (TTL: ${ttl / 1000}s)`);
  }

  /**
   * Clear expired cache entries
   */
  private clearCache(): void {
    let cleared = 0;
    const now = Date.now();

    for (const [key, entry] of this.cache) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
        cleared++;
      }
    }

    console.log(`[Sync Scheduler] Cache cleared: ${cleared} expired entries removed`);
  }

  /**
   * Get scheduler status
   */
  public getStatus(): {
    initialized: boolean;
    jobs: Array<{
      id: string;
      name: string;
      status: string;
      lastRun?: string;
      errorCount: number;
    }>;
    cacheSize: number;
  } {
    return {
      initialized: this.isInitialized,
      jobs: Array.from(this.jobs.values()).map(job => ({
        id: job.id,
        name: job.name,
        status: job.status,
        lastRun: job.lastRun?.toISOString(),
        errorCount: job.errorCount,
      })),
      cacheSize: this.cache.size,
    };
  }

  /**
   * Stop the scheduler
   */
  public stop(): void {
    console.log('[Sync Scheduler] Stopping scheduler...');
    this.isInitialized = false;
    // Note: node-cron doesn't provide a built-in stop method
    // This is a placeholder for graceful shutdown
  }
}

// Export singleton instance
export const syncScheduler = new DataSyncScheduler();
