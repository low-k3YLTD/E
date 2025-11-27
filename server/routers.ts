import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { adminRouter } from "./routers/adminRouter";
import { publicProcedure, router } from "./_core/trpc";
import { predictionsRouter } from "./routers/predictions";
import { oracleRouter } from "./routers/oracleRouter";
import { getTodayRacesWithCache } from "./services/tabDataService";
import { livePredictorRouter } from "./routers/livePredictor";
import { stripeRouter } from "./routers/stripeRouter";

export const appRouter = router({
  system: systemRouter,
  admin: adminRouter,

  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
    getTodayRaces: publicProcedure.query(async () => {
      try {
        const races = await getTodayRacesWithCache();
        return races;
      } catch (error) {
        console.error("Error fetching races:", error);
        return [];
      }
    }),
  }),

  predictions: predictionsRouter,

  oracle: oracleRouter,

  livePredictor: livePredictorRouter,
  stripe: stripeRouter,
});

export type AppRouter = typeof appRouter;

