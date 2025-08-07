import { AuthLayout } from '@/components/auth/AuthLayout';
import { signOut } from 'next-auth/react';
import { useEffect } from 'react';

export default function SignOutPage() {
  useEffect(() => {
    signOut({ callbackUrl: '/' });
  }, []);

  return (
    <AuthLayout title="Signing out...">
      <div className="text-center text-gray-600">
        Please wait while we sign you out...
      </div>
    </AuthLayout>
  );
}