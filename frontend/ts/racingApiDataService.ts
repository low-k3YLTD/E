import axios from 'axios';

const API_BASE_URL = process.env.RACING_API_BASE_URL || "http://localhost:5000";
const API_KEY = process.env.RACING_API_KEY || "YOUR_API_KEY";

/**
 * Fetches the race schedule for the current day.
 * @returns A promise that resolves to the race schedule data.
 */
export async function getTodayRacecards(): Promise<any> {
    console.log("Fetching today's racecards...");
    const response = await axios.get(`${API_BASE_URL}/racecards/today`, {
        headers: { 'X-API-Key': API_KEY }
    });
    return response.data;
}

/**
 * Fetches the latest odds for a specific race.
 * @param raceId The ID of the race.
 * @returns A promise that resolves to the odds data.
 */
export async function getLiveOdds(raceId: string): Promise<any> {
    console.log(`Fetching live odds for race ${raceId}...`);
    const response = await axios.get(`${API_BASE_URL}/odds/race/${raceId}`, {
        headers: { 'X-API-Key': API_KEY }
    });
    return response.data;
}

/**
 * Fetches the final result for a completed race.
 * @param raceId The ID of the race.
 * @returns A promise that resolves to the race result data.
 */
export async function getRaceResult(raceId: string): Promise<any> {
    console.log(`Fetching race result for race ${raceId}...`);
    const response = await axios.get(`${API_BASE_URL}/results/race/${raceId}`, {
        headers: { 'X-API-Key': API_KEY }
    });
    return response.data;
}

/**
 * Fetches historical performance data for a horse.
 * @param horseId The ID of the horse.
 * @returns A promise that resolves to the horse's history data.
 */
export async function getHorseHistory(horseId: string): Promise<any> {
    console.log(`Fetching history for horse ${horseId}...`);
    const response = await axios.get(`${API_BASE_URL}/horses/${horseId}/results`, {
        headers: { 'X-API-Key': API_KEY }
    });
    return response.data;
}
