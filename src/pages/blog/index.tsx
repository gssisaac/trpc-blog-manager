import { Card } from '../../components/ui/card';
import { Input } from '../../components/ui/input';
import { Layout } from '../../components/layout/Layout';
import Link from 'next/link';
import { Select } from '../../components/ui/select';
import { trpc } from '../../utils/api';
import { useState } from 'react';

export default function BlogPage() {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagId, setTagId] = useState('');

  const { data: posts, fetchNextPage, hasNextPage } = trpc.post.getAll.useInfiniteQuery(
    {
      limit: 12,
      search,
      categoryId: categoryId || undefined,
      tagId: tagId || undefined,
      published: true,
    },
    {
      getNextPageParam: (lastPage: { nextCursor: string | null }) => lastPage.nextCursor,
    }
  );

  const { data: categories } = trpc.category.getAll.useQuery();
  const { data: tags } = trpc.tag.getAll.useQuery();

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Filters */}
        <div className="mb-8 space-y-4">
          <Input
            type="text"
            placeholder="Search posts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-md"
          />
          <div className="flex space-x-4">
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="max-w-xs rounded-md border border-gray-300 bg-white py-2 pl-3 pr-10 text-left shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
            >
              <option value="">All Categories</option>
              {categories?.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
            <select
              value={tagId}
              onChange={(e) => setTagId(e.target.value)}
              className="max-w-xs rounded-md border border-gray-300 bg-white py-2 pl-3 pr-10 text-left shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
            >
              <option value="">All Tags</option>
              {tags?.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Posts grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts?.pages.map((page) =>
            page.posts.map((post) => (
              <Card key={post.id} className="hover:shadow-lg transition-shadow">
                {post.featured_image && (
                  <img
                    src={post.featured_image}
                    alt={post.title}
                    className="h-48 w-full object-cover"
                  />
                )}
                <div className="p-6">
                  <div className="flex items-center space-x-2 mb-2">
                    {post.category_name && (
                      <Link
                        href={`/categories/${post.category_slug}`}
                        className="text-sm text-indigo-600 hover:text-indigo-500"
                      >
                        {post.category_name}
                      </Link>
                    )}
                    <span className="text-gray-300">•</span>
                    <span className="text-sm text-gray-500">
                      {new Date(post.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    <Link href={`/blog/${post.slug}`} className="hover:text-indigo-600">
                      {post.title}
                    </Link>
                  </h3>
                  <p className="mt-2 text-sm text-gray-600 line-clamp-3">
                    {post.excerpt || post.content}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <Link
                      href={`/blog/${post.slug}`}
                      className="text-indigo-600 hover:text-indigo-500 text-sm font-medium"
                    >
                      Read more →
                    </Link>
                    {post.author && (
                      <div className="flex items-center">
                        {post.author.avatar_url && (
                          <img
                            src={post.author.avatar_url}
                            alt={post.author.name}
                            className="h-6 w-6 rounded-full mr-2"
                          />
                        )}
                        <span className="text-sm text-gray-500">{post.author.name}</span>
                      </div>
                    )}
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>

        {/* Load more button */}
        {hasNextPage && (
          <div className="mt-8 text-center">
            <button
              onClick={() => fetchNextPage()}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
            >
              Load More
            </button>
          </div>
        )}
      </div>
    </Layout>
  );
}