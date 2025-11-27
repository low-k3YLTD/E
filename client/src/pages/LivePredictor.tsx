import { useState } from "react";
import * as React from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, AlertCircle, CheckCircle, Trophy, Zap } from "lucide-react";

interface Meet {
  id: string;
  name: string;
  venue: string;
  date: string;
}

interface Race {
  id: string;
  number: number;
  time: string;
  name: string;
  distance: string;
  conditions: string;
}

interface Prediction {
  position: number;
  horse_name: string;
  horse_id: string;
  odds: number;
  score: number;
  confidence: number;
}

interface PredictionResult {
  success: boolean;
  predictions: Prediction[];
  trifecta: {
    type: string;
    horses: string[];
    horse_ids: string[];
    confidence: number;
    description: string;
  } | null;
  firstFour: {
    type: string;
    horses: string[];
    horse_ids: string[];
    confidence: number;
    description: string;
  } | null;
  raceInfo: {
    name: string;
    time: string;
    distance: string;
  };
  error?: string;
}

export default function LivePredictor() {
  const [selectedMeet, setSelectedMeet] = useState<string>("");
  const [selectedRace, setSelectedRace] = useState<number | null>(null);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch meets
  const meetsQuery = trpc.livePredictor.meets.useQuery();

  // Fetch races for selected meet
  const racesQuery = trpc.livePredictor.races.useQuery(
    { meetId: selectedMeet },
    { enabled: !!selectedMeet }
  );

  const predictMutation = trpc.livePredictor.quickPredict.useMutation({
    onSuccess: (data) => {
      setPrediction(data as any);
      setIsLoading(false);
    },
    onError: (error) => {
      console.error("Prediction error:", error);
      setPrediction({
        success: false,
        predictions: [],
        trifecta: null,
        firstFour: null,
        raceInfo: { name: "", time: "", distance: "" },
        error: error.message || "Prediction failed",
      });
      setIsLoading(false);
    },
  });

  const handlePredict = async () => {
    if (!selectedMeet || selectedRace === null) {
      alert("Please select a meet and race");
      return;
    }

    setIsLoading(true);
    try {
      // Call the mutation with ML models
      await predictMutation.mutateAsync({
        meetId: selectedMeet,
        raceNumber: selectedRace,
      });
    } catch (error) {
      console.error("Mutation error:", error);
      // Error is handled in onError callback
    }
  };

  const handleBestBet = async () => {
    if (!selectedMeet || selectedRace === null) {
      alert("Please select a meet and race");
      return;
    }

    setIsLoading(true);
    try {
      // Call the mutation with ML models
      await predictMutation.mutateAsync({
        meetId: selectedMeet,
        raceNumber: selectedRace,
      });
    } catch (error) {
      console.error("Best Bet error:", error);
    }
  };

  const meets = meetsQuery.data || [];
  const races = racesQuery.data || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-2">
            <Zap className="w-8 h-8 text-yellow-400" />
            Live Predictions
          </h1>
          <p className="text-gray-400">
            Select a meet and race to get instant predictions
          </p>
        </div>

        {/* Selection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Meet Selector */}
          <Card className="p-6 bg-slate-800 border-slate-700">
            <label className="block text-sm font-semibold text-gray-300 mb-3">
              Select Meet
            </label>
            {meetsQuery.isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
              </div>
            ) : (
              <Select value={selectedMeet} onValueChange={setSelectedMeet}>
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Choose a meet..." />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  {meets.map((meet: Meet) => (
                    <SelectItem key={meet.id} value={meet.id}>
                      {meet.name} - {meet.venue}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Card>

          {/* Race Selector */}
          <Card className="p-6 bg-slate-800 border-slate-700 col-span-2 lg:col-span-1">
            <label className="block text-sm font-semibold text-gray-300 mb-3">
              Select Race
            </label>
            {racesQuery.isLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
              </div>
            ) : !selectedMeet || races.length === 0 ? (
              <p className="text-gray-400 text-sm py-8">
                Select a meet first
              </p>
            ) : (
              <Select
                value={selectedRace?.toString() || ""}
                onValueChange={(val) => setSelectedRace(parseInt(val))}
              >
                <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                  <SelectValue placeholder="Choose a race..." />
                </SelectTrigger>
                <SelectContent className="bg-slate-700 border-slate-600">
                  {races.map((race: Race) => (
                    <SelectItem key={race.id} value={race.number.toString()}>
                      Race {race.number} - {race.time}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Card>

          {/* Buttons */}
          <div className="grid grid-cols-2 gap-4">
            {/* Best Bet Button */}
            <Card className="p-6 bg-gradient-to-br from-yellow-500 to-yellow-600 border-yellow-400 flex flex-col justify-end">
              <Button
                onClick={handleBestBet}
                disabled={!selectedMeet || selectedRace === null || isLoading || predictMutation.isPending}
                className="w-full bg-white text-yellow-600 hover:bg-gray-100 font-bold py-6 text-lg"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Trophy className="mr-2 h-5 w-5" />
                    Best Bet
                  </>
                )}
              </Button>
            </Card>

            {/* Predict Button */}
            <Card className="p-6 bg-gradient-to-br from-blue-600 to-blue-700 border-blue-500 flex flex-col justify-end">
              <Button
                onClick={handlePredict}
                disabled={!selectedMeet || selectedRace === null || isLoading || predictMutation.isPending}
                className="w-full bg-white text-blue-600 hover:bg-gray-100 font-bold py-6 text-lg"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-5 w-5" />
                    Full Analysis
                  </>
                )}
              </Button>
            </Card>
          </div>
        </div>

        {/* Results */}
        {prediction && (
          <div className="space-y-6">
            {/* Race Info */}
            {prediction.raceInfo && (
              <Card className="p-6 bg-slate-800 border-slate-700">
                <h2 className="text-2xl font-bold text-white mb-4">
                  {prediction.raceInfo.name}
                </h2>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <p className="text-gray-400 text-sm">Time</p>
                    <p className="text-white font-semibold">
                      {prediction.raceInfo.time}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Distance</p>
                    <p className="text-white font-semibold">
                      {prediction.raceInfo.distance}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-400 text-sm">Status</p>
                    <p className="text-green-400 font-semibold flex items-center gap-2">
                      <CheckCircle className="w-4 h-4" />
                      Ready
                    </p>
                  </div>
                </div>
              </Card>
            )}

            {/* Error */}
            {!prediction.success && prediction.error && (
              <Card className="p-6 bg-red-900/20 border-red-700">
                <div className="flex items-start gap-4">
                  <AlertCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-1" />
                  <div>
                    <h3 className="text-red-400 font-semibold">Prediction Error</h3>
                    <p className="text-red-300 text-sm mt-1">{prediction.error}</p>
                  </div>
                </div>
              </Card>
            )}

            {/* Top 3 Predictions */}
            {prediction.success && prediction.predictions.length > 0 && (
              <Card className="p-6 bg-slate-800 border-slate-700">
                <h3 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                  <Trophy className="w-6 h-6 text-yellow-400" />
                  Top 3 Ranked Horses
                </h3>
                <div className="space-y-4">
                  {prediction.predictions.map((pred, idx) => (
                    <div
                      key={idx}
                      className="bg-slate-700 rounded-lg p-4 border border-slate-600 hover:border-blue-500 transition"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-bold text-lg">
                            {idx + 1}
                          </div>
                          <div>
                            <p className="text-white font-bold text-lg">
                              {pred.horse_name}
                            </p>
                            <p className="text-gray-400 text-sm">
                              Odds: {pred.odds.toFixed(2)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-blue-400 font-bold text-2xl">
                            {pred.confidence.toFixed(1)}%
                          </p>
                          <p className="text-gray-400 text-xs">Confidence</p>
                        </div>
                      </div>
                      <div className="w-full bg-slate-600 rounded-full h-2">
                        <div
                          className="bg-gradient-to-r from-blue-500 to-blue-400 h-2 rounded-full transition-all"
                          style={{ width: `${pred.confidence}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Boxed Trifecta */}
            {prediction.success && prediction.trifecta && (
              <Card className="p-6 bg-gradient-to-br from-purple-900/50 to-purple-800/50 border-purple-700">
                <h3 className="text-xl font-bold text-purple-300 mb-4">
                  Boxed Trifecta Best Bet
                </h3>
                <div className="bg-purple-900/30 rounded-lg p-4 border border-purple-700">
                  <p className="text-white font-semibold text-lg mb-3">
                    {prediction.trifecta.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      {prediction.trifecta.horses.map((horse, idx) => (
                        <p key={idx} className="text-purple-200">
                          {idx + 1}. {horse}
                        </p>
                      ))}
                    </div>
                    <div className="text-right">
                      <p className="text-purple-300 font-bold text-2xl">
                        {prediction.trifecta.confidence.toFixed(1)}%
                      </p>
                      <p className="text-purple-400 text-xs">Confidence</p>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* First Four */}
            {prediction.success && prediction.firstFour && (
              <Card className="p-6 bg-gradient-to-br from-green-900/50 to-green-800/50 border-green-700">
                <h3 className="text-xl font-bold text-green-300 mb-4">
                  First Four Prediction
                </h3>
                <div className="bg-green-900/30 rounded-lg p-4 border border-green-700">
                  <p className="text-white font-semibold text-lg mb-3">
                    {prediction.firstFour.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      {prediction.firstFour.horses.map((horse, idx) => (
                        <p key={idx} className="text-green-200">
                          {idx + 1}. {horse}
                        </p>
                      ))}
                    </div>
                    <div className="text-right">
                      <p className="text-green-300 font-bold text-2xl">
                        {prediction.firstFour.confidence.toFixed(1)}%
                      </p>
                      <p className="text-green-400 text-xs">Confidence</p>
                    </div>
                  </div>
                </div>
              </Card>
            )}
          </div>
        )}

        {/* Empty State */}
        {!prediction && (
          <Card className="p-12 bg-slate-800 border-slate-700 text-center">
            <Zap className="w-16 h-16 text-gray-500 mx-auto mb-4 opacity-50" />
            <p className="text-gray-400 text-lg">
              Select a meet and race above to generate predictions
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}

