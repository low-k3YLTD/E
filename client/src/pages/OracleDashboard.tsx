import { useEffect, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Loader2, AlertCircle, CheckCircle, Activity } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";

interface DashboardData {
  system: {
    isRunning: boolean;
    uptime: number;
    startTime: Date;
  };
  metrics: {
    totalPredictions: number;
    totalResults: number;
    currentAccuracy: number;
  };
  progress: {
    averageAccuracy: number;
    bestAccuracy: number;
    worstAccuracy: number;
    totalSnapshots: number;
  };
  components: {
    predictionAgent: boolean;
    resultCollector: boolean;
    retrainingEngine: boolean;
    progressTracker: boolean;
  };
  charts: {
    accuracyTrend: Array<{ time: string; accuracy: number }>;
    predictions: Array<{ time: string; count: number }>;
  };
  latest: any;
}

export default function OracleDashboard() {
  const { user, isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const dashboardQuery = trpc.oracle.dashboard.useQuery(undefined, {
    enabled: isAuthenticated && user?.role === "admin",
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (!isAuthenticated) {
      navigate("/");
      return;
    }

    if (user?.role !== "admin") {
      navigate("/");
      return;
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    if (dashboardQuery.data) {
      setDashboardData(dashboardQuery.data);
      setIsLoading(false);
      setError(null);
    }

    if (dashboardQuery.error) {
      setError(dashboardQuery.error.message);
      setIsLoading(false);
    }
  }, [dashboardQuery.data, dashboardQuery.error]);

  if (!isAuthenticated || user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="p-8 text-center">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
          <h2 className="text-xl font-bold mb-2">Access Denied</h2>
          <p className="text-gray-600 mb-4">
            Admin access required to view this dashboard.
          </p>
          <Button onClick={() => navigate("/")} variant="default">
            Go Home
          </Button>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-12 h-12 mx-auto mb-4 animate-spin text-blue-500" />
          <p className="text-gray-600">Loading Oracle Engine Dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="p-8 text-center max-w-md">
          <AlertCircle className="w-12 h-12 mx-auto mb-4 text-red-500" />
          <h2 className="text-xl font-bold mb-2">Error Loading Dashboard</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button
            onClick={() => window.location.reload()}
            variant="default"
          >
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  if (!dashboardData) {
    return null;
  }

  const formatUptime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  const formatAccuracy = (value: number) => {
    return `${(value * 100).toFixed(2)}%`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            Oracle Engine Dashboard
          </h1>
          <p className="text-gray-400">
            Real-time monitoring of continuous prediction system
          </p>
        </div>

        {/* System Status */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card className="p-6 bg-slate-800 border-slate-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-400 text-sm">System Status</p>
                <p className="text-2xl font-bold text-white mt-2">
                  {dashboardData.system.isRunning ? "Running" : "Stopped"}
                </p>
              </div>
              {dashboardData.system.isRunning ? (
                <CheckCircle className="w-8 h-8 text-green-500" />
              ) : (
                <AlertCircle className="w-8 h-8 text-red-500" />
              )}
            </div>
          </Card>

          <Card className="p-6 bg-slate-800 border-slate-700">
            <div>
              <p className="text-gray-400 text-sm">Uptime</p>
              <p className="text-2xl font-bold text-white mt-2">
                {formatUptime(dashboardData.system.uptime)}
              </p>
            </div>
          </Card>

          <Card className="p-6 bg-slate-800 border-slate-700">
            <div>
              <p className="text-gray-400 text-sm">Current Accuracy</p>
              <p className="text-2xl font-bold text-blue-400 mt-2">
                {formatAccuracy(dashboardData.metrics.currentAccuracy)}
              </p>
            </div>
          </Card>

          <Card className="p-6 bg-slate-800 border-slate-700">
            <div>
              <p className="text-gray-400 text-sm">Total Predictions</p>
              <p className="text-2xl font-bold text-white mt-2">
                {dashboardData.metrics.totalPredictions.toLocaleString()}
              </p>
            </div>
          </Card>
        </div>

        {/* Progress Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="p-6 bg-slate-800 border-slate-700">
            <p className="text-gray-400 text-sm">Average Accuracy (7d)</p>
            <p className="text-3xl font-bold text-green-400 mt-2">
              {formatAccuracy(dashboardData.progress.averageAccuracy)}
            </p>
          </Card>

          <Card className="p-6 bg-slate-800 border-slate-700">
            <p className="text-gray-400 text-sm">Best Accuracy (7d)</p>
            <p className="text-3xl font-bold text-blue-400 mt-2">
              {formatAccuracy(dashboardData.progress.bestAccuracy)}
            </p>
          </Card>

          <Card className="p-6 bg-slate-800 border-slate-700">
            <p className="text-gray-400 text-sm">Worst Accuracy (7d)</p>
            <p className="text-3xl font-bold text-yellow-400 mt-2">
              {formatAccuracy(dashboardData.progress.worstAccuracy)}
            </p>
          </Card>
        </div>

        {/* Component Status */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white mb-4">Component Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              {
                name: "Prediction Agent",
                status: dashboardData.components.predictionAgent,
              },
              {
                name: "Result Collector",
                status: dashboardData.components.resultCollector,
              },
              {
                name: "Retraining Engine",
                status: dashboardData.components.retrainingEngine,
              },
              {
                name: "Progress Tracker",
                status: dashboardData.components.progressTracker,
              },
            ].map((component) => (
              <Card
                key={component.name}
                className="p-4 bg-slate-800 border-slate-700"
              >
                <div className="flex items-center justify-between">
                  <p className="text-gray-400">{component.name}</p>
                  {component.status ? (
                    <CheckCircle className="w-6 h-6 text-green-500" />
                  ) : (
                    <AlertCircle className="w-6 h-6 text-red-500" />
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Metrics Summary */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          <Card className="p-6 bg-slate-800 border-slate-700">
            <h3 className="text-xl font-bold text-white mb-4">
              Prediction Metrics
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">Total Predictions</span>
                <span className="text-white font-semibold">
                  {dashboardData.metrics.totalPredictions.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Total Results</span>
                <span className="text-white font-semibold">
                  {dashboardData.metrics.totalResults.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Current Accuracy</span>
                <span className="text-blue-400 font-semibold">
                  {formatAccuracy(dashboardData.metrics.currentAccuracy)}
                </span>
              </div>
            </div>
          </Card>

          <Card className="p-6 bg-slate-800 border-slate-700">
            <h3 className="text-xl font-bold text-white mb-4">
              Progress Statistics
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-400">Average Accuracy</span>
                <span className="text-green-400 font-semibold">
                  {formatAccuracy(dashboardData.progress.averageAccuracy)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Best Accuracy</span>
                <span className="text-blue-400 font-semibold">
                  {formatAccuracy(dashboardData.progress.bestAccuracy)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Total Snapshots</span>
                <span className="text-white font-semibold">
                  {dashboardData.progress.totalSnapshots}
                </span>
              </div>
            </div>
          </Card>
        </div>

        {/* Accuracy Trend */}
        <Card className="p-6 bg-slate-800 border-slate-700 mb-8">
          <h3 className="text-xl font-bold text-white mb-4">Accuracy Trend</h3>
          <div className="h-64 flex items-end justify-between gap-1">
            {dashboardData.charts.accuracyTrend.map((point, idx) => (
              <div
                key={idx}
                className="flex-1 flex flex-col items-center"
                title={`${point.time}: ${formatAccuracy(point.accuracy)}`}
              >
                <div
                  className="w-full bg-blue-500 rounded-t"
                  style={{
                    height: `${Math.max(point.accuracy * 100, 5)}%`,
                  }}
                />
                <p className="text-xs text-gray-400 mt-2 truncate">
                  {point.time.split(":").slice(0, 2).join(":")}
                </p>
              </div>
            ))}
          </div>
        </Card>

        {/* Predictions Trend */}
        <Card className="p-6 bg-slate-800 border-slate-700">
          <h3 className="text-xl font-bold text-white mb-4">
            Predictions Over Time
          </h3>
          <div className="h-64 flex items-end justify-between gap-1">
            {dashboardData.charts.predictions.map((point, idx) => {
              const maxCount = Math.max(
                ...dashboardData.charts.predictions.map((p) => p.count)
              );
              return (
                <div
                  key={idx}
                  className="flex-1 flex flex-col items-center"
                  title={`${point.time}: ${point.count} predictions`}
                >
                  <div
                    className="w-full bg-green-500 rounded-t"
                    style={{
                      height: `${Math.max((point.count / maxCount) * 100, 5)}%`,
                    }}
                  />
                  <p className="text-xs text-gray-400 mt-2 truncate">
                    {point.time.split(":").slice(0, 2).join(":")}
                  </p>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
