import { createTRPCRouter, protectedProcedure, publicProcedure } from '../trpc';

import { TRPCError } from '@trpc/server';
import { services } from '@/server/databases';
import { z } from 'zod';

export const commentRouter = createTRPCRouter({
  // Get comments for a post
  getByPost: publicProcedure
    .input(z.object({ postId: z.string() }))
    .query(async ({ input }) => {
      const comments = await services.comment.findMany({ postId: input.postId });
      return comments;
    }),

  // Create comment
  create: protectedProcedure
    .input(
      z.object({
        content: z.string().min(1),
        postId: z.string(),
        parentId: z.string().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      // Verify post exists
      const post = await services.post.findById(input.postId);
      if (!post) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Post not found',
        });
      }

      // Verify parent comment exists if provided
      if (input.parentId) {
        const parentComment = await services.comment.findById(input.parentId);
        if (!parentComment) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Parent comment not found',
          });
        }
      }

      const comment = await services.comment.create({
        content: input.content,
        post_id: input.postId,
        author_id: ctx.userId,
        parent_id: input.parentId || null,
      });

      return comment;
    }),

  // Update comment
  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        content: z.string().min(1),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const comment = await services.comment.findById(input.id);
      if (!comment) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Comment not found',
        });
      }

      // Check if user is author or admin
      const user = await services.user.findById(ctx.userId);
      if (comment.author_id !== ctx.userId && user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Not authorized to update this comment',
        });
      }

      const updated = await services.comment.update(input.id, {
        content: input.content,
      });

      return updated;
    }),

  // Delete comment
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const comment = await services.comment.findById(input.id);
      if (!comment) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Comment not found',
        });
      }

      // Check if user is author or admin
      const user = await services.user.findById(ctx.userId);
      if (comment.author_id !== ctx.userId && user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Not authorized to delete this comment',
        });
      }

      await services.comment.delete(input.id);
      return { success: true };
    }),
});