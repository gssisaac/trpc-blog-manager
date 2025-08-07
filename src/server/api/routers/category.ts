import { createTRPCRouter, protectedProcedure, publicProcedure } from '../trpc';

import { TRPCError } from '@trpc/server';
import { db } from '../../db';
import { z } from 'zod';

export const categoryRouter = createTRPCRouter({
  // Get all categories
  getAll: publicProcedure.query(async () => {
    const categories = await db.category.findMany();
    return categories;
  }),

  // Get category by ID
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const category = await db.category.findById(input.id);
      if (!category) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Category not found',
        });
      }
      return category;
    }),

  // Create category (admin only)
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        slug: z.string().optional(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const user = await db.user.findById(ctx.userId);
      if (user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can create categories',
        });
      }

      const category = await db.category.create({
        name: input.name,
        slug: input.slug || input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: input.description || null,
      });
      return category;
    }),

  // Update category (admin only)
  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().min(1).optional(),
        slug: z.string().optional(),
        description: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const user = await db.user.findById(ctx.userId);
      if (user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can update categories',
        });
      }

      const { id, ...updateData } = input;
      const category = await db.category.update(id, updateData);
      if (!category) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Category not found',
        });
      }

      return category;
    }),

  // Delete category (admin only)
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const user = await db.user.findById(ctx.userId);
      if (user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can delete categories',
        });
      }

      const success = await db.category.delete(input.id);
      if (!success) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Category not found',
        });
      }

      return { success: true };
    }),
});