import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Layout } from '@/components/layout/Layout';
import Link from 'next/link';
import { Textarea } from '@/components/ui/textarea';
import { trpc } from '@/utils/api';
import { useRouter } from 'next/router';
import { useSession } from 'next-auth/react';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';

export default function BlogPostPage() {
  const router = useRouter();
  const { slug } = router.query;
  const { data: session } = useSession();
  const { toast } = useToast();
  const [comment, setComment] = useState('');

  const { data: post, refetch: refetchPost } = trpc.post.getBySlug.useQuery(
    { slug: slug as string },
    { enabled: !!slug }
  );

  const addComment = trpc.comment.create.useMutation({
    onSuccess: () => {
      setComment('');
      refetchPost();
      toast({
        title: 'Comment added',
        description: 'Your comment has been posted successfully.',
      });
    },
  });

  if (!post) {
    return (
      <Layout>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center py-16">
            <h1 className="text-2xl font-semibold text-gray-900">Post not found</h1>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Post header */}
        <div className="mb-8">
          {post.featured_image && (
            <img
              src={post.featured_image}
              alt={post.title}
              className="w-full h-64 object-cover rounded-lg mb-8"
            />
          )}
          <h1 className="text-3xl font-bold text-gray-900 mb-4">{post.title}</h1>
          <div className="flex items-center space-x-4 text-sm text-gray-500">
            <div className="flex items-center">
              {post.author?.avatar_url && (
                <img
                  src={post.author.avatar_url}
                  alt={post.author.name}
                  className="h-8 w-8 rounded-full mr-2"
                />
              )}
              <span>{post.author?.name}</span>
            </div>
            <span>•</span>
            <time dateTime={new Date(post.created_at).toISOString()}>
              {new Date(post.created_at).toLocaleDateString()}
            </time>
            {post.category_name && (
              <>
                <span>•</span>
                <Link
                  href={`/categories/${post.category_slug}`}
                  className="text-indigo-600 hover:text-indigo-500"
                >
                  {post.category_name}
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Post content */}
        <div className="prose prose-indigo max-w-none">
          {post.content}
        </div>

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="mt-8 flex flex-wrap gap-2">
            {post.tags.map((tag: { id: string; name: string; slug: string }) => (
              <Link
                key={tag.id}
                href={`/tags/${tag.slug}`}
                className="inline-flex items-center px-3 py-0.5 rounded-full text-sm font-medium bg-indigo-100 text-indigo-800 hover:bg-indigo-200"
              >
                {tag.name}
              </Link>
            ))}
          </div>
        )}

        {/* Comments section */}
        <div className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Comments</h2>

          {/* Comment form */}
          {session ? (
            <div className="mb-8">
              <Textarea
                placeholder="Write a comment..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="mb-4"
              />
              <Button
                onClick={() =>
                  addComment.mutate({
                    content: comment,
                    postId: post.id,
                  })
                }
                disabled={!comment.trim() || addComment.isLoading}
              >
                Post Comment
              </Button>
            </div>
          ) : (
            <Card className="p-4 mb-8 bg-gray-50">
              <p className="text-gray-600">
                Please{' '}
                <Link href="/auth/signin" className="text-indigo-600 hover:text-indigo-500">
                  sign in
                </Link>{' '}
                to leave a comment.
              </p>
            </Card>
          )}

          {/* Comments list */}
          <div className="space-y-6">
            {post.comments?.map((comment: { 
              id: string; 
              content: string; 
              created_at: string; 
              author_id: string; 
              author_name: string | null; 
              author_avatar: string | null 
            }) => (
              <Card key={comment.id} className="p-6">
                <div className="flex items-center mb-4">
                  <div>
                    <div className="font-medium text-gray-900">
                      {comment.author_name || comment.author_id}
                    </div>
                    <div className="text-sm text-gray-500">
                      {new Date(comment.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <p className="text-gray-700">{comment.content}</p>
              </Card>
            ))}
          </div>
        </div>
      </article>
    </Layout>
  );
}