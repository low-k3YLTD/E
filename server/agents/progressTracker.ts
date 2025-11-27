/**
 * Oracle Engine - Progress Tracker
 * 
 * This module tracks and updates the continuous prediction system's progress,
 * maintaining historical metrics and generating periodic status reports.
 * 
 * Features:
 * 1. Periodic progress updates (hourly, daily, weekly)
 * 2. Historical metrics tracking
 * 3. Performance trend analysis
 * 4. Automated progress logging
 * 5. Progress export for dashboards
 */

import { oracleEngineOrchestrator } from "./oracleEngineOrchestrator";
import { continuousPredictionAgent } from "./continuousPredictionAgent";
import { resultCollector } from "./resultCollector";
import { autoRetrainingEngine } from "./autoRetrainingEngine";

interface ProgressSnapshot {
  timestamp: Date;
  totalPredictions: number;
  correctPredictions: number;
  accuracy: number;
  totalResults: number;
  matchedAccuracy: number;
  modelVersion: string;
  systemUptime: number;
  memoryUsage: number;
  cpuUsage: number;
  errorPatterns: number;
}

interface ProgressTrend {
  period: "hourly" | "daily" | "weekly";
  startTime: Date;
  endTime: Date;
  snapshots: ProgressSnapshot[];
  averageAccuracy: number;
  accuracyTrend: "improving" | "stable" | "degrading";
  predictionsPerHour: number;
  resultsPerHour: number;
}

interface ProgressReport {
  generatedAt: Date;
  period: string;
  summary: {
    totalPredictions: number;
    totalResults: number;
    systemAccuracy: number;
    uptime: string;
    modelVersion: string;
  };
  trends: {
    accuracyTrend: string;
    predictionRate: number;
    resultCollectionRate: number;
  };
  performance: {
    bestAccuracy: number;
    worstAccuracy: number;
    averageAccuracy: number;
    accuracyImprovement: number;
  };
  recommendations: string[];
}

class ProgressTracker {
  private snapshots: ProgressSnapshot[] = [];
  private isTracking = false;
  private hourlySnapshots: ProgressSnapshot[] = [];
  private dailySnapshots: ProgressSnapshot[] = [];
  private weeklySnapshots: ProgressSnapshot[] = [];

  /**
   * Start progress tracking
   */
  async start(): Promise<void> {
    if (this.isTracking) {
      console.log("[Progress Tracker] Already tracking progress");
      return;
    }

    this.isTracking = true;
    console.log("[Progress Tracker] Starting progress tracking...");

    // Take initial snapshot
    await this.takeSnapshot();

    // Schedule hourly snapshots
    setInterval(() => {
      this.takeSnapshot().catch((error) => {
        console.error("[Progress Tracker] Error taking snapshot:", error);
      });
    }, 60 * 60 * 1000); // Every hour

    // Schedule daily progress reports
    setInterval(() => {
      this.generateDailyReport().catch((error) => {
        console.error("[Progress Tracker] Error generating daily report:", error);
      });
    }, 24 * 60 * 60 * 1000); // Every 24 hours

    // Schedule weekly progress reports
    setInterval(() => {
      this.generateWeeklyReport().catch((error) => {
        console.error("[Progress Tracker] Error generating weekly report:", error);
      });
    }, 7 * 24 * 60 * 60 * 1000); // Every 7 days

    console.log("[Progress Tracker] Progress tracking started");
  }

  /**
   * Stop progress tracking
   */
  stop(): void {
    this.isTracking = false;
    console.log("[Progress Tracker] Progress tracking stopped");
  }

  /**
   * Take a snapshot of current system state
   */
  private async takeSnapshot(): Promise<ProgressSnapshot> {
    try {
      const status = oracleEngineOrchestrator.getStatus();
      const agentMetrics = continuousPredictionAgent.getMetrics();
      const collectorMetrics = resultCollector.getMetrics();
      const retrainingMetrics = autoRetrainingEngine.getMetrics();

      const snapshot: ProgressSnapshot = {
        timestamp: new Date(),
        totalPredictions: agentMetrics.totalPredictions,
        correctPredictions: agentMetrics.correctPredictions,
        accuracy: agentMetrics.accuracy,
        totalResults: collectorMetrics.totalResultsCollected,
        matchedAccuracy: collectorMetrics.matchedAccuracy,
        modelVersion: retrainingMetrics.modelVersion,
        systemUptime: status.uptime,
        memoryUsage: this.getMemoryUsage(),
        cpuUsage: this.getCpuUsage(),
        errorPatterns: retrainingMetrics.errorPatterns.length,
      };

      this.snapshots.push(snapshot);
      this.hourlySnapshots.push(snapshot);

      // Keep only last 7 days of hourly snapshots
      if (this.hourlySnapshots.length > 168) {
        this.hourlySnapshots.shift();
      }

      console.log(
        `[Progress Tracker] Snapshot taken: ${(snapshot.accuracy * 100).toFixed(2)}% accuracy, ${snapshot.totalPredictions} predictions`
      );

      return snapshot;
    } catch (error) {
      console.error("[Progress Tracker] Error taking snapshot:", error);
      throw error;
    }
  }

  /**
   * Generate hourly progress report
   */
  private async generateHourlyReport(): Promise<ProgressReport> {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const recentSnapshots = this.snapshots.filter(
      (s) => s.timestamp >= oneHourAgo && s.timestamp <= now
    );

    return this.generateReport("Hourly", recentSnapshots);
  }

  /**
   * Generate daily progress report
   */
  private async generateDailyReport(): Promise<ProgressReport> {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const recentSnapshots = this.snapshots.filter(
      (s) => s.timestamp >= oneDayAgo && s.timestamp <= now
    );

    const report = this.generateReport("Daily", recentSnapshots);

    console.log("\n" + "=".repeat(70));
    console.log("📊 ORACLE ENGINE - DAILY PROGRESS REPORT");
    console.log("=".repeat(70));
    this.printReport(report);
    console.log("=".repeat(70) + "\n");

    return report;
  }

  /**
   * Generate weekly progress report
   */
  private async generateWeeklyReport(): Promise<ProgressReport> {
    const now = new Date();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const recentSnapshots = this.snapshots.filter(
      (s) => s.timestamp >= oneWeekAgo && s.timestamp <= now
    );

    const report = this.generateReport("Weekly", recentSnapshots);

    console.log("\n" + "=".repeat(70));
    console.log("📈 ORACLE ENGINE - WEEKLY PROGRESS REPORT");
    console.log("=".repeat(70));
    this.printReport(report);
    console.log("=".repeat(70) + "\n");

    return report;
  }

  /**
   * Generate progress report from snapshots
   */
  private generateReport(
    period: string,
    snapshots: ProgressSnapshot[]
  ): ProgressReport {
    if (snapshots.length === 0) {
      return {
        generatedAt: new Date(),
        period,
        summary: {
          totalPredictions: 0,
          totalResults: 0,
          systemAccuracy: 0,
          uptime: "N/A",
          modelVersion: "N/A",
        },
        trends: {
          accuracyTrend: "No data",
          predictionRate: 0,
          resultCollectionRate: 0,
        },
        performance: {
          bestAccuracy: 0,
          worstAccuracy: 0,
          averageAccuracy: 0,
          accuracyImprovement: 0,
        },
        recommendations: ["Insufficient data for analysis"],
      };
    }

    const latestSnapshot = snapshots[snapshots.length - 1];
    const firstSnapshot = snapshots[0];

    const accuracies = snapshots.map((s) => s.accuracy);
    const averageAccuracy =
      accuracies.reduce((a, b) => a + b, 0) / accuracies.length;
    const bestAccuracy = Math.max(...accuracies);
    const worstAccuracy = Math.min(...accuracies);
    const accuracyImprovement =
      latestSnapshot.accuracy - firstSnapshot.accuracy;

    // Calculate prediction rate
    const timeDiffHours =
      (latestSnapshot.timestamp.getTime() - firstSnapshot.timestamp.getTime()) /
      (1000 * 60 * 60);
    const predictionRate =
      (latestSnapshot.totalPredictions - firstSnapshot.totalPredictions) /
      timeDiffHours;
    const resultCollectionRate =
      (latestSnapshot.totalResults - firstSnapshot.totalResults) / timeDiffHours;

    // Determine accuracy trend
    let accuracyTrend: "improving" | "stable" | "degrading" = "stable";
    if (accuracyImprovement > 0.02) {
      accuracyTrend = "improving";
    } else if (accuracyImprovement < -0.02) {
      accuracyTrend = "degrading";
    }

    // Generate recommendations
    const recommendations: string[] = [];

    if (averageAccuracy < 0.55) {
      recommendations.push(
        "⚠️  Accuracy below 55% - Consider reviewing model features or data quality"
      );
    }

    if (accuracyTrend === "degrading") {
      recommendations.push(
        "📉 Accuracy is degrading - Retraining may be needed soon"
      );
    }

    if (accuracyTrend === "improving") {
      recommendations.push("📈 Accuracy is improving - Current model performing well");
    }

    if (latestSnapshot.errorPatterns > 5) {
      recommendations.push(
        `🔍 ${latestSnapshot.errorPatterns} error patterns identified - Review and address`
      );
    }

    if (predictionRate < 100) {
      recommendations.push(
        "⏱️  Prediction rate is low - Check Tab.co.nz API connectivity"
      );
    }

    return {
      generatedAt: new Date(),
      period,
      summary: {
        totalPredictions: latestSnapshot.totalPredictions,
        totalResults: latestSnapshot.totalResults,
        systemAccuracy: latestSnapshot.matchedAccuracy,
        uptime: this.formatUptime(latestSnapshot.systemUptime),
        modelVersion: latestSnapshot.modelVersion,
      },
      trends: {
        accuracyTrend,
        predictionRate: Math.round(predictionRate),
        resultCollectionRate: Math.round(resultCollectionRate),
      },
      performance: {
        bestAccuracy: bestAccuracy,
        worstAccuracy: worstAccuracy,
        averageAccuracy: averageAccuracy,
        accuracyImprovement: accuracyImprovement,
      },
      recommendations,
    };
  }

  /**
   * Print progress report to console
   */
  private printReport(report: ProgressReport): void {
    console.log(`\n📅 Period: ${report.period}`);
    console.log(`⏰ Generated: ${report.generatedAt.toLocaleString()}`);

    console.log("\n--- SUMMARY ---");
    console.log(`Total Predictions: ${report.summary.totalPredictions}`);
    console.log(`Total Results: ${report.summary.totalResults}`);
    console.log(
      `System Accuracy: ${(report.summary.systemAccuracy * 100).toFixed(2)}%`
    );
    console.log(`Uptime: ${report.summary.uptime}`);
    console.log(`Model Version: ${report.summary.modelVersion}`);

    console.log("\n--- TRENDS ---");
    console.log(`Accuracy Trend: ${report.trends.accuracyTrend}`);
    console.log(`Prediction Rate: ${report.trends.predictionRate} per hour`);
    console.log(
      `Result Collection Rate: ${report.trends.resultCollectionRate} per hour`
    );

    console.log("\n--- PERFORMANCE ---");
    console.log(`Best Accuracy: ${(report.performance.bestAccuracy * 100).toFixed(2)}%`);
    console.log(
      `Worst Accuracy: ${(report.performance.worstAccuracy * 100).toFixed(2)}%`
    );
    console.log(
      `Average Accuracy: ${(report.performance.averageAccuracy * 100).toFixed(2)}%`
    );
    console.log(
      `Accuracy Improvement: ${(report.performance.accuracyImprovement * 100).toFixed(2)}%`
    );

    if (report.recommendations.length > 0) {
      console.log("\n--- RECOMMENDATIONS ---");
      for (const rec of report.recommendations) {
        console.log(`${rec}`);
      }
    }
  }

  /**
   * Get memory usage in MB
   */
  private getMemoryUsage(): number {
    const usage = process.memoryUsage();
    return Math.round((usage.heapUsed / 1024 / 1024) * 100) / 100;
  }

  /**
   * Get CPU usage (simplified)
   */
  private getCpuUsage(): number {
    const usage = process.cpuUsage();
    return Math.round(((usage.user + usage.system) / 1000000) * 100) / 100;
  }

  /**
   * Format uptime for display
   */
  private formatUptime(seconds: number): string {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    const parts: string[] = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);

    return parts.length > 0 ? parts.join(" ") : "< 1m";
  }

  /**
   * Get all snapshots
   */
  getSnapshots(): ProgressSnapshot[] {
    return [...this.snapshots];
  }

  /**
   * Get latest snapshot
   */
  getLatestSnapshot(): ProgressSnapshot | null {
    return this.snapshots.length > 0
      ? this.snapshots[this.snapshots.length - 1]
      : null;
  }

  /**
   * Get snapshots for time range
   */
  getSnapshotsInRange(startTime: Date, endTime: Date): ProgressSnapshot[] {
    return this.snapshots.filter(
      (s) => s.timestamp >= startTime && s.timestamp <= endTime
    );
  }

  /**
   * Export progress data as JSON
   */
  exportProgressData(): string {
    return JSON.stringify(
      {
        exportedAt: new Date(),
        totalSnapshots: this.snapshots.length,
        snapshots: this.snapshots,
      },
      null,
      2
    );
  }

  /**
   * Get progress statistics
   */
  getProgressStatistics(): {
    totalSnapshots: number;
    averageAccuracy: number;
    bestAccuracy: number;
    worstAccuracy: number;
    totalPredictions: number;
    totalResults: number;
  } {
    if (this.snapshots.length === 0) {
      return {
        totalSnapshots: 0,
        averageAccuracy: 0,
        bestAccuracy: 0,
        worstAccuracy: 0,
        totalPredictions: 0,
        totalResults: 0,
      };
    }

    const accuracies = this.snapshots.map((s) => s.accuracy);
    const latestSnapshot = this.snapshots[this.snapshots.length - 1];

    return {
      totalSnapshots: this.snapshots.length,
      averageAccuracy:
        accuracies.reduce((a, b) => a + b, 0) / accuracies.length,
      bestAccuracy: Math.max(...accuracies),
      worstAccuracy: Math.min(...accuracies),
      totalPredictions: latestSnapshot.totalPredictions,
      totalResults: latestSnapshot.totalResults,
    };
  }

  /**
   * Check if tracking is active
   */
  isActive(): boolean {
    return this.isTracking;
  }
}

// Export singleton instance
export const progressTracker = new ProgressTracker();

