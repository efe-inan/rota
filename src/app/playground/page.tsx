import { headers } from 'next/headers';
import { ensureDemoSeeded, DEMO_PUBLIC_KEY } from '@/lib/demo/seed';
import { PlaygroundHost } from '@/components/playground/PlaygroundHost';

export default async function PlaygroundPage() {
  const hdrs = await headers();
  const host = hdrs.get('x-forwarded-host') || hdrs.get('host');
  const proto =
    hdrs.get('x-forwarded-proto') ||
    (host?.startsWith('localhost') || host?.startsWith('127.0.0.1') ? 'http' : 'https');
  const appOrigin = host ? `${proto}://${host}` : process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  let publicKey = DEMO_PUBLIC_KEY;
  try {
    const seeded = await ensureDemoSeeded(appOrigin);
    publicKey = seeded.publicKey;
  } catch {
    // Render playground even if seed call fails transiently during static/CI inspection
  }

  return <PlaygroundHost projectKey={publicKey} />;
}
