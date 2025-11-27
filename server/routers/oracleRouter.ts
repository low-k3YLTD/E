/**
 * Oracle Engine tRPC Router
 * 
 * Exposes all Oracle Engine system metrics, progress tracking, and health monitoring
 * through tRPC procedures. All endpoints require admin role for security.
 */

import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../_core/trpc";
import { oracleEngineOrchestrator } from "../agents/oracleEngineOrchestrator";
import { continuousPredictionAgent } from "../agents/continuousPredictionAgent";
import { resultCollector } from "../agents/resultCollector";
import { autoRetrainingEngine } from "../agents/autoRetrainingEngine";
import { progressTracker } from "../agents/progressTracker";

function requireAdmin(userRole?: string) {
  if (userRole !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin access required",
    });
  }
}

export const oracleRouter = router({
  status: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    return oracleEngineOrchestrator.getStatus() as any;
  }),

  metrics: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    return oracleEngineOrchestrator.getDetailedReport() as any;
  }),

  progress: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    return oracleEngineOrchestrator.getProgressMetrics() as any;
  }),

  predictionMetrics: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    return continuousPredictionAgent.getMetrics() as any;
  }),

  resultMetrics: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    return resultCollector.getMetrics() as any;
  }),

  retrainingMetrics: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    return autoRetrainingEngine.getMetrics() as any;
  }),

  progressStatistics: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    return progressTracker.getProgressStatistics() as any;
  }),

  latestSnapshot: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    return progressTracker.getLatestSnapshot() as any;
  }),

  snapshots: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    return progressTracker.getSnapshots() as any;
  }),

  accuracyTrend: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    const snapshots = progressTracker.getSnapshots() as any[];
    return snapshots.map((snapshot) => ({
      timestamp: snapshot.timestamp,
      accuracy: snapshot.accuracy,
      predictions: snapshot.totalPredictions,
      results: snapshot.totalResults,
    }));
  }),

  predictionRateTrend: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    const snapshots = progressTracker.getSnapshots() as any[];
    return snapshots.map((snapshot) => ({
      timestamp: snapshot.timestamp,
      predictions: snapshot.totalPredictions,
      results: snapshot.totalResults,
    }));
  }),

  health: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    const status = oracleEngineOrchestrator.getStatus() as any;
    return {
      isHealthy: status.isRunning && status.agentStatus.predictionAgent,
      status: status.isRunning ? "healthy" : "unhealthy",
      uptime: status.uptime,
      components: {
        predictionAgent: status.agentStatus.predictionAgent,
        resultCollector: status.agentStatus.resultCollector,
        retrainingEngine: status.agentStatus.retrainingEngine,
        progressTracker: status.agentStatus.progressTracker,
      },
      metrics: {
        totalPredictions: status.metrics.totalPredictions,
        totalResults: status.metrics.totalResults,
        systemAccuracy: status.metrics.systemAccuracy,
      },
    };
  }),

  modelVersions: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    const retrainingMetrics = autoRetrainingEngine.getMetrics() as any;
    return {
      currentVersion: retrainingMetrics.modelVersion,
      lastRetrainingTime: retrainingMetrics.lastRetrainingTime,
      precision: retrainingMetrics.precision,
      recall: retrainingMetrics.recall,
      f1Score: retrainingMetrics.f1Score,
    };
  }),

  accuracyByTrack: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    return resultCollector.getAccuracyByTrack() as any;
  }),

  export: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    return JSON.parse(oracleEngineOrchestrator.exportMetrics()) as any;
  }),

  summary: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    const status = oracleEngineOrchestrator.getStatus() as any;
    const progress = progressTracker.getProgressStatistics() as any;
    const latest = progressTracker.getLatestSnapshot() as any;

    return {
      systemStatus: status.isRunning ? "Running" : "Stopped",
      uptime: status.uptime,
      totalPredictions: status.metrics.totalPredictions,
      totalResults: status.metrics.totalResults,
      currentAccuracy: status.metrics.systemAccuracy,
      averageAccuracy7d: progress.averageAccuracy,
      bestAccuracy7d: progress.bestAccuracy,
      worstAccuracy7d: progress.worstAccuracy,
      lastSnapshot: latest,
      allComponentsHealthy:
        status.agentStatus.predictionAgent &&
        status.agentStatus.resultCollector &&
        status.agentStatus.progressTracker,
    };
  }),

  dashboard: protectedProcedure.query(({ ctx }) => {
    requireAdmin(ctx.user?.role);
    const status = oracleEngineOrchestrator.getStatus() as any;
    const progress = progressTracker.getProgressStatistics() as any;
    const snapshots = progressTracker.getSnapshots() as any[];

    return {
      system: {
        isRunning: status.isRunning,
        uptime: status.uptime,
        startTime: status.startTime,
      },
      metrics: {
        totalPredictions: status.metrics.totalPredictions,
        totalResults: status.metrics.totalResults,
        currentAccuracy: status.metrics.systemAccuracy,
      },
      progress: {
        averageAccuracy: progress.averageAccuracy,
        bestAccuracy: progress.bestAccuracy,
        worstAccuracy: progress.worstAccuracy,
        totalSnapshots: progress.totalSnapshots,
      },
      components: {
        predictionAgent: status.agentStatus.predictionAgent,
        resultCollector: status.agentStatus.resultCollector,
        retrainingEngine: status.agentStatus.retrainingEngine,
        progressTracker: status.agentStatus.progressTracker,
      },
      charts: {
        accuracyTrend: snapshots.map((s: any) => ({
          time: new Date(s.timestamp).toLocaleTimeString(),
          accuracy: s.accuracy,
        })),
        predictions: snapshots.map((s: any) => ({
          time: new Date(s.timestamp).toLocaleTimeString(),
          count: s.totalPredictions,
        })),
      },
      latest: progressTracker.getLatestSnapshot() as any,
    };
  }),
});
