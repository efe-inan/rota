import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createAdminClient, getAuthenticatedUser } from '@/lib/supabase/server';
import { DEMO_WORKSPACE_SLUG } from '@/lib/demo/seed';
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
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('profiles')
    .select('is_demo')
    .eq('id', user.id)
    .maybeSingle();
  if (profile?.is_demo) {
    redirect(`/app/${DEMO_WORKSPACE_SLUG}/feedback`);
  }
  return <OnboardingForm />;
}
