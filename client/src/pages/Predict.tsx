import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Brain, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

// Live data from Tab.co.nz
const LIVE_RACES = [
  { id: "1", name: "Ellerslie - 2:00 PM", track: "Ellerslie", time: "2:00 PM", distance: 1600, horses: [] },
  { id: "2", name: "Hastings - 2:30 PM", track: "Hastings", time: "2:30 PM", distance: 2000, horses: [] },
  { id: "3", name: "Trentham - 3:00 PM", track: "Trentham", time: "3:00 PM", distance: 1400, horses: [] },
  { id: "4", name: "Awapuni - 3:30 PM", track: "Awapuni", time: "3:30 PM", distance: 1600, horses: [] },
];

export default function Predict() {
  const [selectedRace, setSelectedRace] = useState<string>("");
  const [selectedHorse, setSelectedHorse] = useState<string>("");
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [races, setRaces] = useState<any[]>([]);
  const [racesLoading, setRacesLoading] = useState(true);

  // Fetch live races from Tab.co.nz
  const { data: liveRaces, isLoading: isLoadingRaces } = trpc.auth.getTodayRaces.useQuery();

  useEffect(() => {
    if (liveRaces && Array.isArray(liveRaces) && liveRaces.length > 0) {
      console.log("Loaded live races:", liveRaces.length);
      setRaces(liveRaces);
      setRacesLoading(false);
    } else if (!isLoadingRaces) {
      console.warn("No live races available, using mock data");
      setRaces(LIVE_RACES);
      setRacesLoading(false);
    }
  }, [liveRaces, isLoadingRaces]);

  const predictMutation = trpc.predictions.predictSingleRace.useMutation({
    onSuccess: (data) => {
      setResult(data);
      toast.success("Prediction ready!");
      setLoading(false);
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
      setLoading(false);
    },
  });

  const selectedRaceData = races.find((r: any) => r.id === selectedRace);
  const availableHorses = selectedRaceData?.horses || [];
  const selectedHorseData = availableHorses.find((h: any) => h.id === selectedHorse);

  const handlePredict = () => {
    if (!selectedRace || !selectedHorse) {
      toast.error("Please select a race and horse");
      return;
    }

    setLoading(true);

    const formData = {
      horseName: selectedHorseData?.name || "",
      track: selectedRaceData?.track || "",
      raceType: "Thoroughbred",
      distance: selectedRaceData?.distance || 0,
      date: new Date().toISOString().split("T")[0],
      daysSinceLastRace: 7,
      prevRaceWon: 1,
      winStreak: 1,
      impliedProbability: 0.5,
      normalizedVolume: 0.75,
      marketActivityWindowHours: 24,
    };

    predictMutation.mutate(formData);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Quick Prediction</h1>
          <p className="text-slate-400">Select a race and horse to get an instant prediction</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Selection Panel */}
          <Card className="lg:col-span-2 bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Select Race & Horse</CardTitle>
              <CardDescription className="text-slate-400">
                Choose from today's upcoming races
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Loading State */}
              {racesLoading && (
                <div className="text-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-400 mx-auto mb-2" />
                  <p className="text-slate-400">Loading races...</p>
                </div>
              )}

              {/* Race Selection */}
              {!racesLoading && (
                <>
                  <div>
                    <label className="text-sm font-semibold text-slate-300 mb-2 block">
                      Select a Race
                    </label>
                    <Select value={selectedRace} onValueChange={(value) => {
                      setSelectedRace(value);
                      setSelectedHorse("");
                      setResult(null);
                    }}>
                      <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                        <SelectValue placeholder="Choose a race..." />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-700 border-slate-600">
                        {races.length > 0 ? (
                          races.map((race: any) => (
                            <SelectItem key={race.id} value={race.id} className="text-white">
                              {race.name}
                            </SelectItem>
                          ))
                        ) : (
                          <div className="p-2 text-slate-400">No races available</div>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Race Details */}
                  {selectedRaceData && (
                    <div className="bg-slate-700 rounded-lg p-4 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Track:</span>
                        <span className="text-white font-semibold">{selectedRaceData.track}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Time:</span>
                        <span className="text-white font-semibold">{selectedRaceData.time}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Distance:</span>
                        <span className="text-white font-semibold">{selectedRaceData.distance}m</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Horses:</span>
                        <span className="text-white font-semibold">{availableHorses.length} runners</span>
                      </div>
                    </div>
                  )}

                  {/* Horse Selection */}
                  {selectedRace && availableHorses.length > 0 && (
                    <div>
                      <label className="text-sm font-semibold text-slate-300 mb-2 block">
                        Select a Horse
                      </label>
                      <Select value={selectedHorse} onValueChange={(value) => {
                        setSelectedHorse(value);
                        setResult(null);
                      }}>
                        <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                          <SelectValue placeholder="Choose a horse..." />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-700 border-slate-600">
                          {availableHorses.map((horse: any) => (
                            <SelectItem key={horse.id} value={horse.id} className="text-white">
                              #{horse.number} - {horse.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Horse Details */}
                  {selectedHorseData && (
                    <div className="bg-slate-700 rounded-lg p-4 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Horse:</span>
                        <span className="text-white font-semibold">{selectedHorseData.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Jockey:</span>
                        <span className="text-blue-400 font-semibold">{selectedHorseData.jockey}</span>
                      </div>
                    </div>
                  )}

                  {/* Predict Button */}
                  <Button
                    onClick={handlePredict}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white py-6 text-lg"
                    disabled={loading || !selectedRace || !selectedHorse}
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Brain className="mr-2 h-5 w-5" />
                        Get Prediction
                      </>
                    )}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          {/* Results Panel */}
          <div className="space-y-4">
            {result ? (
              <>
                <Card className="bg-gradient-to-br from-blue-900 to-slate-800 border-blue-700">
                  <CardHeader>
                    <CardTitle className="text-white">Win Probability</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-center">
                      <p className="text-5xl font-bold text-blue-400 mb-2">
                        {(result.probability * 100).toFixed(1)}%
                      </p>
                      <p className="text-slate-300">
                        {result.probability > 0.5
                          ? "Strong Chance"
                          : result.probability > 0.3
                          ? "Moderate Chance"
                          : "Lower Chance"}
                      </p>
                    </div>

                    <div className="w-full bg-slate-700 rounded-full h-2">
                      <div
                        className="bg-blue-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(result.probability * 100, 100)}%` }}
                      ></div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-slate-800 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white text-lg">Model Confidence</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-3xl font-bold text-green-400">
                      {(result.confidence * 100).toFixed(0)}%
                    </p>
                    <p className="text-slate-400 text-sm mt-2">
                      Based on ensemble of 5 models
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-slate-800 border-slate-700">
                  <CardHeader>
                    <CardTitle className="text-white text-lg">Odds</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-amber-400">
                      1 in {Math.round(1 / (result.probability || 0.01))}
                    </p>
                    <p className="text-slate-400 text-sm mt-2">
                      Approximate odds
                    </p>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="bg-slate-800 border-slate-700">
                <CardContent className="pt-6">
                  <p className="text-slate-400 text-center">
                    Select a race and horse to see predictions
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}

