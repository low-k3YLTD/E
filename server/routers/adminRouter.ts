/**
 * Admin Router
 * Manages admin-only operations like user access control and subscription management
 */

import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import { TRPCError } from "@trpc/server";
import { grantAdminAccess, getUserByEmail, grantUserSubscription, getOrCreateSubscriptionTier } from "../db";

// Middleware to check if user is admin
const adminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.user?.role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Admin access required",
    });
  }
  return next({ ctx });
});

export const adminRouter = router({
  /**
   * Grant admin access to a user by email
   */
  grantAdminAccess: adminProcedure
    .input(z.object({ email: z.string().email() }))
    .mutation(async ({ input }) => {
      try {
        const success = await grantAdminAccess(input.email);
        
        if (!success) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: `User with email ${input.email} not found`,
          });
        }

        return {
          success: true,
          message: `Admin access granted to ${input.email}`,
        };
      } catch (error) {
        console.error("[AdminRouter] Error granting admin access:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Failed to grant admin access",
        });
      }
    }),

  /**
   * Grant subscription tier to user by email
   */
  grantSubscription: adminProcedure
    .input(
      z.object({
        email: z.string().email(),
        tierName: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const user = await getUserByEmail(input.email);
        if (!user) {
          throw new TRPCError({
            code: "NOT_FOUND",
            message: `User with email ${input.email} not found`,
          });
        }

        // Get or create tier
        const tier = await getOrCreateSubscriptionTier(input.tierName, {
          monthly: 999999,
          streak: 999999,
        });

        if (!tier) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to create subscription tier",
          });
        }

        // Grant subscription
        const success = await grantUserSubscription(user.id, tier.id);

        if (!success) {
          throw new TRPCError({
            code: "INTERNAL_SERVER_ERROR",
            message: "Failed to grant subscription",
          });
        }

        return {
          success: true,
          message: `${input.tierName} subscription granted to ${input.email}`,
        };
      } catch (error) {
        console.error("[AdminRouter] Error granting subscription:", error);
        throw error;
      }
    }),
});
