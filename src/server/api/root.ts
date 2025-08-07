import { categoryRouter } from './routers/category';
import { commentRouter } from './routers/comment';
import { createTRPCRouter } from './trpc';
import { postRouter } from './routers/post';
import { tagRouter } from './routers/tag';
import { userRouter } from './routers/user';

export const appRouter = createTRPCRouter({
  user: userRouter,
  post: postRouter,
  category: categoryRouter,
  tag: tagRouter,
  comment: commentRouter,
});

export type AppRouter = typeof appRouter; 