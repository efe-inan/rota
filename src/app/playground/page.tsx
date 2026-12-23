import type { Metadata } from 'next';
import { createAdminClient } from '@/lib/supabase/server';
import { ensureDemoSeeded, DEMO_PROJECT_SLUG, DEMO_PUBLIC_KEY } from '@/lib/demo/seed';
import { getServerAppOrigin } from '@/lib/http/origin';
import { getDictionary, getLocale } from '@/i18n/server';
import { PlaygroundHost } from '@/components/playground/PlaygroundHost';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const dict = getDictionary(locale);
  return {
    title: dict.playground.title,
    description: dict.playground.subtitle,
    alternates: { canonical: '/playground' },
    openGraph: {
      title: dict.playground.title,
      description: dict.playground.subtitle,
      url: '/playground',
    },
  };
}

export default async function PlaygroundPage() {
  const appOrigin = getServerAppOrigin();

  let publicKey = DEMO_PUBLIC_KEY;
  try {
    const admin = createAdminClient();
    const { data: existing } = await admin
      .from('projects')
      .select('public_key')
      .eq('slug', DEMO_PROJECT_SLUG)
      .maybeSingle();

    if (existing?.public_key) {
      publicKey = existing.public_key;
    } else {
      const seeded = await ensureDemoSeeded(appOrigin);
      publicKey = seeded.publicKey;
    }
  } catch {
    // Render playground even if lookup/seed fails transiently during static/CI inspection
  }

  return <PlaygroundHost projectKey={publicKey} />;
}
