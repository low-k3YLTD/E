// /home/ubuntu/Equine-Oracle-System/src/ts/mockData.ts

import { RaceMeeting, RaceEvent, RaceResult } from '../shared/types';

// Mock data structure based on assumed The Racing API response
export const mockRaceMeetings: { meets: RaceMeeting[] } = {
    meets: [
        {
            meetId: 'MOCK_NZ_ELLERSLIE_20251126',
            meetName: 'Ellerslie Races',
            country: 'NZ',
            date: '2025-11-26',
            races: [
                { raceId: 'R1', raceName: 'Ellerslie Race 1', status: 'Upcoming' },
                { raceId: 'R2', raceName: 'Ellerslie Race 2', status: 'Upcoming' },
                { raceId: 'R3', raceName: 'Ellerslie Race 3', status: 'Upcoming' },
            ]
        },
        {
            meetId: 'MOCK_AU_FLEMINGTON_20251126',
            meetName: 'Flemington Races',
            country: 'AU',
            date: '2025-11-26',
            races: [
                { raceId: 'R4', raceName: 'Flemington Race 4', status: 'Upcoming' },
                { raceId: 'R5', raceName: 'Flemington Race 5', status: 'Upcoming' },
            ]
        }
    ]
};

export const mockRaceEvents: { race: RaceEvent } = {
    race: {
        raceId: 'MOCK_RACE_ID',
        raceName: 'Mock Race Detail',
        meetName: 'Mock Meeting',
        startTime: new Date().toISOString(),
        horses: [
            { horseId: 'H1', horseName: 'Fast Horse', odds: 2.5, form: '1-2-3' },
            { horseId: 'H2', horseName: 'Slow Horse', odds: 10.0, form: '5-6-7' },
            { horseId: 'H3', horseName: 'Dark Horse', odds: 5.0, form: '3-1-2' },
        ]
    }
};

export const mockRaceResults: { results: RaceResult } = {
    results: {
        raceId: 'MOCK_RACE_ID',
        raceName: 'Mock Race Result',
        actualTop3: ['H1', 'H3', 'H2'],
        // Assuming RaceResult has a structure for the actual top 3
    }
};
