import { createTRPCRouter, protectedProcedure, publicProcedure } from '../trpc';

import { TRPCError } from '@trpc/server';
import { hash } from 'bcrypt';
import { services } from '@/server/databases';
import { z } from 'zod';

export const userRouter = createTRPCRouter({
  // Get all users with optional role filter
  getAll: publicProcedure
    .input(
      z.object({
        role: z.enum(['admin', 'user', 'moderator']).optional(),
      }).optional()
    )
    .query(async ({ input }) => {
      const users = await services.user.findMany(input);
      return {
        users,
        count: users.length,
      };
    }),

  // Get user by ID
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const user = await services.user.findById(input.id);
      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'User not found',
        });
      }
      return user;
    }),

  // Create new user (protected)
  create: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        name: z.string().min(1),
        password: z.string().min(8),
        role: z.enum(['admin', 'user', 'moderator']).default('user'),
      })
    )
    .mutation(async ({ input }) => {
      // Check if email already exists
      const existing = await services.user.findMany();
      if (existing.some(u => u.email === input.email)) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'Email already exists',
        });
      }

      const hashedPassword = await hash(input.password, 10);
      const user = await services.user.create({
        email: input.email,
        name: input.name,
        role: input.role,
        password_hash: hashedPassword,
        avatar_url: null,
        bio: null,
        updated_at: new Date(),
      });
      return user;
    }),

  // Update user (protected)
  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        email: z.string().email().optional(),
        name: z.string().min(1).optional(),
        role: z.enum(['admin', 'user', 'moderator']).optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const { id, ...updateData } = input;
      
      // Users can only update themselves (unless admin)
      const currentUser = await services.user.findById(ctx.userId);
      if (currentUser?.role !== 'admin' && ctx.userId !== id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Can only update your own profile',
        });
      }

      const user = await services.user.update(id, updateData);
      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'User not found',
        });
      }

      return user;
    }),

  // Delete user (admin only)
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const currentUser = await services.user.findById(ctx.userId);
      if (currentUser?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can delete users',
        });
      }

      const success = await services.user.delete(input.id);
      if (!success) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'User not found',
        });
      }

      return { deleted: true };
    }),

  // Get current user profile
  me: protectedProcedure
    .query(async ({ ctx }) => {
      const user = await services.user.findById(ctx.userId);
      if (!user) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'User not found',
        });
      }
      return user;
    }),
}); 