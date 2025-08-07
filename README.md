# tRPC Hello World with Kysely and PostgreSQL

This is a [Next.js](https://nextjs.org/) project bootstrapped with [`create-next-app`](https://github.com/vercel/next-app), featuring [tRPC](https://trpc.io/) for type-safe APIs and [Kysely](https://kysely.dev/) ORM with PostgreSQL.

## Features

- **Type-safe APIs** with tRPC
- **Modern ORM** with Kysely
- **PostgreSQL** database
- **TypeScript** throughout
- **Tailwind CSS** for styling
- **React Query** for client-side state management

## Getting Started

### Prerequisites

- Node.js 18+ 
- PostgreSQL installed and running

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

### Database Setup

1. Create a PostgreSQL database:
   ```sql
   CREATE DATABASE trpc_hello_world;
   ```

2. Set up environment variables by creating a `.env.local` file:
   ```
   DB_HOST=localhost
   DB_PORT=5432
   DB_USER=postgres
   DB_PASSWORD=your_password
   DB_NAME=trpc_hello_world
   ```

3. Run the database setup script:
   ```bash
   npm run setup-db
   ```

### Development

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Database Schema

The application uses two main tables:

### Users Table
- `id` (UUID, Primary Key)
- `email` (VARCHAR, Unique)
- `name` (VARCHAR)
- `role` (ENUM: 'admin', 'user', 'moderator')
- `created_at` (TIMESTAMP)

### Posts Table
- `id` (UUID, Primary Key)
- `title` (VARCHAR)
- `content` (TEXT)
- `author_id` (UUID, Foreign Key to users.id)
- `published` (BOOLEAN)
- `created_at` (TIMESTAMP)

## API Endpoints

### Users
- `GET /api/trpc/user.getAll` - Get all users with optional role filter
- `GET /api/trpc/user.getById` - Get user by ID
- `POST /api/trpc/user.create` - Create new user
- `PUT /api/trpc/user.update` - Update user
- `DELETE /api/trpc/user.delete` - Delete user
- `GET /api/trpc/user.me` - Get current user profile

### Posts
- `GET /api/trpc/post.getAll` - Get all posts with filters
- `GET /api/trpc/post.getById` - Get post by ID with author info
- `POST /api/trpc/post.create` - Create new post
- `GET /api/trpc/post.getMyPosts` - Get user's own posts

## Technology Stack

- **Frontend**: Next.js, React, TypeScript
- **Styling**: Tailwind CSS
- **Backend**: tRPC, Kysely ORM
- **Database**: PostgreSQL
- **State Management**: React Query

## Learn More

To learn more about the technologies used:

- [Next.js Documentation](https://nextjs.org/docs)
- [tRPC Documentation](https://trpc.io/docs)
- [Kysely Documentation](https://kysely.dev/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/) 