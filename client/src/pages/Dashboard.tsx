import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { BarChart3, Brain, TrendingUp, Zap } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: history } = trpc.predictions.getHistory.useQuery();
  const { data: modelInfo } = trpc.predictions.getModelInfo.useQuery();

  const singleRaceCount = history?.filter((h: any) => h.predictionType === "single").length || 0;
  const streakCount = history?.filter((h: any) => h.predictionType === "streak").length || 0;

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Welcome Section */}
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Welcome back, {user?.name}!</h1>
          <p className="text-slate-400">Here's your Oracle Engine dashboard</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Total Predictions</CardTitle>
              <Brain className="h-4 w-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{history?.length || 0}</div>
              <p className="text-xs text-slate-400">All time</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Single Races</CardTitle>
              <BarChart3 className="h-4 w-4 text-cyan-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{singleRaceCount}</div>
              <p className="text-xs text-slate-400">Analyzed</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Streaks</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">{streakCount}</div>
              <p className="text-xs text-slate-400">Predicted</p>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-slate-300">Model Version</CardTitle>
              <Zap className="h-4 w-4 text-yellow-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-white">2.0</div>
              <p className="text-xs text-slate-400">Oracle Engine</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Make a Prediction</CardTitle>
              <CardDescription className="text-slate-400">
                Analyze a single race or predict four consecutive winners
              </CardDescription>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Link href="/predict">
                <Button className="bg-blue-600 hover:bg-blue-700">Single Race</Button>
              </Link>
              <Link href="/streak">
                <Button variant="outline" className="border-slate-600 hover:bg-slate-700">
                  Streak
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Model Information</CardTitle>
              <CardDescription className="text-slate-400">
                {modelInfo?.modelsAvailable?.length || 0} models available
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-300 mb-3">
                Best Model: <span className="font-semibold text-blue-400">{modelInfo?.bestModel}</span>
              </p>
              <p className="text-sm text-slate-300">
                Features: <span className="font-semibold text-cyan-400">{modelInfo?.featuresCount}</span>
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Predictions */}
        <Card className="bg-slate-800 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Recent Predictions</CardTitle>
            <CardDescription className="text-slate-400">
              Your last 5 predictions
            </CardDescription>
          </CardHeader>
          <CardContent>
            {history && history.length > 0 ? (
              <div className="space-y-3">
                {history.slice(0, 5).map((pred: any, idx: number) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-slate-700 rounded">
                    <div>
                      <p className="font-semibold text-white">
                        {pred.predictionType === "single" ? "Single Race" : "4-Race Streak"}
                      </p>
                      <p className="text-sm text-slate-400">
                        {new Date(pred.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-blue-400">
                        {pred.result.probability ? (pred.result.probability * 100).toFixed(1) : "N/A"}%
                      </p>
                      <p className="text-sm text-slate-400">Probability</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-400 text-center py-8">No predictions yet. Make your first prediction!</p>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}

