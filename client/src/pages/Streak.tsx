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
import { Loader2, TrendingUp } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

// Mock data for demonstration
const MOCK_RACES = [
  { id: "1", name: "Ellerslie - 2:00 PM", track: "Ellerslie", time: "2:00 PM", distance: 1600 },
  { id: "2", name: "Hastings - 2:30 PM", track: "Hastings", time: "2:30 PM", distance: 2000 },
  { id: "3", name: "Trentham - 3:00 PM", track: "Trentham", time: "3:00 PM", distance: 1400 },
  { id: "4", name: "Awapuni - 3:30 PM", track: "Awapuni", time: "3:30 PM", distance: 1600 },
];

const MOCK_HORSES = {
  "1": [
    { id: "h1", name: "Thunder Runner", form: "1-2-3" },
    { id: "h2", name: "Lightning Strike", form: "2-1-4" },
    { id: "h3", name: "Storm Chaser", form: "3-2-1" },
  ],
  "2": [
    { id: "h5", name: "Midnight Express", form: "2-3-1" },
    { id: "h6", name: "Silver Bullet", form: "1-2-3" },
    { id: "h7", name: "Golden Arrow", form: "3-1-2" },
  ],
  "3": [
    { id: "h8", name: "Swift Runner", form: "1-3-2" },
    { id: "h9", name: "Fast Track", form: "2-1-3" },
    { id: "h10", name: "Speed Demon", form: "1-2-1" },
  ],
  "4": [
    { id: "h11", name: "Royal Flush", form: "3-2-1" },
    { id: "h12", name: "Diamond Star", form: "1-1-3" },
    { id: "h13", name: "Lucky Charm", form: "2-3-2" },
  ],
};

export default function Streak() {
  const [selectedHorse, setSelectedHorse] = useState<string>("");
  const [selectedRaces, setSelectedRaces] = useState<string[]>(["", "", "", ""]);
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const streakMutation = trpc.predictions.predictStreak.useMutation({
    onSuccess: (data) => {
      setResult(data);
      toast.success("Streak prediction ready!");
      setLoading(false);
    },
    onError: (error) => {
      toast.error(`Error: ${error.message}`);
      setLoading(false);
    },
  });

  const handleRaceChange = (index: number, raceId: string) => {
    const newRaces = [...selectedRaces];
    newRaces[index] = raceId;
    setSelectedRaces(newRaces);
    setResult(null);
  };

  const handleHorseChange = (horseId: string) => {
    setSelectedHorse(horseId);
    setResult(null);
  };

  const handlePredict = () => {
    if (!selectedHorse || selectedRaces.some((r) => !r)) {
      toast.error("Please select a horse and all 4 races");
      return;
    }

    setLoading(true);

    const races = selectedRaces.map((raceId) => {
      const race = MOCK_RACES.find((r) => r.id === raceId);
      return {
        horseName: selectedHorse,
        track: race?.track || "",
        raceType: "Thoroughbred",
        distance: race?.distance || 0,
        date: new Date().toISOString().split("T")[0],
        daysSinceLastRace: 7,
        prevRaceWon: 1,
        winStreak: 1,
        impliedProbability: 0.5,
        normalizedVolume: 0.75,
        marketActivityWindowHours: 24,
      };
    });

    streakMutation.mutate({ races });
  };

  // Get available horses from selected races
  const availableHorses = selectedRaces
    .filter((r) => r)
    .flatMap((raceId) => MOCK_HORSES[raceId as keyof typeof MOCK_HORSES] || [])
    .filter((horse, index, self) => self.findIndex((h) => h.id === horse.id) === index);

  const selectedHorseData = availableHorses.find((h) => h.id === selectedHorse);
  const allRacesSelected = selectedRaces.every((r) => r);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Four-Race Streak</h1>
          <p className="text-slate-400">Predict the odds of one horse winning four consecutive races</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Selection Panel */}
          <Card className="lg:col-span-2 bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Select Races & Horse</CardTitle>
              <CardDescription className="text-slate-400">
                Choose 4 consecutive races and a horse
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Race Selection */}
              <div className="space-y-3">
                <label className="text-sm font-semibold text-slate-300">Select 4 Races</label>
                {[0, 1, 2, 3].map((index) => (
                  <div key={index}>
                    <label className="text-xs text-slate-400 mb-1 block">Race {index + 1}</label>
                    <Select value={selectedRaces[index]} onValueChange={(value) => handleRaceChange(index, value)}>
                      <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                        <SelectValue placeholder="Choose a race..." />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-700 border-slate-600">
                        {MOCK_RACES.map((race) => (
                          <SelectItem key={race.id} value={race.id} className="text-white">
                            {race.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>

              {/* Horse Selection */}
              {allRacesSelected && (
                <div>
                  <label className="text-sm font-semibold text-slate-300 mb-2 block">
                    Select Horse
                  </label>
                  <Select value={selectedHorse} onValueChange={handleHorseChange}>
                    <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
                      <SelectValue placeholder="Choose a horse..." />
                    </SelectTrigger>
                    <SelectContent className="bg-slate-700 border-slate-600">
                      {availableHorses.map((horse) => (
                        <SelectItem key={horse.id} value={horse.id} className="text-white">
                          {horse.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Summary */}
              {allRacesSelected && selectedHorseData && (
                <div className="bg-slate-700 rounded-lg p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Horse:</span>
                    <span className="text-white font-semibold">{selectedHorseData.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Races:</span>
                    <span className="text-blue-400 font-semibold">
                      {selectedRaces.map((r) => MOCK_RACES.find((race) => race.id === r)?.track).join(" → ")}
                    </span>
                  </div>
                </div>
              )}

              {/* Predict Button */}
              <Button
                onClick={handlePredict}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white py-6 text-lg"
                disabled={loading || !allRacesSelected || !selectedHorse}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Calculating...
                  </>
                ) : (
                  <>
                    <TrendingUp className="mr-2 h-5 w-5" />
                    Calculate Streak Odds
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Results Panel */}
          <div className="space-y-4">
            {result ? (
              <>
                <Card className="bg-gradient-to-br from-purple-900 to-slate-800 border-purple-700">
                  <CardHeader>
                    <CardTitle className="text-white">Streak Probability</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="text-center">
                      <p className="text-4xl font-bold text-purple-400 mb-2">
                        {(result.streakProbability * 100).toFixed(4)}%
                      </p>
                      <p className="text-slate-300 text-sm">Odds: 1 in {result.streakOdds.toFixed(0)}</p>
                    </div>

                    <div className="border-t border-slate-700 pt-4 space-y-2">
                      <p className="text-xs text-slate-400 font-semibold">Individual Races:</p>
                      {result.predictions.map((pred: any, idx: number) => (
                        <div key={idx} className="flex justify-between items-center">
                          <span className="text-sm text-slate-300">Race {idx + 1}</span>
                          <span className="text-sm font-semibold text-blue-400">
                            {(pred.probability * 100).toFixed(1)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card className="bg-slate-800 border-slate-700">
                  <CardContent className="pt-6">
                    <p className="text-sm text-slate-300">
                      {selectedHorseData?.name} has a <span className="font-semibold text-purple-400">{(result.streakProbability * 100).toFixed(4)}%</span> chance of winning all 4 races.
                    </p>
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card className="bg-slate-800 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white text-lg">Streak Prediction</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-slate-300 space-y-3">
                  <p>
                    Select 4 consecutive races and a horse to calculate the probability of winning all 4.
                  </p>
                  <p className="text-xs text-slate-400">
                    Lower probabilities indicate rarer events with higher potential payoffs.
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

