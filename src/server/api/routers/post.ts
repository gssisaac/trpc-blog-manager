import { createTRPCRouter, protectedProcedure, publicProcedure } from '../trpc';
import { db, services } from '@/server/databases';

import { TRPCError } from '@trpc/server';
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
      const posts = await services.post.findMany({
        authorId: input?.authorId,
        categoryId: input?.categoryId,
        tagId: input?.tagId,
        published: input?.published,
        search: input?.search,
      });

      // Get author information for each post
      const postsWithAuthors = await Promise.all(
        posts.map(async (post) => {
          const author = await services.user.findById(post.author_id);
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
        nextCursor: (startIndex + limit) < postsWithAuthors.length ? (startIndex + limit).toString() : null,
      };
    }),

  // Get post by ID with author info
  getById: publicProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input }) => {
      const post = await db
        .selectFrom('posts')
        .leftJoin('categories', 'categories.id', 'posts.category_id')
        .selectAll('posts')
        .select(['categories.name as category_name', 'categories.slug as category_slug'])
        .where('posts.id', '=', input.id)
        .executeTakeFirst();

      if (!post) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Post not found',
        });
      }

      // Get tags for the post
      const tags = await db
        .selectFrom('tags')
        .innerJoin('post_tags', 'post_tags.tag_id', 'tags.id')
        .selectAll('tags')
        .where('post_tags.post_id', '=', post.id)
        .execute();

      // Get comments for the post
      const comments = await db
        .selectFrom('comments')
        .leftJoin('users', 'users.id', 'comments.author_id')
        .select([
          'comments.id',
          'comments.content',
          'comments.created_at',
          'comments.author_id',
          'users.name as author_name',
          'users.avatar_url as author_avatar'
        ])
        .where('comments.post_id', '=', post.id)
        .orderBy('comments.created_at', 'desc')
        .execute();

      // Get author
      const author = await db
        .selectFrom('users')
        .selectAll()
        .where('id', '=', post.author_id)
        .executeTakeFirst();

      return {
        ...post,
        tags,
        comments,
        author,
      };
    }),

  // Get post by slug
  getBySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ input }) => {
      const post = await db
        .selectFrom('posts')
        .leftJoin('categories', 'categories.id', 'posts.category_id')
        .selectAll('posts')
        .select(['categories.name as category_name', 'categories.slug as category_slug'])
        .where('posts.slug', '=', input.slug)
        .executeTakeFirst();

      if (!post) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Post not found',
        });
      }

      // Get tags for the post
      const tags = await db
        .selectFrom('tags')
        .innerJoin('post_tags', 'post_tags.tag_id', 'tags.id')
        .selectAll('tags')
        .where('post_tags.post_id', '=', post.id)
        .execute();

      // Get comments for the post
      const comments = await db
        .selectFrom('comments')
        .leftJoin('users', 'users.id', 'comments.author_id')
        .select([
          'comments.id',
          'comments.content',
          'comments.created_at',
          'comments.author_id',
          'users.name as author_name',
          'users.avatar_url as author_avatar'
        ])
        .where('comments.post_id', '=', post.id)
        .orderBy('comments.created_at', 'desc')
        .execute();

      // Get author
      const author = await db
        .selectFrom('users')
        .selectAll()
        .where('id', '=', post.author_id)
        .executeTakeFirst();

      return {
        ...post,
        tags,
        comments,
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
      const post = await services.post.create({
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
      const post = await services.post.findById(input.id);
      if (!post) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Post not found',
        });
      }

      // Check if user is author or admin
      const user = await services.user.findById(ctx.userId);
      if (post.author_id !== ctx.userId && user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Not authorized to update this post',
        });
      }

      const { id, ...updateData } = input;
      const updated = await services.post.update(id, {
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
      const post = await services.post.findById(input.id);
      if (!post) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Post not found',
        });
      }

      // Check if user is author or admin
      const user = await services.user.findById(ctx.userId);
      if (post.author_id !== ctx.userId && user?.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Not authorized to delete this post',
        });
      }

      await services.post.delete(input.id);
      return { success: true };
    }),

  // Get user's own posts
  getMyPosts: protectedProcedure
    .query(async ({ ctx }) => {
      const posts = await services.post.findMany({ authorId: ctx.userId });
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
      const posts = await services.post.findMany({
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
      const posts = await services.post.findMany({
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