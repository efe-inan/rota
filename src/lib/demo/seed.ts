import { createAdminClient } from '@/lib/supabase/server';
import { generateApiKey } from '@/lib/security/api-keys';
import {
  DEMO_WEBHOOK_SINK_PATH,
  generateWebhookSecret,
  signWebhookPayload,
} from '@/lib/security/webhooks';

export const DEMO_USER_EMAIL = 'demo@rota.app';
export const DEMO_WORKSPACE_SLUG = 'acme-cloud';
export const DEMO_PROJECT_SLUG = 'acme-cloud';
export const DEMO_PUBLIC_KEY = 'proj_pub_acme_demo';

function getDemoPassword(): string {
  const pw = process.env.DEMO_USER_PASSWORD;
  if (!pw) {
    throw new Error('Missing DEMO_USER_PASSWORD environment variable');
  }
  return pw;
}

async function ensureDemoUser(): Promise<string> {
  const admin = createAdminClient();

  // Look up existing demo user via workspace/profile first (avoids listUsers page limits)
  const { data: demoProfile } = await admin
    .from('profiles')
    .select('id')
    .eq('is_demo', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (demoProfile?.id) {
    return demoProfile.id;
  }

  const { data: created, error } = await admin.auth.admin.createUser({
    email: DEMO_USER_EMAIL,
    password: getDemoPassword(),
    email_confirm: true,
    user_metadata: { full_name: 'Deniz Kaya (Demo)' },
  });

  if (error || !created.user) {
    // Handle pre-existing auth user not yet flagged is_demo=true
    const { data: listed } = await admin.auth.admin.listUsers({ perPage: 1000 });
    const existing = listed?.users.find((u) => u.email?.toLowerCase() === DEMO_USER_EMAIL);
    if (!existing) {
      throw new Error(`Could not create demo user: ${error?.message}`);
    }
    await admin.from('profiles').upsert(
      {
        id: existing.id,
        full_name: 'Deniz Kaya (Demo)',
        is_demo: true,
      },
      { onConflict: 'id' },
    );
    return existing.id;
  }

  await admin.from('profiles').upsert(
    {
      id: created.user.id,
      full_name: 'Deniz Kaya (Demo)',
      is_demo: true,
    },
    { onConflict: 'id' },
  );

  return created.user.id;
}

export async function resyncDemoUserPassword(): Promise<void> {
  const admin = createAdminClient();
  const userId = await ensureDemoUser();
  await admin.auth.admin.updateUserById(userId, {
    password: getDemoPassword(),
    email_confirm: true,
  });
}

async function seedProjectContents(
  workspaceId: string,
  projectId: string,
  ownerUserId: string,
  appOrigin: string,
): Promise<void> {
  const admin = createAdminClient();
  const now = Date.now();
  const daysAgo = (d: number) => new Date(now - d * 86_400_000).toISOString();

  const feedbackSeed = [
    {
      title: 'Role-scoped webhook signing secrets rotation',
      description:
        'Allow rotating HMAC signing secrets with a 24-hour dual-signature grace window so enterprise consumers can roll keys with zero downtime.',
      status: 'planned',
      category: 'feature',
      vote_count: 42,
      author_name: 'Hannah Lind',
      source: 'portal',
      created_at: daysAgo(18),
    },
    {
      title: 'Linear & Jira two-way status sync',
      description:
        'Link feedback items directly to engineering issues and automatically transition roadmap status when an issue ships.',
      status: 'in_progress',
      category: 'integration',
      vote_count: 68,
      author_name: 'Mert Arslan',
      source: 'portal',
      created_at: daysAgo(24),
    },
    {
      title: 'Dark mode surface option for Shadow DOM widget',
      description:
        'Add automatic prefers-color-scheme matching plus explicit light/dark attribute support on the embedded launcher and popover.',
      status: 'shipped',
      category: 'improvement',
      vote_count: 54,
      author_name: 'Priya Patel',
      source: 'widget',
      created_at: daysAgo(30),
    },
    {
      title: 'CSV & JSON export for quarterly feedback reviews',
      description:
        'Export filtered feedback items including vote counts, categories, sources, and timestamps for stakeholder reporting.',
      status: 'open',
      category: 'feature',
      vote_count: 29,
      author_name: 'Lucas Meyer',
      source: 'portal',
      created_at: daysAgo(9),
    },
    {
      title: 'Keyboard shortcut to open widget popover',
      description:
        'Expose an optional host-side hotkey like Shift+? to launch the embedded widget for power users.',
      status: 'open',
      category: 'improvement',
      vote_count: 17,
      author_name: 'Selin Demir',
      source: 'widget',
      created_at: daysAgo(5),
    },
    {
      title: 'Webhook retry payload truncates non-ASCII characters',
      description:
        'When a feedback title contains Turkish diacritics (ğ, ş, ı), the logged response preview cuts mid-byte in rare cases.',
      status: 'in_progress',
      category: 'bug',
      vote_count: 23,
      author_name: 'Emre Yılmaz',
      source: 'api',
      created_at: daysAgo(7),
    },
    {
      title: 'Slack channel digest for top weekly votes',
      description:
        'Post a compact Monday morning summary of the top 5 newly upvoted requests to a chosen Slack channel.',
      status: 'planned',
      category: 'integration',
      vote_count: 38,
      author_name: 'Clara Rossi',
      source: 'portal',
      created_at: daysAgo(14),
    },
    {
      title: 'Custom status labels per project',
      description:
        'Let teams map canonical roadmap stages to custom display labels such as Exploring, Queued, or Beta.',
      status: 'open',
      category: 'feature',
      vote_count: 14,
      author_name: 'Owen Brooks',
      source: 'admin',
      created_at: daysAgo(3),
    },
    {
      title: 'Zero-network client-side Markdown sanitizer',
      description:
        'Strip inline event handlers and unsafe protocols before rendering changelog entries in both admin preview and public portal.',
      status: 'shipped',
      category: 'improvement',
      vote_count: 46,
      author_name: 'Deniz Kaya',
      source: 'admin',
      created_at: daysAgo(35),
    },
  ];

  const { data: insertedFeedback, error: fbErr } = await admin
    .from('feedback_items')
    .insert(feedbackSeed.map((item) => ({ ...item, project_id: projectId })))
    .select('id, title');
  if (fbErr || !insertedFeedback) {
    throw new Error(`Seed feedback failed: ${fbErr?.message}`);
  }

  const byTitle = (t: string) => insertedFeedback.find((f) => f.title === t)?.id;
  const linearId = byTitle('Linear & Jira two-way status sync');
  const rotationId = byTitle('Role-scoped webhook signing secrets rotation');
  const darkId = byTitle('Dark mode surface option for Shadow DOM widget');
  const bugId = byTitle('Webhook retry payload truncates non-ASCII characters');

  const comments = [
    linearId && {
      feedback_id: linearId,
      author_user_id: ownerUserId,
      body: 'Linear OAuth sync is in internal testing this sprint. Jira Cloud webhook mapping follows right after.',
      is_official: true,
      created_at: daysAgo(10),
    },
    rotationId && {
      feedback_id: rotationId,
      author_user_id: ownerUserId,
      body: 'Great ask — we plan to support secondary active signing secrets with an explicit expiration timestamp.',
      is_official: true,
      created_at: daysAgo(8),
    },
    darkId && {
      feedback_id: darkId,
      author_user_id: ownerUserId,
      body: 'Shipped in Widget v1.2! Toggle theme mode directly in Widget Studio.',
      is_official: true,
      created_at: daysAgo(12),
    },
    bugId && {
      feedback_id: bugId,
      author_user_id: ownerUserId,
      body: 'Reproduced with UTF-8 multi-byte slices — switching preview capping to string code-unit safe slicing.',
      is_official: true,
      created_at: daysAgo(4),
    },
  ].filter(Boolean) as {
    feedback_id: string;
    author_user_id: string;
    body: string;
    is_official: boolean;
    created_at: string;
  }[];

  if (comments.length > 0) {
    const { error: commentErr } = await admin.from('feedback_comments').insert(comments);
    if (commentErr) {
      throw new Error(`Seed comments failed: ${commentErr.message}`);
    }
  }

  const { error: clErr } = await admin.from('changelog_entries').insert([
    {
      project_id: projectId,
      title: 'Shadow DOM Widget v1.2 with Bilingual Support',
      version: 'v1.2.0',
      label: 'new',
      status: 'published',
      published_at: daysAgo(4),
      author_user_id: ownerUserId,
      body_md:
        '## Highlights\n- Added inline `en` and `tr` micro-dictionaries with `data-lang="auto"` browser detection.\n- Tightened `:host { all: initial; }` reset so host stylesheets cannot override typography or radii.\n- Total compressed bundle stays **well under 15KB gzipped**.',
    },
    {
      project_id: projectId,
      title: 'HMAC-SHA256 Outgoing Webhooks & SSRF Protection',
      version: 'v1.1.0',
      label: 'improved',
      status: 'published',
      published_at: daysAgo(14),
      author_user_id: ownerUserId,
      body_md:
        '## Security improvements\n- Every outbound webhook now includes `X-Rota-Signature: t=...,v1=...` computed over the raw JSON body.\n- Outbound resolver blocks private IPv4, link-local metadata (`169.254.169.254`), and IPv4-mapped IPv6 targets.\n- Added manual **Retry** directly from Delivery Logs.',
    },
    {
      project_id: projectId,
      title: 'Sanitized Markdown Rendering & Vote Integrity',
      version: 'v1.0.2',
      label: 'fixed',
      status: 'published',
      published_at: daysAgo(26),
      author_user_id: ownerUserId,
      body_md:
        '## Fixes\n- Hardened changelog HTML sanitization to strip inline handlers and `javascript:` links.\n- Moved public vote counting to an atomic PostgreSQL trigger backed by partial unique indexes.',
    },
    {
      project_id: projectId,
      title: 'Linear Two-Way Issue Sync (Draft)',
      version: 'v1.3.0',
      label: 'new',
      status: 'draft',
      published_at: null,
      author_user_id: ownerUserId,
      body_md:
        '## Coming soon\n- Connect Linear teams per workspace.\n- Auto-update public roadmap columns when linked issues move to Done.',
    },
  ]);
  if (clErr) {
    throw new Error(`Seed changelog failed: ${clErr.message}`);
  }

  const sampleKey = generateApiKey();
  const { error: keyErr } = await admin.from('api_keys').insert({
    workspace_id: workspaceId,
    project_id: projectId,
    name: 'Acme Cloud CI Bot (Sample)',
    key_prefix: sampleKey.prefix,
    key_hash: sampleKey.hash,
    scopes: ['feedback:read', 'changelog:read'],
    last_used_at: daysAgo(1),
    created_by: ownerUserId,
  });
  if (keyErr) {
    throw new Error(`Seed API key failed: ${keyErr.message}`);
  }

  const sinkUrl = `${appOrigin}${DEMO_WEBHOOK_SINK_PATH}`;
  const secret = generateWebhookSecret();
  const { data: hook, error: hookErr } = await admin
    .from('webhooks')
    .insert({
      workspace_id: workspaceId,
      project_id: projectId,
      url: sinkUrl,
      secret,
      events: ['feedback.created', 'feedback.status_changed', 'changelog.published', 'webhook.test'],
      is_active: true,
      is_demo_sink: true,
    })
    .select('id')
    .single();

  if (hookErr || !hook) {
    throw new Error(`Seed webhook failed: ${hookErr?.message}`);
  }

  const p1 = {
    event: 'changelog.published',
    project: DEMO_PROJECT_SLUG,
    data: { version: 'v1.2.0', title: 'Shadow DOM Widget v1.2 with Bilingual Support' },
  };
  const s1 = signWebhookPayload(secret, JSON.stringify(p1));
  const p2 = {
    event: 'feedback.created',
    project: DEMO_PROJECT_SLUG,
    data: { title: 'Keyboard shortcut to open widget popover', source: 'widget' },
  };
  const s2 = signWebhookPayload(secret, JSON.stringify(p2));

  const { error: deliveryErr } = await admin.from('webhook_deliveries').insert([
    {
      webhook_id: hook.id,
      event_type: 'changelog.published',
      payload: p1,
      signature: s1.header,
      status_code: 200,
      response_body: JSON.stringify({ verified: true, event: 'changelog.published' }),
      duration_ms: 42,
      success: true,
      attempt: 1,
      created_at: daysAgo(4),
    },
    {
      webhook_id: hook.id,
      event_type: 'feedback.created',
      payload: p2,
      signature: s2.header,
      status_code: 200,
      response_body: JSON.stringify({ verified: true, event: 'feedback.created' }),
      duration_ms: 31,
      success: true,
      attempt: 1,
      created_at: daysAgo(1),
    },
  ]);
  if (deliveryErr) {
    throw new Error(`Seed webhook deliveries failed: ${deliveryErr.message}`);
  }
}

export async function ensureDemoSeeded(appOrigin: string): Promise<{
  userId: string;
  workspaceId: string;
  projectId: string;
  publicKey: string;
}> {
  const admin = createAdminClient();
  const userId = await ensureDemoUser();

  let { data: ws } = await admin
    .from('workspaces')
    .select('id')
    .eq('slug', DEMO_WORKSPACE_SLUG)
    .maybeSingle();

  if (!ws) {
    const { data: createdWs, error } = await admin
      .from('workspaces')
      .insert({
        name: 'Acme Cloud',
        slug: DEMO_WORKSPACE_SLUG,
        is_demo: true,
      })
      .select('id')
      .single();
    if (error || !createdWs) {
      throw new Error(`Could not create demo workspace: ${error?.message}`);
    }
    ws = createdWs;
  }

  await admin.from('workspace_members').upsert(
    {
      workspace_id: ws.id,
      user_id: userId,
      role: 'owner',
    },
    { onConflict: 'workspace_id,user_id' },
  );

  let { data: project } = await admin
    .from('projects')
    .select('id, public_key, allowed_origins')
    .eq('slug', DEMO_PROJECT_SLUG)
    .maybeSingle();

  const desiredOrigins = Array.from(
    new Set(
      process.env.NODE_ENV === 'production'
        ? [appOrigin]
        : [appOrigin, 'http://localhost:3000'],
    ),
  );

  if (!project) {
    const { data: createdProj, error } = await admin
      .from('projects')
      .insert({
        workspace_id: ws.id,
        name: 'Acme Cloud',
        slug: DEMO_PROJECT_SLUG,
        public_key: DEMO_PUBLIC_KEY,
        allowed_origins: desiredOrigins,
        widget_config: {
          accentColor: '#1d4ed8',
          position: 'bottom-right',
          defaultLang: 'auto',
          theme: 'light',
        },
      })
      .select('id, public_key, allowed_origins')
      .single();
    if (error || !createdProj) {
      throw new Error(`Could not create demo project: ${error?.message}`);
    }
    project = createdProj;
    await seedProjectContents(ws.id, project.id, userId, appOrigin);
  } else {
    const merged = Array.from(new Set([...(project.allowed_origins ?? []), ...desiredOrigins]));
    if (merged.length !== (project.allowed_origins ?? []).length) {
      await admin
        .from('projects')
        .update({ allowed_origins: merged })
        .eq('id', project.id);
    }

    const { count } = await admin
      .from('feedback_items')
      .select('id', { count: 'exact', head: true })
      .eq('project_id', project.id);

    if (!count || count === 0) {
      await seedProjectContents(ws.id, project.id, userId, appOrigin);
    } else {
      // Only update demo webhook URL when it actually differs from current origin
      const sinkUrl = `${appOrigin}${DEMO_WEBHOOK_SINK_PATH}`;
      await admin
        .from('webhooks')
        .update({ url: sinkUrl })
        .eq('project_id', project.id)
        .eq('is_demo_sink', true)
        .neq('url', sinkUrl);
    }
  }

  return {
    userId,
    workspaceId: ws.id,
    projectId: project.id,
    publicKey: project.public_key,
  };
}

let resetInFlight: Promise<void> | null = null;

export async function resetDemoWorkspace(appOrigin: string): Promise<void> {
  if (resetInFlight) {
    return resetInFlight;
  }

  resetInFlight = (async () => {
    const admin = createAdminClient();
    const { userId, workspaceId, projectId } = await ensureDemoSeeded(appOrigin);

    const desiredOrigins = Array.from(
      new Set(
        process.env.NODE_ENV === 'production'
          ? [appOrigin]
          : [appOrigin, 'http://localhost:3000'],
      ),
    );

    const { error: wsResetErr } = await admin
      .from('workspaces')
      .update({ name: 'Acme Cloud' })
      .eq('id', workspaceId);
    if (wsResetErr) {
      throw new Error(`Reset demo failed while restoring workspace: ${wsResetErr.message}`);
    }

    const { error: projResetErr } = await admin
      .from('projects')
      .update({
        name: 'Acme Cloud',
        slug: DEMO_PROJECT_SLUG,
        allowed_origins: desiredOrigins,
        widget_config: {
          accentColor: '#1d4ed8',
          position: 'bottom-right',
          defaultLang: 'auto',
          theme: 'light',
        },
      })
      .eq('id', projectId);
    if (projResetErr) {
      throw new Error(`Reset demo failed while restoring project: ${projResetErr.message}`);
    }

    const deleteSteps = [
      ['feedback_items', await admin.from('feedback_items').delete().eq('project_id', projectId)],
      ['changelog_entries', await admin.from('changelog_entries').delete().eq('project_id', projectId)],
      ['api_keys', await admin.from('api_keys').delete().eq('project_id', projectId)],
      ['webhooks', await admin.from('webhooks').delete().eq('project_id', projectId)],
      ['workspace_invites', await admin.from('workspace_invites').delete().eq('workspace_id', workspaceId)],
      // Remove any non-demo members that may have joined prior to hardening
      [
        'workspace_members',
        await admin
          .from('workspace_members')
          .delete()
          .eq('workspace_id', workspaceId)
          .neq('user_id', userId),
      ],
    ] as const;

    for (const [table, result] of deleteSteps) {
      if (result.error) {
        throw new Error(`Reset demo failed while clearing ${table}: ${result.error.message}`);
      }
    }

    await seedProjectContents(workspaceId, projectId, userId, appOrigin);
  })();

  try {
    await resetInFlight;
  } finally {
    resetInFlight = null;
  }
}
