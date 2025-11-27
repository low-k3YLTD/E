import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, predictions, userSubscriptions, userCredits, subscriptionTiers, apiKeys, User, SubscriptionTier, UserCredit } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

/**
 * Get user by email
 */
export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}



/**
 * Get user's current subscription
 */
export async function getUserSubscription(userId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get subscription: database not available");
    return null;
  }

  try {
    const result = await db
      .select()
      .from(userSubscriptions)
      .where(eq(userSubscriptions.userId, userId))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get subscription:", error);
    throw error;
  }
}

/**
 * Get subscription tier details
 */
export async function getSubscriptionTier(tierId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get tier: database not available");
    return null;
  }

  try {
    const result = await db
      .select()
      .from(subscriptionTiers)
      .where(eq(subscriptionTiers.id, tierId))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get subscription tier:", error);
    throw error;
  }
}

/**
 * Get or create user credits
 */
export async function getUserCredits(userId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get credits: database not available");
    return null;
  }

  try {
    const result = await db
      .select()
      .from(userCredits)
      .where(eq(userCredits.userId, userId))
      .limit(1);

    if (result.length > 0) {
      return result[0];
    }

    // Create new credit record
    await db.insert(userCredits).values({
      userId,
      monthlyPredictionsUsed: 0,
      monthlyStreakPredictionsUsed: 0,
      monthResetDate: new Date(),
    });

    const newResult = await db
      .select()
      .from(userCredits)
      .where(eq(userCredits.userId, userId))
      .limit(1);

    return newResult.length > 0 ? newResult[0] : null;
  } catch (error) {
    console.error("[Database] Failed to get/create credits:", error);
    throw error;
  }
}

/**
 * Update user credits after prediction
 */
export async function updateUserCredits(userId: number, isPredictionStreak: boolean = false) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot update credits: database not available");
    return;
  }

  try {
    const credits = await getUserCredits(userId);
    if (!credits) return;

    if (isPredictionStreak) {
      await db
        .update(userCredits)
        .set({ monthlyStreakPredictionsUsed: credits.monthlyStreakPredictionsUsed + 1 })
        .where(eq(userCredits.userId, userId));
    } else {
      await db
        .update(userCredits)
        .set({ monthlyPredictionsUsed: credits.monthlyPredictionsUsed + 1 })
        .where(eq(userCredits.userId, userId));
    }
  } catch (error) {
    console.error("[Database] Failed to update credits:", error);
    throw error;
  }
}

/**
 * Get user's prediction history
 */
export async function getUserPredictions(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get predictions: database not available");
    return [];
  }

  try {
    const result = await db
      .select()
      .from(predictions)
      .where(eq(predictions.userId, userId))
      .orderBy(predictions.createdAt)
      .limit(limit);

    return result;
  } catch (error) {
    console.error("[Database] Failed to get predictions:", error);
    throw error;
  }
}

/**
 * Create or get subscription tier by name
 */
export async function getOrCreateSubscriptionTier(name: string, limits: { monthly: number; streak: number }) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot create tier: database not available");
    return undefined;
  }

  try {
    // Check if tier exists
    const existing = await db.select().from(subscriptionTiers).where(eq(subscriptionTiers.name, name)).limit(1);
    
    if (existing.length > 0) {
      return existing[0];
    }

    // Create new tier
    const result = await db.insert(subscriptionTiers).values({
      name,
      monthlyPredictionLimit: limits.monthly,
      monthlyStreakPredictionLimit: limits.streak,
      apiAccessAllowed: 1,
      monthlyPrice: 0,
    });

    const tierId = result[0];
    const newTier = await db.select().from(subscriptionTiers).where(eq(subscriptionTiers.id, tierId as any)).limit(1);
    return newTier[0];
  } catch (error) {
    console.error("[Database] Error creating subscription tier:", error);
    return undefined;
  }
}

/**
 * Grant subscription to user
 */
export async function grantUserSubscription(userId: number, tierId: number) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot grant subscription: database not available");
    return false;
  }

  try {
    // Deactivate existing subscriptions
    await db.update(userSubscriptions).set({ isActive: 0 }).where(eq(userSubscriptions.userId, userId));

    // Create new subscription
    await db.insert(userSubscriptions).values({
      userId,
      tierId,
      startDate: new Date(),
      isActive: 1,
    });

    // Initialize or update user credits
    const existingCredits = await db.select().from(userCredits).where(eq(userCredits.userId, userId)).limit(1);
    
    if (existingCredits.length === 0) {
      await db.insert(userCredits).values({
        userId,
        monthlyPredictionsUsed: 0,
        monthlyStreakPredictionsUsed: 0,
        monthResetDate: new Date(),
      });
    }

    return true;
  } catch (error) {
    console.error("[Database] Error granting subscription:", error);
    return false;
  }
}

/**
 * Check if user has prediction access
 */
export async function checkPredictionAccess(userId: number): Promise<{ hasAccess: boolean; tier?: SubscriptionTier; credits?: UserCredit }> {
  const db = await getDb();
  if (!db) {
    return { hasAccess: false };
  }

  try {
    const subscription = await getUserSubscription(userId);
    
    if (!subscription) {
      return { hasAccess: false };
    }

    const tier = await db.select().from(subscriptionTiers).where(eq(subscriptionTiers.id, subscription.tierId)).limit(1);
    const credits = await db.select().from(userCredits).where(eq(userCredits.userId, userId)).limit(1);

    if (tier.length === 0) {
      return { hasAccess: false };
    }

    return {
      hasAccess: true,
      tier: tier[0],
      credits: credits[0],
    };
  } catch (error) {
    console.error("[Database] Error checking prediction access:", error);
    return { hasAccess: false };
  }
}

/**
 * Grant admin access to user by email
 */
export async function grantAdminAccess(email: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot grant admin: database not available");
    return false;
  }

  try {
    const user = await getUserByEmail(email);
    if (!user) {
      console.error("[Database] User not found:", email);
      return false;
    }

    // Update user role to admin
    await db.update(users).set({ role: 'admin' }).where(eq(users.id, user.id));

    // Also grant unlimited subscription tier
    const unlimitedTier = await getOrCreateSubscriptionTier("Admin Unlimited", {
      monthly: 999999,
      streak: 999999,
    });

    if (unlimitedTier) {
      await grantUserSubscription(user.id, unlimitedTier.id);
    }

    console.log("[Database] Admin access granted to:", email);
    return true;
  } catch (error) {
    console.error("[Database] Error granting admin access:", error);
    return false;
  }
}


/**
 * Racing API Database Helpers
 */

import { racePredictions, raceResults, hitRateStats, InsertRacePrediction, InsertRaceResult } from "../drizzle/schema";

export async function savePrediction(prediction: InsertRacePrediction): Promise<void> {
  const db = await getDb();
  if (!db) return;

  try {
    await db.insert(racePredictions).values(prediction);
  } catch (error) {
    console.error("[DB] Error saving prediction:", error);
  }
}

export async function saveRaceResult(result: InsertRaceResult): Promise<void> {
  const db = await getDb();
  if (!db) return;

  try {
    await db.insert(raceResults).values(result);
  } catch (error) {
    console.error("[DB] Error saving race result:", error);
  }
}

export async function getHitRateStats(period: string, periodDate: string): Promise<any> {
  const db = await getDb();
  if (!db) return null;

  try {
    const result = await db
      .select()
      .from(hitRateStats)
      .where(eq(hitRateStats.period, period) && eq(hitRateStats.periodDate, periodDate))
      .limit(1);

    return result.length > 0 ? result[0] : null;
  } catch (error) {
    console.error("[DB] Error getting hit rate stats:", error);
    return null;
  }
}

export async function updateHitRateStats(
  period: string,
  periodDate: string,
  stats: {
    totalRaces: number;
    top1Hits: number;
    top3Hits: number;
    trifectaHits: number;
    firstFourHits: number;
  }
): Promise<void> {
  const db = await getDb();
  if (!db) return;

  try {
    const top1Rate = stats.totalRaces > 0 ? (stats.top1Hits / stats.totalRaces).toFixed(4) : "0";
    const top3Rate = stats.totalRaces > 0 ? (stats.top3Hits / stats.totalRaces).toFixed(4) : "0";
    const trifectaRate = stats.totalRaces > 0 ? (stats.trifectaHits / stats.totalRaces).toFixed(4) : "0";
    const firstFourRate = stats.totalRaces > 0 ? (stats.firstFourHits / stats.totalRaces).toFixed(4) : "0";

    await db
      .insert(hitRateStats)
      .values({
        period,
        periodDate,
        totalRaces: stats.totalRaces,
        top1Hits: stats.top1Hits,
        top3Hits: stats.top3Hits,
        trifectaHits: stats.trifectaHits,
        firstFourHits: stats.firstFourHits,
        top1HitRate: top1Rate,
        top3HitRate: top3Rate,
        trifectaHitRate: trifectaRate,
        firstFourHitRate: firstFourRate,
      })
      .onDuplicateKeyUpdate({
        set: {
          totalRaces: stats.totalRaces,
          top1Hits: stats.top1Hits,
          top3Hits: stats.top3Hits,
          trifectaHits: stats.trifectaHits,
          firstFourHits: stats.firstFourHits,
          top1HitRate: top1Rate,
          top3HitRate: top3Rate,
          trifectaHitRate: trifectaRate,
          firstFourHitRate: firstFourRate,
        },
      });
  } catch (error) {
    console.error("[DB] Error updating hit rate stats:", error);
  }
}
