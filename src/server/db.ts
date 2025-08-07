import { categoryDb, commentDb, postDb, tagDb, userDb } from './database';

// Export the database operations
export const db = {
  user: userDb,
  post: postDb,
  category: categoryDb,
  tag: tagDb,
  comment: commentDb,
}; 