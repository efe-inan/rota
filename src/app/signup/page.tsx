import { AuthForm } from '@/components/auth/AuthForm';

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <AuthForm mode="signup" nextPath={next} />;
}
