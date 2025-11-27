// /home/ubuntu/Equine-Oracle-System/server/services/hitRateService.ts

import { getDb } from "../db";
import { hitRateLogs, HitRateLog } from "../../drizzle/schema";
import { desc, sql } from "drizzle-orm";

/**
 * Calculates the current hit streak (consecutive correct predictions).
 * @param minRaces The minimum number of races to consider for the streak.
 * @returns The current hit streak count.
 */
export async function calculateHitStreak(minRaces: number = 30): Promise<number> {
    const db = getDb();

    // 1. Fetch the last 'minRaces' records, ordered by resultTimestamp descending
    const recentLogs: HitRateLog[] = await db.select()
        .from(hitRateLogs)
        .orderBy(desc(hitRateLogs.resultTimestamp))
        .limit(minRaces);

    if (recentLogs.length === 0) {
        return 0;
    }

    let streak = 0;
    for (const log of recentLogs) {
        if (log.hitRate === 1) {
            streak++;
        } else {
            // Streak broken
            break;
        }
    }

    return streak;
}

/**
 * Generates a daily summary of the agent's performance.
 * @returns A summary object with total races, hits, accuracy, and streak.
 */
export async function getDailyPerformanceSummary(): Promise<{
    totalRaces: number;
    totalHits: number;
    accuracy: number;
    currentStreak: number;
}> {
    const db = getDb();
    const today = new Date().toISOString().split('T')[0];
    
    // Calculate start and end of today (assuming UTC for simplicity, adjust for NZT in production)
    const startOfDay = new Date(today);
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

    // 1. Calculate total races and hits for today
    const result = await db.select({
        totalRaces: sql<number>`count(${hitRateLogs.id})`,
        totalHits: sql<number>`sum(${hitRateLogs.hitRate})`,
    })
    .from(hitRateLogs)
    .where(sql`${hitRateLogs.resultTimestamp} >= ${startOfDay} AND ${hitRateLogs.resultTimestamp} < ${endOfDay}`);

    const totalRaces = result[0]?.totalRaces || 0;
    const totalHits = result[0]?.totalHits || 0;
    const accuracy = totalRaces > 0 ? totalHits / totalRaces : 0;

    // 2. Calculate current streak
    const currentStreak = await calculateHitStreak(30);

    return {
        totalRaces,
        totalHits,
        accuracy,
        currentStreak,
    };
}

/**
 * Sends a daily performance summary email.
 * NOTE: This is a placeholder. Actual email implementation (e.g., using a dedicated MCP tool or service)
 * will replace the console log.
 */
export async function sendDailySummaryEmail(recipient: string): Promise<void> {
    const summary = await getDailyPerformanceSummary();
    const subject = `Equine Oracle Daily Performance Summary: ${new Date().toDateString()}`;
    const body = `
        Dear User,

        Here is the daily performance summary for the Equine Oracle prediction agent:

        - Total Races Processed Today: ${summary.totalRaces}
        - Total Hits Today: ${summary.totalHits}
        - Daily Accuracy: ${(summary.accuracy * 100).toFixed(2)}%
        - Current Hit Streak (over last 30 races): ${summary.currentStreak}

        Keep up the great work!
        - Manus, Your Autonomous Agent
    `;

    console.log("--- DAILY SUMMARY EMAIL ---");
    console.log(`To: ${recipient}`);
    console.log(`Subject: ${subject}`);
    console.log(body);
    console.log("-------------------------");

    // TODO: Replace with actual email sending logic (e.g., using a dedicated MCP tool)
}
