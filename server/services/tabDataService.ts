/**
 * Tab.co.nz Data Service
 * Fetches live horse racing data from Tab.co.nz JSON feeds
 */

const TAB_BASE_URL = "https://json.tab.co.nz";

export interface Race {
  id: string;
  meetNo: number;
  raceNo: number;
  name: string;
  track: string;
  time: string;
  distance: number;
  status: string;
  horses: Horse[];
}

export interface Horse {
  id: string;
  number: number;
  name: string;
  jockey: string;
  trainer: string;
  odds?: number;
  form?: string;
}

export interface RaceSchedule {
  date: string;
  meetings: Meeting[];
}

export interface Meeting {
  meetNo: number;
  name: string;
  track: string;
  races: Race[];
}

/**
 * Fetch today's race schedule from Tab.co.nz
 */
export async function getTodaySchedule(): Promise<RaceSchedule | null> {
  try {
    const today = new Date().toISOString().split("T")[0];
    const response = await fetch(`${TAB_BASE_URL}/schedule/${today}`);

    if (!response.ok) {
      console.error(`Failed to fetch schedule: ${response.status}`);
      return null;
    }

    const data = await response.json();
    return parseScheduleData(data, today);
  } catch (error) {
    console.error("Error fetching Tab schedule:", error);
    return null;
  }
}

/**
 * Parse schedule data from Tab API response
 * Tab API structure: { meetings: [ { name, races: [ { number, name, entries: [...] } ] } ] }
 */
function parseScheduleData(data: any, date: string): RaceSchedule {
  const meetings: Meeting[] = [];

  if (!data || !data.meetings || !Array.isArray(data.meetings)) {
    console.error("Invalid schedule data format - missing meetings array");
    return { date, meetings };
  }

  for (const meeting of data.meetings) {
    const meetingName = meeting.name || "Unknown";
    const races: Race[] = [];

    if (meeting.races && Array.isArray(meeting.races)) {
      for (const race of meeting.races) {
        const horses: Horse[] = [];

        // Tab API returns entries (horses) in the race
        if (race.entries && Array.isArray(race.entries)) {
          for (const entry of race.entries) {
            // Skip scratched horses
            if (entry.scratched) continue;

            horses.push({
              id: `${entry.number}`,
              number: entry.number,
              name: entry.name || `Horse ${entry.number}`,
              jockey: entry.jockey || "Unknown",
              trainer: "Unknown",
            });
          }
        }

        // Only add race if it has horses
        if (horses.length > 0) {
          races.push({
            id: `${meetingName}-${race.number}`,
            meetNo: 1,
            raceNo: race.number,
            name: race.name || `Race ${race.number}`,
            track: meetingName,
            time: race.norm_time || race.time || "TBA",
            distance: race.length ? parseInt(race.length) : 0,
            status: race.status || "scheduled",
            horses,
          });
        }
      }
    }

    if (races.length > 0) {
      meetings.push({
        meetNo: 1,
        name: meetingName,
        track: meetingName,
        races,
      });
    }
  }

  return {
    date,
    meetings,
  };
}

/**
 * Cache for race data to reduce API calls
 */
const cache: Record<string, { data: any; timestamp: number }> = {};
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

/**
 * Get cached data if available and fresh
 */
function getCachedData(key: string): any | null {
  const cached = cache[key];
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
    return cached.data;
  }
  return null;
}

/**
 * Set cached data
 */
function setCachedData(key: string, data: any): void {
  cache[key] = { data, timestamp: Date.now() };
}

/**
 * Get today's races with caching
 */
export async function getTodayRacesWithCache(): Promise<Race[]> {
  const cacheKey = "today_races";
  const cached = getCachedData(cacheKey);

  if (cached) {
    return cached;
  }

  const schedule = await getTodaySchedule();
  if (!schedule) {
    return [];
  }

  const allRaces: Race[] = [];
  for (const meeting of schedule.meetings) {
    allRaces.push(...meeting.races);
  }

  setCachedData(cacheKey, allRaces);
  return allRaces;
}

