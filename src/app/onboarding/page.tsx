import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getAuthenticatedUser } from '@/lib/supabase/server';
import { OnboardingForm } from '@/components/auth/OnboardingForm';

export const metadata: Metadata = {
  title: 'Set up workspace',
  robots: { index: false, follow: false },
};

export default async function OnboardingPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect('/login?next=/onboarding');
  }
  return <OnboardingForm />;
}
