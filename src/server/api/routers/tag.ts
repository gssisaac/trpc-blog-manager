import { createTRPCRouter, protectedProcedure, publicProcedure } from '../trpc';

import { TRPCError } from '@trpc/server';
import { services } from '@/server/databases';
import { z } from 'zod';

export const tagRouter = createTRPCRouter({
  // Get all tags
  getAll: publicProcedure.query(async () => {
    const tags = await services.tag.findMany();
    return tags;
  }),

  // Get tag by ID
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const tag = await services.tag.findById(input.id);
      if (!tag) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Tag not found',
        });
      }
      return tag;
    }),

  // Create tag (admin only)
  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        slug: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const user = await services.user.findById(ctx.userId);
      if (user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can create tags',
        });
      }

      const tag = await services.tag.create({
        name: input.name,
        slug: input.slug || input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      });
      return tag;
    }),

  // Update tag (admin only)
  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        name: z.string().min(1).optional(),
        slug: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const user = await services.user.findById(ctx.userId);
      if (user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can update tags',
        });
      }

      const { id, ...updateData } = input;
      const tag = await services.tag.update(id, updateData);
      if (!tag) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Tag not found',
        });
      }

      return tag;
    }),

  // Delete tag (admin only)
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const user = await services.user.findById(ctx.userId);
      if (user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admins can delete tags',
        });
      }

      const success = await services.tag.delete(input.id);
      if (!success) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Tag not found',
        });
      }

      return { success: true };
    }),
});