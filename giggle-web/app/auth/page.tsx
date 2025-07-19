import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import AuthForm from '@/components/auth/AuthForm';

export default async function AuthPage() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get('refreshToken');
  console.log('[AuthPage] refreshToken:', refreshToken);

  if (refreshToken?.value) {
    console.log('[AuthPage] User is logged in, redirecting to /chat');
    redirect('/chat');
  } else {
    console.log('[AuthPage] No refreshToken, showing AuthForm');
  }

  return <AuthForm />;
}
