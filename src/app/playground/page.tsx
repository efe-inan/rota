import type { Metadata } from 'next';
import { ensureDemoSeeded, DEMO_PUBLIC_KEY } from '@/lib/demo/seed';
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
    const seeded = await ensureDemoSeeded(appOrigin);
    publicKey = seeded.publicKey;
  } catch {
    // Render playground even if seed call fails transiently during static/CI inspection
  }

  return <PlaygroundHost projectKey={publicKey} />;
}
