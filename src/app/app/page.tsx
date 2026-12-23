import { redirect } from 'next/navigation';
import { createServerSupabaseClient, getAuthenticatedUser } from '@/lib/supabase/server';

export default async function AppIndexPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect('/login');
  }

  const supabase = await createServerSupabaseClient();
  const { data: memberships } = await supabase
    .from('workspace_members')
    .select('workspaces ( slug )')
    .eq('user_id', user.id)
    .limit(1);

  const firstSlug = (
    memberships?.[0]?.workspaces as unknown as { slug?: string } | null
  )?.slug;

  if (!firstSlug) {
    redirect('/onboarding');
  }

  redirect(`/app/${firstSlug}/feedback`);
}
