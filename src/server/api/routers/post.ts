import { createTRPCRouter, protectedProcedure, publicProcedure } from '../trpc';

import { TRPCError } from '@trpc/server';
import { db } from '../../db';
import { z } from 'zod';

export const postRouter = createTRPCRouter({
  // Get all posts with filters
  getAll: publicProcedure
    .input(
      z.object({
        authorId: z.string().optional(),
        categoryId: z.string().optional(),
        tagId: z.string().optional(),
        published: z.boolean().optional(),
        search: z.string().optional(),
        limit: z.number().min(1).max(100).default(10),
        cursor: z.string().optional(), // For pagination
      }).optional()
    )
    .query(async ({ input }) => {
      const posts = await db.post.findMany({
        authorId: input?.authorId,
        categoryId: input?.categoryId,
        tagId: input?.tagId,
        published: input?.published,
        search: input?.search,
      });

      // Get author information for each post
      const postsWithAuthors = await Promise.all(
        posts.map(async (post) => {
          const author = await db.user.findById(post.author_id);
          return {
            ...post,
            author,
          };
        })
      );

      // Simple pagination simulation
      const limit = input?.limit || 10;
      const startIndex = input?.cursor ? parseInt(input.cursor) : 0;
      const paginatedPosts = postsWithAuthors.slice(startIndex, startIndex + limit);

      return {
        posts: paginatedPosts,
        nextCursor: paginatedPosts.length === limit ? (startIndex + limit).toString() : null,
      };
    }),

  // Get post by ID with author info
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const post = await db.post.findById(input.id);
      if (!post) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Post not found',
        });
      }

      const author = await db.user.findById(post.author_id);

      return {
        ...post,
        author,
      };
    }),

  // Create new post
  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(1),
        slug: z.string().optional(),
        excerpt: z.string().optional(),
        content: z.string().min(1),
        categoryId: z.string().optional(),
        tags: z.array(z.string()).optional(),
        featuredImage: z.string().optional(),
        published: z.boolean().default(false),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const post = await db.post.create({
        title: input.title,
        slug: input.slug || input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        excerpt: input.excerpt || null,
        content: input.content,
        category_id: input.categoryId || null,
        featured_image: input.featuredImage || null,
        published: input.published,
        published_at: input.published ? new Date() : null,
        author_id: ctx.userId,
        tags: input.tags,
      });

      return post;
    }),

  // Update post
  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        title: z.string().min(1).optional(),
        slug: z.string().optional(),
        excerpt: z.string().optional(),
        content: z.string().min(1).optional(),
        categoryId: z.string().optional(),
        tags: z.array(z.string()).optional(),
        featuredImage: z.string().optional(),
        published: z.boolean().optional(),
      })
    )
    .mutation(async ({ input, ctx }) => {
      const post = await db.post.findById(input.id);
      if (!post) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Post not found',
        });
      }

      // Check if user is author or admin
      const user = await db.user.findById(ctx.userId);
      if (post.author_id !== ctx.userId && user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Not authorized to update this post',
        });
      }

      const { id, ...updateData } = input;
      const updated = await db.post.update(id, {
        title: updateData.title,
        slug: updateData.slug,
        excerpt: updateData.excerpt,
        content: updateData.content,
        category_id: updateData.categoryId,
        featured_image: updateData.featuredImage,
        published: updateData.published,
        tags: updateData.tags,
      });

      return updated;
    }),

  // Delete post
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const post = await db.post.findById(input.id);
      if (!post) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Post not found',
        });
      }

      // Check if user is author or admin
      const user = await db.user.findById(ctx.userId);
      if (post.author_id !== ctx.userId && user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Not authorized to delete this post',
        });
      }

      await db.post.delete(input.id);
      return { success: true };
    }),

  // Get user's own posts
  getMyPosts: protectedProcedure
    .query(async ({ ctx }) => {
      const posts = await db.post.findMany({ authorId: ctx.userId });
      return posts;
    }),

  // Get posts by category
  getByCategory: publicProcedure
    .input(z.object({ 
      categoryId: z.string(),
      limit: z.number().min(1).max(100).default(10),
      cursor: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const posts = await db.post.findMany({
        categoryId: input.categoryId,
        published: true,
      });

      const limit = input.limit;
      const startIndex = input.cursor ? parseInt(input.cursor) : 0;
      const paginatedPosts = posts.slice(startIndex, startIndex + limit);

      return {
        posts: paginatedPosts,
        nextCursor: paginatedPosts.length === limit ? (startIndex + limit).toString() : null,
      };
    }),

  // Get posts by tag
  getByTag: publicProcedure
    .input(z.object({ 
      tagId: z.string(),
      limit: z.number().min(1).max(100).default(10),
      cursor: z.string().optional(),
    }))
    .query(async ({ input }) => {
      const posts = await db.post.findMany({
        tagId: input.tagId,
        published: true,
      });

      const limit = input.limit;
      const startIndex = input.cursor ? parseInt(input.cursor) : 0;
      const paginatedPosts = posts.slice(startIndex, startIndex + limit);

      return {
        posts: paginatedPosts,
        nextCursor: paginatedPosts.length === limit ? (startIndex + limit).toString() : null,
      };
    }),
});