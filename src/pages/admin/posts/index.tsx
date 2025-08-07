import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { AdminLayout } from '@/components/layout/AdminLayout';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import Link from 'next/link';
import { Select } from '@/components/ui/select';
import { trpc } from '@/utils/api';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function AdminPostsPage() {
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const { toast } = useToast();

  const {
    data: posts,
    refetch: refetchPosts,
    isLoading,
  } = trpc.post.getAll.useQuery({
    search,
    categoryId: categoryId || undefined,
  });

  const { data: categories } = trpc.category.getAll.useQuery();

  const deletePost = trpc.post.delete.useMutation({
    onSuccess: () => {
      refetchPosts();
      toast({
        title: 'Post deleted',
        description: 'The post has been deleted successfully.',
      });
    },
  });

  const togglePublish = trpc.post.update.useMutation({
    onSuccess: () => {
      refetchPosts();
      toast({
        title: 'Post updated',
        description: 'The post status has been updated successfully.',
      });
    },
  });

  return (
    <AdminLayout>
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-semibold text-gray-900">Posts</h1>
        <Link href="/admin/posts/new">
          <Button>Create New Post</Button>
        </Link>
      </div>

      {/* Filters */}
      <div className="mb-8 space-y-4">
        <div className="flex space-x-4">
          <Input
            type="text"
            placeholder="Search posts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-md"
          />
          <Select
            value={categoryId}
            onValueChange={setCategoryId}
          >
            <option value="">All Categories</option>
            {categories?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {/* Posts list */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-8">Loading...</div>
        ) : posts?.posts.length === 0 ? (
          <div className="text-center py-8 text-gray-500">No posts found</div>
        ) : (
          posts?.posts.map((post) => (
            <Card key={post.id} className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-medium text-gray-900">
                    <Link
                      href={`/admin/posts/${post.id}`}
                      className="hover:text-indigo-600"
                    >
                      {post.title}
                    </Link>
                  </h3>
                  <div className="mt-1 text-sm text-gray-500">
                    by {post.author?.name} • {new Date(post.created_at).toLocaleDateString()}
                    {post.category_name && (
                      <> • {post.category_name}</>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      post.published
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}
                  >
                    {post.published ? 'Published' : 'Draft'}
                  </span>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm">
                        Actions
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link href={`/admin/posts/${post.id}`}>
                          Edit
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() =>
                          togglePublish.mutate({
                            id: post.id,
                            published: !post.published,
                          })
                        }
                      >
                        {post.published ? 'Unpublish' : 'Publish'}
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => {
                          if (confirm('Are you sure you want to delete this post?')) {
                            deletePost.mutate({ id: post.id });
                          }
                        }}
                      >
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </AdminLayout>
  );
}