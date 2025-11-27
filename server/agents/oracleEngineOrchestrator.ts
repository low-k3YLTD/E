/**
 * Oracle Engine - Orchestrator
 * 
 * This module orchestrates all continuous prediction components:
 * 1. Continuous Prediction Agent - Makes live predictions
 * 2. Result Collector - Tracks race outcomes
 * 3. Auto-Retraining Engine - Improves models automatically
 * 
 * The orchestrator manages:
 * - Component lifecycle (start/stop)
 * - Data flow between components
 * - System health monitoring
 * - Performance metrics aggregation
 */

import { continuousPredictionAgent } from "./continuousPredictionAgent";
import { resultCollector } from "./resultCollector";
import { autoRetrainingEngine } from "./autoRetrainingEngine";
import { progressTracker } from "./progressTracker";

interface OrchestratorStatus {
  isRunning: boolean;
  startTime: Date;
  uptime: number; // in seconds
  agentStatus: {
    predictionAgent: boolean;
    resultCollector: boolean;
    retrainingEngine: boolean;
    progressTracker: boolean;
  };
  metrics: {
    totalPredictions: number;
    totalResults: number;
    systemAccuracy: number;
    lastUpdateTime: Date;
  };
}

interface SystemHealth {
  status: "healthy" | "degraded" | "critical";
  issues: string[];
  recommendations: string[];
  lastCheckTime: Date;
}

class OracleEngineOrchestrator {
  private isRunning = false;
  private startTime: Date | null = null;
  private healthCheckInterval = 5 * 60 * 1000; // 5 minutes
  private lastHealthCheck: Date | null = null;

  /**
   * Start all components
   */
  async start(): Promise<void> {
    if (this.isRunning) {
      console.log("[Orchestrator] System is already running");
      return;
    }

    try {
      console.log("[Orchestrator] Starting Oracle Engine continuous prediction system...");

      this.isRunning = true;
      this.startTime = new Date();

      // Start components in order
      console.log("[Orchestrator] Starting Continuous Prediction Agent...");
      await continuousPredictionAgent.start();

      console.log("[Orchestrator] Starting Result Collector...");
      await resultCollector.start();

      console.log("[Orchestrator] Starting Progress Tracker...");
      await progressTracker.start();

      console.log("[Orchestrator] System started successfully");

      // Schedule health checks
      setInterval(() => {
        this.performHealthCheck().catch((error) => {
          console.error("[Orchestrator] Error in health check:", error);
        });
      }, this.healthCheckInterval);

      // Log system status periodically
      setInterval(() => {
        this.logSystemStatus();
      }, 30 * 60 * 1000); // Every 30 minutes
    } catch (error) {
      console.error("[Orchestrator] Error starting system:", error);
      this.isRunning = false;
      throw error;
    }
  }

  /**
   * Stop all components
   */
  stop(): void {
    if (!this.isRunning) {
      console.log("[Orchestrator] System is not running");
      return;
    }

    try {
      console.log("[Orchestrator] Stopping Oracle Engine system...");

      continuousPredictionAgent.stop();
      resultCollector.stop();
      progressTracker.stop();

      this.isRunning = false;
      this.startTime = null;

      console.log("[Orchestrator] System stopped successfully");
    } catch (error) {
      console.error("[Orchestrator] Error stopping system:", error);
    }
  }

  /**
   * Get current system status
   */
  getStatus(): OrchestratorStatus {
    const uptime = this.startTime
      ? Math.floor((Date.now() - this.startTime.getTime()) / 1000)
      : 0;

    const agentMetrics = continuousPredictionAgent.getMetrics();
    const collectorMetrics = resultCollector.getMetrics();

    return {
      isRunning: this.isRunning,
      startTime: this.startTime || new Date(),
      uptime,
      agentStatus: {
        predictionAgent: this.isRunning,
        resultCollector: this.isRunning,
        retrainingEngine: this.isRunning,
        progressTracker: progressTracker.isActive(),
      },
      metrics: {
        totalPredictions: agentMetrics.totalPredictions,
        totalResults: collectorMetrics.totalResultsCollected,
        systemAccuracy: collectorMetrics.matchedAccuracy,
        lastUpdateTime: new Date(),
      },
    };
  }

  /**
   * Perform system health check
   */
  private async performHealthCheck(): Promise<void> {
    try {
      console.log("[Orchestrator] Performing health check...");

      const health: SystemHealth = {
        status: "healthy",
        issues: [],
        recommendations: [],
        lastCheckTime: new Date(),
      };

      // Check prediction agent
      const agentMetrics = continuousPredictionAgent.getMetrics();
      if (agentMetrics.totalPredictions === 0) {
        health.issues.push("No predictions made yet");
      }

      // Check result collector
      const collectorMetrics = resultCollector.getMetrics();
      if (collectorMetrics.totalResultsCollected === 0) {
        health.issues.push("No race results collected yet");
      }

      // Check accuracy
      if (
        collectorMetrics.matchedAccuracy > 0 &&
        collectorMetrics.matchedAccuracy < 0.50
      ) {
        health.status = "degraded";
        health.issues.push(
          `Low accuracy: ${(collectorMetrics.matchedAccuracy * 100).toFixed(2)}%`
        );
        health.recommendations.push("Consider retraining models with more data");
      }

      // Check retraining engine
      const retrainingStatus = autoRetrainingEngine.getRetrainingStatus();
      if (retrainingStatus.feedbackSamples > retrainingStatus.nextRetrainingThreshold) {
        health.recommendations.push("Retraining cycle is ready to trigger");
      }

      // Log health status
      if (health.issues.length > 0) {
        console.log(
          `[Orchestrator] Health Check: ${health.status.toUpperCase()}`
        );
        for (const issue of health.issues) {
          console.log(`  ⚠ ${issue}`);
        }
        for (const rec of health.recommendations) {
          console.log(`  ✓ ${rec}`);
        }
      } else {
        console.log("[Orchestrator] Health Check: HEALTHY");
      }

      this.lastHealthCheck = new Date();
    } catch (error) {
      console.error("[Orchestrator] Error during health check:", error);
    }
  }

  /**
   * Log comprehensive system status
   */
  private logSystemStatus(): void {
    try {
      const status = this.getStatus();
      const agentMetrics = continuousPredictionAgent.getMetrics();
      const collectorMetrics = resultCollector.getMetrics();
      const retrainingMetrics = autoRetrainingEngine.getMetrics();

      console.log("\n" + "=".repeat(60));
      console.log("ORACLE ENGINE - SYSTEM STATUS REPORT");
      console.log("=".repeat(60));

      console.log(`\n📊 UPTIME: ${this.formatUptime(status.uptime)}`);
      console.log(`🔄 STATUS: ${status.isRunning ? "RUNNING" : "STOPPED"}`);

      console.log("\n--- PREDICTION AGENT ---");
      console.log(
        `Total Predictions: ${agentMetrics.totalPredictions}`
      );
      console.log(
        `Correct Predictions: ${agentMetrics.correctPredictions}`
      );
      console.log(
        `Accuracy: ${(agentMetrics.accuracy * 100).toFixed(2)}%`
      );
      console.log(
        `Avg Confidence: ${(agentMetrics.averageConfidence * 100).toFixed(2)}%`
      );

      console.log("\n--- RESULT COLLECTOR ---");
      console.log(
        `Total Results Collected: ${collectorMetrics.totalResultsCollected}`
      );
      console.log(
        `Predictions Matched: ${collectorMetrics.totalPredictionsMatched}`
      );
      console.log(
        `Matched Accuracy: ${(collectorMetrics.matchedAccuracy * 100).toFixed(2)}%`
      );
      console.log(
        `Results This Hour: ${collectorMetrics.resultsThisHour}`
      );
      console.log(
        `Results This Day: ${collectorMetrics.resultsThisDay}`
      );

      console.log("\n--- AUTO-RETRAINING ENGINE ---");
      console.log(
        `Model Version: ${retrainingMetrics.modelVersion}`
      );
      console.log(
        `Last Retraining: ${retrainingMetrics.lastRetrainingTime.toLocaleString()}`
      );
      console.log(
        `Precision: ${(retrainingMetrics.precision * 100).toFixed(2)}%`
      );
      console.log(
        `Recall: ${(retrainingMetrics.recall * 100).toFixed(2)}%`
      );
      console.log(
        `F1 Score: ${(retrainingMetrics.f1Score * 100).toFixed(2)}%`
      );
      console.log(
        `Error Patterns Identified: ${retrainingMetrics.errorPatterns.length}`
      );

      console.log("\n" + "=".repeat(60) + "\n");
    } catch (error) {
      console.error("[Orchestrator] Error logging system status:", error);
    }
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
   * Get detailed system report
   */
  getDetailedReport(): {
    status: OrchestratorStatus;
    agentMetrics: any;
    collectorMetrics: any;
    retrainingMetrics: any;
    progressMetrics: any;
    health: SystemHealth;
  } {
    const health: SystemHealth = {
      status: "healthy",
      issues: [],
      recommendations: [],
      lastCheckTime: this.lastHealthCheck || new Date(),
    };

    return {
      status: this.getStatus(),
      agentMetrics: continuousPredictionAgent.getMetrics(),
      collectorMetrics: resultCollector.getMetrics(),
      retrainingMetrics: autoRetrainingEngine.getMetrics(),
      progressMetrics: {
        isActive: progressTracker.isActive(),
        latest: progressTracker.getLatestSnapshot(),
        statistics: progressTracker.getProgressStatistics(),
      } as any,
      health,
    };
  }

  /**
   * Export system metrics to JSON
   */
  exportMetrics(): string {
    const report = this.getDetailedReport();
    return JSON.stringify(report, null, 2);
  }

  /**
   * Get progress metrics
   */
  getProgressMetrics() {
    return {
      isActive: progressTracker.isActive(),
      latest: progressTracker.getLatestSnapshot(),
      statistics: progressTracker.getProgressStatistics(),
      snapshots: progressTracker.getSnapshots(),
    };
  }
}

// Export singleton instance
export const oracleEngineOrchestrator = new OracleEngineOrchestrator();

