export const mockRacecards = {
    meetings: [
        {
            id: "mtg_1",
            track: "Ascot",
            races: [
                {
                    id: "rc_101",
                    time: new Date(Date.now() + 600000).toISOString(), // 10 minutes from now
                    status: "Active",
                    distance: "1200m",
                    runners: [
                        { id: "h_1", name: "Swift Runner", odds: 2.5 },
                        { id: "h_2", name: "Dark Horse", odds: 5.0 },
                        { id: "h_3", name: "Lucky Charm", odds: 10.0 },
                    ],
                    result: null,
                },
                {
                    id: "rc_102",
                    time: new Date(Date.now() - 3600000).toISOString(), // 1 hour ago
                    status: "Finished",
                    distance: "1600m",
                    runners: [
                        { id: "h_4", name: "Fast Lane", odds: 3.0 },
                        { id: "h_5", name: "Midnight Star", odds: 4.5 },
                        { id: "h_6", name: "Silver Streak", odds: 8.0 },
                    ],
                    result: { winner: "h_4", placings: ["h_4", "h_6", "h_5"] },
                },
                {
                    id: "rc_103",
                    time: new Date(Date.now() + 7200000).toISOString(), // 2 hours from now
                    status: "Active",
                    distance: "2000m",
                    runners: [
                        { id: "h_7", name: "Golden Hoof", odds: 1.8 },
                        { id: "h_8", name: "Wild Card", odds: 6.0 },
                        { id: "h_9", name: "Slow Starter", odds: 15.0 },
                    ],
                    result: null,
                },
            ],
        },
    ],
};

export const mockOdds = {
    raceId: "rc_101",
    lastUpdated: new Date().toISOString(),
    runners: [
        { id: "h_1", odds: 2.4 },
        { id: "h_2", odds: 5.2 },
        { id: "h_3", odds: 9.5 },
    ],
};

export const mockHorseHistory = {
    horseId: "h_1",
    pastRaces: [
        { date: "2025-10-01", track: "Randwick", distance: "1200m", placing: 1 },
        { date: "2025-09-15", track: "Flemington", distance: "1400m", placing: 3 },
    ],
};
