import { AdminLayout } from '../../components/layout/AdminLayout';
import { Card } from '../../components/ui/card';
import Link from 'next/link';
import { trpc } from '../../utils/api';

export default function AdminDashboardPage() {
  const { data: recentPosts } = trpc.post.getAll.useQuery({
    limit: 5,
  });

  const { data: userStats } = trpc.user.getAll.useQuery();
  const { data: categories } = trpc.category.getAll.useQuery();

  return (
    <AdminLayout>
      <h1 className="text-2xl font-semibold text-gray-900 mb-8">Dashboard</h1>

      {/* Stats overview */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 mb-8">
        <Card className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Total Users</h3>
          <p className="text-3xl font-bold text-indigo-600">
            {userStats?.count || 0}
          </p>
        </Card>
        <Card className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Categories</h3>
          <p className="text-3xl font-bold text-indigo-600">
            {categories?.length || 0}
          </p>
        </Card>
        <Card className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-2">Total Posts</h3>
          <p className="text-3xl font-bold text-indigo-600">
            {recentPosts?.posts.length || 0}
          </p>
        </Card>
      </div>

      {/* Recent posts */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-medium text-gray-900">Recent Posts</h2>
          <Link
            href="/admin/posts"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-500"
          >
            View all
          </Link>
        </div>
        <div className="space-y-4">
          {recentPosts?.posts.map((post) => (
            <Card key={post.id} className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-medium text-gray-900">
                    <Link
                      href={`/admin/posts/${post.id}`}
                      className="hover:text-indigo-600"
                    >
                      {post.title}
                    </Link>
                  </h3>
                  <div className="mt-1 text-sm text-gray-500">
                    by {post.author?.name} • {new Date(post.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      post.published
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}
                  >
                    {post.published ? 'Published' : 'Draft'}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-lg font-medium text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/admin/posts/new">
            <Card className="p-6 hover:bg-gray-50 cursor-pointer">
              <h3 className="text-base font-medium text-gray-900">Create New Post</h3>
              <p className="mt-1 text-sm text-gray-500">
                Write and publish a new blog post
              </p>
            </Card>
          </Link>
          <Link href="/admin/categories">
            <Card className="p-6 hover:bg-gray-50 cursor-pointer">
              <h3 className="text-base font-medium text-gray-900">Manage Categories</h3>
              <p className="mt-1 text-sm text-gray-500">
                Add or edit post categories
              </p>
            </Card>
          </Link>
          <Link href="/admin/users">
            <Card className="p-6 hover:bg-gray-50 cursor-pointer">
              <h3 className="text-base font-medium text-gray-900">User Management</h3>
              <p className="mt-1 text-sm text-gray-500">
                Manage user accounts and roles
              </p>
            </Card>
          </Link>
        </div>
      </div>
    </AdminLayout>
  );
}