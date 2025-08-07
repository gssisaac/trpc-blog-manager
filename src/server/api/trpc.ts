import { initTRPC, TRPCError } from '@trpc/server';
import { type CreateNextContextOptions } from '@trpc/server/adapters/next';

// Create context for each request
export const createTRPCContext = (opts: CreateNextContextOptions) => {
  const { req, res } = opts;
  
  // Mock authentication - in real app, get from JWT/session
  const userId = req.headers.authorization?.replace('Bearer ', '') || null;
  
  return {
    req,
    res,
    userId, // Current user ID
  };
};

export type Context = Awaited<ReturnType<typeof createTRPCContext>>;

// Initialize tRPC
const t = initTRPC.context<Context>().create();

// Base router and procedure helpers
export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;

// Auth middleware
const enforceUserIsAuthed = t.middleware(({ ctx, next }) => {
  if (!ctx.userId) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  return next({
    ctx: {
      ...ctx,
      userId: ctx.userId, // Now guaranteed to be non-null
    },
  });
});

export const protectedProcedure = t.procedure.use(enforceUserIsAuthed); 