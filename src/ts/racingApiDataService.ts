// /home/ubuntu/Equine-Oracle-System/src/ts/racingApiDataService.ts

import { RaceMeeting, RaceEvent, PredictionInput, RaceResult } from '../shared/types';
import { ML_SERVICE_URL, RACING_API_KEY, RACING_API_URL } from '../shared/const';
import { mockRaceMeetings, mockRaceEvents, mockRaceResults } from './mockData'; // Assuming mockData.ts exists

const API_BASE_URL = RACING_API_URL;
import { RACING_API_USERNAME, RACING_API_PASSWORD } from '../shared/const';

const API_BASE_URL = RACING_API_URL;
const API_USERNAME = RACING_API_USERNAME;
const API_PASSWORD = RACING_API_PASSWORD;
const CACHE_DURATION_MS = 3600000; // 1 hour cache

// Simple in-memory cache for demonstration
const cache = new Map<string, { data: any, timestamp: number }>();

/**
 * Generic API fetcher with error handling, rate limit check, and mock fallback.
 * @param endpoint The API endpoint path (e.g., '/meets')
 * @param params Query parameters
 * @param useMock Whether to force the use of mock data
 * @returns The API response data
 */
async function fetchApiData<T>(endpoint: string, params: Record<string, any> = {}, useMock: boolean = false): Promise<T> {
    const cacheKey = `${endpoint}:${JSON.stringify(params)}`;
    const cached = cache.get(cacheKey);

    if (cached && (Date.now() - cached.timestamp < CACHE_DURATION_MS)) {
        console.log(`Cache hit for ${endpoint}`);
        return cached.data as T;
    }

    if (useMock || !API_USERNAME || !API_PASSWORD) {
        console.warn(`Using mock data for ${endpoint}. API Credentials missing or mock forced.`);
        if (endpoint.includes('meets')) return mockRaceMeetings as T;
        if (endpoint.includes('events')) return mockRaceEvents as T;
        if (endpoint.includes('results')) return mockRaceResults as T;
        return {} as T;
    }

    const url = new URL(`${API_BASE_URL}${endpoint}`);
    Object.keys(params).forEach(key => url.searchParams.append(key, params[key]));

    const headers = new Headers();
    headers.set('Authorization', 'Basic ' + btoa(API_USERNAME + ":" + API_PASSWORD));

    try {
        const response = await fetch(url.toString(), { headers });

        if (response.status === 429) {
            console.error('API Rate Limit Exceeded. Falling back to mock data.');
            // Fallback to mock data on rate limit
            if (endpoint.includes('meets')) return mockRaceMeetings as T;
            if (endpoint.includes('events')) return mockRaceEvents as T;
            if (endpoint.includes('results')) return mockRaceResults as T;
            return {} as T;
        }

        if (!response.ok) {
            throw new Error(`API call failed with status: ${response.status}`);
        }

        const data = await response.json();
        cache.set(cacheKey, { data, timestamp: Date.now() });
        return data as T;

    } catch (error) {
        console.error(`Error fetching data from ${endpoint}:`, error);
        console.warn('Falling back to mock data due to fetch error.');
        // Fallback to mock data on any other error
        if (endpoint.includes('meets')) return mockRaceMeetings as T;
        if (endpoint.includes('events')) return mockRaceEvents as T;
        if (endpoint.includes('results')) return mockRaceResults as T;
        return {} as T;
    }
}

/**
 * Fetches upcoming race meetings for NZ/AU.
 * @param date The date to fetch meetings for (YYYY-MM-DD).
 */
export async function getUpcomingMeetings(date: string): Promise<RaceMeeting[]> {
    const data = await fetchApiData<{ meets: RaceMeeting[] }>('/meets', { date });
    // Filter for NZ/AU if the API supports it, otherwise rely on the 'australia' endpoint covering NZ
    return data.meets.filter(meet => meet.country === 'NZ' || meet.country === 'AU');
}

/**
 * Fetches details for a specific race event.
 * @param raceId The ID of the race event.
 */
export async function getRaceDetails(raceId: string): Promise<RaceEvent> {
    const data = await fetchApiData<{ race: RaceEvent }>(`/races/${raceId}`);
    return data.race;
}

/**
 * Fetches the results for a specific race event.
 * @param raceId The ID of the race event.
 */
export async function getRaceResults(raceId: string): Promise<RaceResult> {
    const data = await fetchApiData<{ results: RaceResult }>(`/results/${raceId}`);
    return data.results;
}

/**
 * Fetches all necessary data for a prediction run.
 * This is the main function for the continuous prediction agent.
 */
export async function fetchPredictionData(date: string): Promise<PredictionInput[]> {
    const meetings = await getUpcomingMeetings(date);
    const predictionInputs: PredictionInput[] = [];

    for (const meet of meetings) {
        // Assuming meet.races contains race IDs or we need another call to get race IDs
        // For now, we'll assume the meet object contains enough info to proceed to prediction
        // In a real scenario, we'd iterate through meet.races and call getRaceDetails for each.
        // Since the API structure is not fully known, this is a placeholder.
        
        // Placeholder logic: Create a mock PredictionInput for each race in the meeting
        // This needs to be replaced with actual data extraction from race details
        if (meet.races) {
            for (const race of meet.races) {
                predictionInputs.push({
                    raceId: race.raceId,
                    raceName: race.raceName,
                    // ... other required fields for ML model
                    horseData: [] // Placeholder for horse form/odds
                } as PredictionInput);
            }
        }
    }

    return predictionInputs;
}

// Placeholder for mockData.ts (needs to be created)
// The actual mock data should be created based on the expected API response structure.
// I will create a simple mockData.ts file now.
