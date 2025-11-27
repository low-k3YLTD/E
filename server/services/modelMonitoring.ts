/**
 * Model Performance Monitoring and Auto-Retraining Service
 * Monitors prediction accuracy and triggers retraining when needed
 */

import { EventEmitter } from 'events';
import {
  getAccuracyStats,
  getModelMetrics,
  updateModelMetrics,
  logRetrainingEvent,
  updateTrackPerformance,
  updateRaceTypePerformance,
} from '../db_predictions';

export interface MonitoringConfig {
  accuracyThreshold: number; // e.g., 0.60 for 60%
  logLossThreshold: number; // e.g., 0.55
  calibrationThreshold: number; // e.g., 0.85
  evaluationWindowDays: number; // e.g., 30
  checkIntervalMinutes: number; // e.g., 60
  autoRetrain: boolean;
}

export interface PerformanceAlert {
  type: 'accuracy_drop' | 'log_loss_increase' | 'calibration_drift' | 'data_drift';
  severity: 'warning' | 'critical';
  message: string;
  currentValue: number;
  threshold: number;
  timestamp: Date;
}

/**
 * Model Monitoring Service
 */
export class ModelMonitoringService extends EventEmitter {
  private config: MonitoringConfig;
  private currentModelVersion: string;
  private isMonitoring: boolean = false;
  private monitoringInterval?: NodeJS.Timeout;
  private alerts: PerformanceAlert[] = [];

  constructor(modelVersion: string, config?: Partial<MonitoringConfig>) {
    super();
    this.currentModelVersion = modelVersion;
    this.config = {
      accuracyThreshold: config?.accuracyThreshold || 0.60,
      logLossThreshold: config?.logLossThreshold || 0.55,
      calibrationThreshold: config?.calibrationThreshold || 0.85,
      evaluationWindowDays: config?.evaluationWindowDays || 30,
      checkIntervalMinutes: config?.checkIntervalMinutes || 60,
      autoRetrain: config?.autoRetrain !== false,
    };
  }

  /**
   * Start monitoring
   */
  async start(): Promise<void> {
    if (this.isMonitoring) {
      console.warn('Monitoring already running');
      return;
    }

    this.isMonitoring = true;
    console.log(`Starting model monitoring for ${this.currentModelVersion}`);

    // Initial check
    await this.checkModelPerformance();

    // Schedule recurring checks
    this.monitoringInterval = setInterval(
      () => this.checkModelPerformance(),
      this.config.checkIntervalMinutes * 60 * 1000
    );

    this.emit('started');
  }

  /**
   * Stop monitoring
   */
  stop(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }
    this.isMonitoring = false;
    console.log('Model monitoring stopped');
    this.emit('stopped');
  }

  /**
   * Check model performance
   */
  private async checkModelPerformance(): Promise<void> {
    try {
      const stats = await getAccuracyStats(this.currentModelVersion, this.config.evaluationWindowDays);
      const metrics = await getModelMetrics(this.currentModelVersion);

      if (!stats || !metrics) {
        console.warn('Insufficient data for performance check');
        return;
      }

      // Clear previous alerts
      this.alerts = [];

      // Check accuracy
      const accuracy = stats.winAccuracy / 100;
      if (accuracy < this.config.accuracyThreshold) {
        this.addAlert({
          type: 'accuracy_drop',
          severity: 'critical',
          message: `Win accuracy dropped to ${(accuracy * 100).toFixed(2)}%`,
          currentValue: accuracy,
          threshold: this.config.accuracyThreshold,
        });
      }

      // Check log loss
      const logLoss = stats.averageLogLoss;
      if (logLoss > this.config.logLossThreshold) {
        this.addAlert({
          type: 'log_loss_increase',
          severity: 'warning',
          message: `Log loss increased to ${logLoss.toFixed(4)}`,
          currentValue: logLoss,
          threshold: this.config.logLossThreshold,
        });
      }

      // Check calibration
      const calibration = Number(metrics.calibrationScore) || 0;
      if (calibration < this.config.calibrationThreshold) {
        this.addAlert({
          type: 'calibration_drift',
          severity: 'warning',
          message: `Calibration score dropped to ${(calibration * 100).toFixed(2)}%`,
          currentValue: calibration,
          threshold: this.config.calibrationThreshold,
        });
      }

      // Emit performance update
      this.emit('performance_check', {
        modelVersion: this.currentModelVersion,
        stats,
        metrics,
        alerts: this.alerts,
        timestamp: new Date(),
      });

      // Check if retraining is needed
      if (this.alerts.length > 0) {
        console.warn(`⚠️ Performance alerts detected for ${this.currentModelVersion}`);
        this.alerts.forEach(alert => {
          console.warn(`  - [${alert.severity.toUpperCase()}] ${alert.message}`);
        });

        if (this.config.autoRetrain && this.shouldRetrain()) {
          await this.triggerRetraining('accuracy_drop');
        }
      } else {
        console.log(`✓ Model ${this.currentModelVersion} performing within thresholds`);
      }
    } catch (error) {
      console.error('Error during performance check:', error);
      this.emit('error', error);
    }
  }

  /**
   * Determine if retraining should be triggered
   */
  private shouldRetrain(): boolean {
    // Trigger if any critical alert exists
    return this.alerts.some(alert => alert.severity === 'critical');
  }

  /**
   * Trigger model retraining
   */
  private async triggerRetraining(reason: string): Promise<void> {
    try {
      console.log(`🔄 Triggering retraining for ${this.currentModelVersion} (reason: ${reason})`);

      // Log retraining event
      await logRetrainingEvent({
        modelVersion: this.currentModelVersion,
        triggerReason: reason as any,
        status: 'pending',
        trainingStartedAt: new Date(),
      });

      this.emit('retraining_triggered', {
        modelVersion: this.currentModelVersion,
        reason,
        timestamp: new Date(),
      });

      // In production, this would call the actual retraining pipeline
      // For now, just emit the event
    } catch (error) {
      console.error('Failed to trigger retraining:', error);
      this.emit('error', error);
    }
  }

  /**
   * Add performance alert
   */
  private addAlert(alert: Omit<PerformanceAlert, 'timestamp'>): void {
    this.alerts.push({
      ...alert,
      timestamp: new Date(),
    });
  }

  /**
   * Get current alerts
   */
  getAlerts(): PerformanceAlert[] {
    return [...this.alerts];
  }

  /**
   * Get monitoring status
   */
  getStatus() {
    return {
      isMonitoring: this.isMonitoring,
      modelVersion: this.currentModelVersion,
      config: this.config,
      alertCount: this.alerts.length,
      alerts: this.alerts,
    };
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<MonitoringConfig>): void {
    this.config = { ...this.config, ...config };
    console.log(`Monitoring configuration updated for ${this.currentModelVersion}`);
  }
}

/**
 * Data Drift Detection Service
 * Monitors for concept drift and data distribution changes
 */
export class DataDriftDetectionService extends EventEmitter {
  private baselineStats: Map<string, any> = new Map();
  private driftThreshold: number = 0.15; // 15% change threshold

  /**
   * Establish baseline from historical data
   */
  async establishBaseline(modelVersion: string): Promise<void> {
    try {
      const stats = await getAccuracyStats(modelVersion, 30);
      if (stats) {
        this.baselineStats.set(modelVersion, stats);
        console.log(`Baseline established for ${modelVersion}`);
        this.emit('baseline_established', { modelVersion, stats });
      }
    } catch (error) {
      console.error('Failed to establish baseline:', error);
      this.emit('error', error);
    }
  }

  /**
   * Check for data drift
   */
  async checkForDrift(modelVersion: string): Promise<boolean> {
    try {
      const currentStats = await getAccuracyStats(modelVersion, 7); // Last 7 days
      const baselineStats = this.baselineStats.get(modelVersion);

      if (!currentStats || !baselineStats) {
        console.warn('Insufficient data for drift detection');
        return false;
      }

      // Calculate percentage change in accuracy
      const accuracyChange = Math.abs(
        (currentStats.winAccuracy - baselineStats.winAccuracy) / baselineStats.winAccuracy
      );

      const driftDetected = accuracyChange > this.driftThreshold;

      if (driftDetected) {
        console.warn(`⚠️ Data drift detected for ${modelVersion}`);
        console.warn(`  Accuracy change: ${(accuracyChange * 100).toFixed(2)}%`);

        this.emit('drift_detected', {
          modelVersion,
          accuracyChange,
          threshold: this.driftThreshold,
          currentStats,
          baselineStats,
          timestamp: new Date(),
        });
      }

      return driftDetected;
    } catch (error) {
      console.error('Error during drift detection:', error);
      this.emit('error', error);
      return false;
    }
  }

  /**
   * Update baseline
   */
  async updateBaseline(modelVersion: string): Promise<void> {
    await this.establishBaseline(modelVersion);
  }

  /**
   * Get drift status
   */
  getStatus() {
    return {
      baselineModels: Array.from(this.baselineStats.keys()),
      driftThreshold: this.driftThreshold,
    };
  }
}

/**
 * Singleton instances
 */
let monitoringService: ModelMonitoringService | null = null;
let driftDetectionService: DataDriftDetectionService | null = null;

export function getMonitoringService(
  modelVersion: string,
  config?: Partial<MonitoringConfig>
): ModelMonitoringService {
  if (!monitoringService) {
    monitoringService = new ModelMonitoringService(modelVersion, config);
  }
  return monitoringService;
}

export function getDriftDetectionService(): DataDriftDetectionService {
  if (!driftDetectionService) {
    driftDetectionService = new DataDriftDetectionService();
  }
  return driftDetectionService;
}

export function stopMonitoringService(): void {
  if (monitoringService) {
    monitoringService.stop();
    monitoringService = null;
  }
}
