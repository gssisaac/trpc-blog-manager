import { AuthLayout } from '@/components/auth/AuthLayout';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { useRouter } from 'next/router';

export default function AuthErrorPage() {
  const router = useRouter();
  const { error } = router.query;

  let errorMessage = 'An error occurred during authentication';
  if (error === 'CredentialsSignin') {
    errorMessage = 'Invalid email or password';
  }

  return (
    <AuthLayout title="Authentication Error">
      <div className="text-center">
        <div className="mb-4 text-red-600">{errorMessage}</div>
        <div className="space-x-4">
          <Button
            variant="outline"
            onClick={() => router.back()}
          >
            Go Back
          </Button>
          <Link href="/auth/signin">
            <Button>Try Again</Button>
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}