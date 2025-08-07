import { Generated, Kysely, PostgresDialect } from 'kysely';

import { Pool } from 'pg';

// Database schema types
export interface Database {
  users: UsersTable;
  posts: PostsTable;
  categories: CategoriesTable;
  tags: TagsTable;
  post_tags: PostTagsTable;
  comments: CommentsTable;
}

export interface UsersTable {
  id: Generated<string>;
  email: string;
  name: string;
  password_hash: string;
  role: 'admin' | 'user' | 'moderator';
  avatar_url: string | null;
  bio: string | null;
  created_at: Generated<Date>;
  updated_at: Date;
}

export interface CategoriesTable {
  id: Generated<string>;
  name: string;
  slug: string;
  description: string | null;
  created_at: Generated<Date>;
}

export interface TagsTable {
  id: Generated<string>;
  name: string;
  slug: string;
  created_at: Generated<Date>;
}

export interface PostsTable {
  id: Generated<string>;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  author_id: string;
  category_id: string | null;
  featured_image: string | null;
  published: boolean;
  published_at: Date | null;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

export interface PostTagsTable {
  post_id: string;
  tag_id: string;
}

export interface CommentsTable {
  id: Generated<string>;
  content: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  created_at: Generated<Date>;
  updated_at: Generated<Date>;
}

// Database connection
const dialect = new PostgresDialect({
  pool: new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    database: process.env.DB_NAME || 'trpc_hello_world',
  }),
});

export const db = new Kysely<Database>({
  dialect,
});

// Database operations
export const userDb = {
  findMany: async (filter?: { role?: string }) => {
    let query = db.selectFrom('users').selectAll();
    
    if (filter?.role) {
      query = query.where('role', '=', filter.role as 'admin' | 'user' | 'moderator');
    }
    
    return await query.execute();
  },

  findByEmail: async (email: string) => {
    const result = await db
      .selectFrom('users')
      .selectAll()
      .where('email', '=', email)
      .executeTakeFirst();
    
    return result || null;
  },
  
  findById: async (id: string) => {
    const result = await db
      .selectFrom('users')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    
    return result || null;
  },
  
  create: async (data: Omit<UsersTable, 'id' | 'created_at'>) => {
    const { updated_at, ...insertData } = data;
    const result = await db
      .insertInto('users')
      .values({
        ...insertData,
        updated_at: new Date(),
      })
      .returningAll()
      .executeTakeFirst();
    
    return result!;
  },
  
  update: async (id: string, data: Partial<Omit<UsersTable, 'id' | 'created_at'>>) => {
    const { updated_at, ...updateData } = data;
    const result = await db
      .updateTable('users')
      .set({
        ...updateData,
        updated_at: new Date(),
      })
      .where('id', '=', id)
      .returningAll()
      .executeTakeFirst();
    
    return result || null;
  },
  
  delete: async (id: string) => {
    const result = await db
      .deleteFrom('users')
      .where('id', '=', id)
      .returning('id')
      .executeTakeFirst();
    
    return !!result;
  },
};

export const postDb = {
  findMany: async (filter?: { 
    authorId?: string; 
    published?: boolean;
    categoryId?: string;
    tagId?: string;
    search?: string;
  }) => {
    let query = db.selectFrom('posts')
      .leftJoin('categories', 'categories.id', 'posts.category_id')
      .selectAll('posts')
      .select(['categories.name as category_name', 'categories.slug as category_slug']);
    
    if (filter?.authorId) {
      query = query.where('posts.author_id', '=', filter.authorId);
    }
    
    if (filter?.published !== undefined) {
      query = query.where('posts.published', '=', filter.published);
    }

    if (filter?.categoryId) {
      query = query.where('posts.category_id', '=', filter.categoryId);
    }

    if (filter?.tagId) {
      query = query
        .innerJoin('post_tags', 'post_tags.post_id', 'posts.id')
        .where('post_tags.tag_id', '=', filter.tagId);
    }

    if (filter?.search) {
      query = query.where((eb) => eb.or([
        eb('posts.title', 'ilike', `%${filter.search}%`),
        eb('posts.content', 'ilike', `%${filter.search}%`)
      ]));
    }
    
    return await query.execute();
  },
  
  findById: async (id: string) => {
    const result = await db
      .selectFrom('posts')
      .leftJoin('categories', 'categories.id', 'posts.category_id')
      .selectAll('posts')
      .select(['categories.name as category_name', 'categories.slug as category_slug'])
      .where('posts.id', '=', id)
      .executeTakeFirst();
    
    if (result) {
      // Get tags for the post
      const tags = await db
        .selectFrom('tags')
        .innerJoin('post_tags', 'post_tags.tag_id', 'tags.id')
        .selectAll('tags')
        .where('post_tags.post_id', '=', id)
        .execute();

      // Get comments for the post
      const comments = await db
        .selectFrom('comments')
        .selectAll()
        .where('post_id', '=', id)
        .orderBy('created_at', 'desc')
        .execute();

      return { ...result, tags, comments };
    }

    return null;
  },
  
  create: async (data: Omit<PostsTable, 'id' | 'created_at' | 'updated_at'> & { tags?: string[] }) => {
    const { tags, ...postData } = data;
    
    const result = await db.transaction().execute(async (trx) => {
      const post = await trx
        .insertInto('posts')
        .values({
          ...postData,
          slug: data.slug || data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        })
        .returningAll()
        .executeTakeFirst();

      if (tags && tags.length > 0 && post) {
        await trx
          .insertInto('post_tags')
          .values(
            tags.map(tagId => ({
              post_id: post.id,
              tag_id: tagId
            }))
          )
          .execute();
      }

      return post;
    });
    
    return result!;
  },
  
  update: async (id: string, data: Partial<Omit<PostsTable, 'id' | 'created_at' | 'updated_at'>> & { tags?: string[] }) => {
    const { tags, ...postData } = data;
    
    const result = await db.transaction().execute(async (trx) => {
      const post = await trx
        .updateTable('posts')
        .set({
          ...postData,
          updated_at: new Date(),
        })
        .where('id', '=', id)
        .returningAll()
        .executeTakeFirst();

      if (tags && post) {
        // Delete existing tags
        await trx
          .deleteFrom('post_tags')
          .where('post_id', '=', id)
          .execute();

        // Insert new tags
        if (tags.length > 0) {
          await trx
            .insertInto('post_tags')
            .values(
              tags.map(tagId => ({
                post_id: id,
                tag_id: tagId
              }))
            )
            .execute();
        }
      }

      return post;
    });
    
    return result || null;
  },
  
  delete: async (id: string) => {
    const result = await db
      .deleteFrom('posts')
      .where('id', '=', id)
      .returning('id')
      .executeTakeFirst();
    
    return !!result;
  },
};

export const categoryDb = {
  findMany: async () => {
    return await db
      .selectFrom('categories')
      .selectAll()
      .orderBy('name')
      .execute();
  },

  findById: async (id: string) => {
    return await db
      .selectFrom('categories')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
  },

  create: async (data: Omit<CategoriesTable, 'id' | 'created_at'>) => {
    return await db
      .insertInto('categories')
      .values({
        ...data,
        slug: data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      })
      .returningAll()
      .executeTakeFirst();
  },

  update: async (id: string, data: Partial<Omit<CategoriesTable, 'id' | 'created_at'>>) => {
    return await db
      .updateTable('categories')
      .set(data)
      .where('id', '=', id)
      .returningAll()
      .executeTakeFirst();
  },

  delete: async (id: string) => {
    const result = await db
      .deleteFrom('categories')
      .where('id', '=', id)
      .returning('id')
      .executeTakeFirst();
    
    return !!result;
  },
};

export const tagDb = {
  findMany: async () => {
    return await db
      .selectFrom('tags')
      .selectAll()
      .orderBy('name')
      .execute();
  },

  findById: async (id: string) => {
    return await db
      .selectFrom('tags')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
  },

  create: async (data: Omit<TagsTable, 'id' | 'created_at'>) => {
    return await db
      .insertInto('tags')
      .values({
        ...data,
        slug: data.slug || data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      })
      .returningAll()
      .executeTakeFirst();
  },

  update: async (id: string, data: Partial<Omit<TagsTable, 'id' | 'created_at'>>) => {
    return await db
      .updateTable('tags')
      .set(data)
      .where('id', '=', id)
      .returningAll()
      .executeTakeFirst();
  },

  delete: async (id: string) => {
    const result = await db
      .deleteFrom('tags')
      .where('id', '=', id)
      .returning('id')
      .executeTakeFirst();
    
    return !!result;
  },
};

export const commentDb = {
  findMany: async (filter: { postId: string }) => {
    return await db
      .selectFrom('comments')
      .leftJoin('users', 'users.id', 'comments.author_id')
      .select([
        'comments.id',
        'comments.content',
        'comments.created_at',
        'comments.updated_at',
        'comments.parent_id',
        'users.name as author_name',
        'users.avatar_url as author_avatar'
      ])
      .where('post_id', '=', filter.postId)
      .orderBy('comments.created_at', 'desc')
      .execute();
  },

  findById: async (id: string) => {
    const result = await db
      .selectFrom('comments')
      .selectAll()
      .where('id', '=', id)
      .executeTakeFirst();
    
    return result || null;
  },

  create: async (data: Omit<CommentsTable, 'id' | 'created_at' | 'updated_at'>) => {
    return await db
      .insertInto('comments')
      .values(data)
      .returningAll()
      .executeTakeFirst();
  },

  update: async (id: string, data: Pick<CommentsTable, 'content'>) => {
    return await db
      .updateTable('comments')
      .set({
        ...data,
        updated_at: new Date(),
      })
      .where('id', '=', id)
      .returningAll()
      .executeTakeFirst();
  },

  delete: async (id: string) => {
    const result = await db
      .deleteFrom('comments')
      .where('id', '=', id)
      .returning('id')
      .executeTakeFirst();
    
    return !!result;
  },
};


export const services = {
  user: userDb,
  post: postDb,
  category: categoryDb,
  tag: tagDb,
  comment: commentDb,
}; 