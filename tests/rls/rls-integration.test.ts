import 'dotenv/config';
import { config as loadEnv } from 'dotenv';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Database } from '@/types/database';

loadEnv({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const hasRealServiceKey =
  Boolean(supabaseUrl && anonKey && serviceKey) &&
  !serviceKey!.startsWith('PASTE_');

describe.skipIf(!hasRealServiceKey)('PostgreSQL RLS & trigger integration', () => {
  let admin: SupabaseClient<Database>;
  let anon: SupabaseClient<Database>;
  let ownerAClient: SupabaseClient<Database>;
  let memberAClient: SupabaseClient<Database>;
  let ownerBClient: SupabaseClient<Database>;

  const suffix = randomUUID().slice(0, 8);
  const password = `RlsTest!${suffix}99`;
  const userIds: string[] = [];
  let wsAId = '';
  let wsBId = '';
  let projAId = '';
  let feedbackAId = '';
  let draftChangelogAId = '';
  let pubChangelogAId = '';
  let apiKeyAId = '';
  let webhookAId = '';

  async function createSignedInClient(email: string): Promise<{
    userId: string;
    client: SupabaseClient<Database>;
  }> {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error || !data.user) throw new Error(`createUser failed: ${error?.message}`);
    userIds.push(data.user.id);

    const client = createClient<Database>(supabaseUrl!, anonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const signIn = await client.auth.signInWithPassword({ email, password });
    if (signIn.error) throw new Error(`signIn failed: ${signIn.error.message}`);
    return { userId: data.user.id, client };
  }

  beforeAll(async () => {
    admin = createClient<Database>(supabaseUrl!, serviceKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    anon = createClient<Database>(supabaseUrl!, anonKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const ownerA = await createSignedInClient(`owner-a-${suffix}@rota-test.local`);
    const memberA = await createSignedInClient(`member-a-${suffix}@rota-test.local`);
    const ownerB = await createSignedInClient(`owner-b-${suffix}@rota-test.local`);
    ownerAClient = ownerA.client;
    memberAClient = memberA.client;
    ownerBClient = ownerB.client;

    const { data: wsA } = await admin
      .from('workspaces')
      .insert({ name: `WS A ${suffix}`, slug: `ws-a-${suffix}` })
      .select()
      .single();
    wsAId = wsA!.id;

    const { data: wsB } = await admin
      .from('workspaces')
      .insert({ name: `WS B ${suffix}`, slug: `ws-b-${suffix}` })
      .select()
      .single();
    wsBId = wsB!.id;

    await admin.from('workspace_members').insert([
      { workspace_id: wsAId, user_id: ownerA.userId, role: 'owner' },
      { workspace_id: wsAId, user_id: memberA.userId, role: 'member' },
      { workspace_id: wsBId, user_id: ownerB.userId, role: 'owner' },
    ]);

    const { data: projA } = await admin
      .from('projects')
      .insert({
        workspace_id: wsAId,
        name: `Proj A ${suffix}`,
        slug: `proj-a-${suffix}`,
        public_key: `proj_pub_test_${suffix}`,
      })
      .select()
      .single();
    projAId = projA!.id;

    const { data: fbA } = await admin
      .from('feedback_items')
      .insert({
        project_id: projAId,
        title: `RLS Feedback ${suffix}`,
        description: 'Testing tenant boundaries',
        status: 'open',
        category: 'feature',
        source: 'portal',
      })
      .select()
      .single();
    feedbackAId = fbA!.id;

    const { data: clRows } = await admin
      .from('changelog_entries')
      .insert([
        {
          project_id: projAId,
          title: `Published ${suffix}`,
          status: 'published',
          published_at: new Date().toISOString(),
          label: 'new',
          body_md: 'Public release',
        },
        {
          project_id: projAId,
          title: `Draft ${suffix}`,
          status: 'draft',
          label: 'improved',
          body_md: 'Internal draft',
        },
      ])
      .select();
    pubChangelogAId = clRows!.find((r) => r.status === 'published')!.id;
    draftChangelogAId = clRows!.find((r) => r.status === 'draft')!.id;

    const { data: keyA } = await admin
      .from('api_keys')
      .insert({
        workspace_id: wsAId,
        project_id: projAId,
        name: 'Test Key',
        key_prefix: 'rota_live_test00',
        key_hash: `hash_${suffix}_${randomUUID()}`,
        scopes: ['feedback:read'],
        created_by: ownerA.userId,
      })
      .select()
      .single();
    apiKeyAId = keyA!.id;

    const { data: hookA } = await admin
      .from('webhooks')
      .insert({
        workspace_id: wsAId,
        project_id: projAId,
        url: 'https://hooks.example.com/rota',
        secret: `whsec_${suffix}`,
        events: ['feedback.created'],
      })
      .select()
      .single();
    webhookAId = hookA!.id;
  });

  afterAll(async () => {
    if (!admin) return;
    if (wsAId) await admin.from('workspaces').delete().eq('id', wsAId);
    if (wsBId) await admin.from('workspaces').delete().eq('id', wsBId);
    await admin.from('rate_limits').delete().like('bucket_key', `rls-test-${suffix}%`);
    for (const uid of userIds) {
      await admin.auth.admin.deleteUser(uid);
    }
  });

  it('allows anon to read published changelog and safe feedback columns, but blocks drafts and private tables', async () => {
    const pubCl = await anon
      .from('changelog_entries')
      .select('id, title, status')
      .eq('id', pubChangelogAId);
    expect(pubCl.error).toBeNull();
    expect(pubCl.data?.length).toBe(1);

    const draftCl = await anon
      .from('changelog_entries')
      .select('id, title, status')
      .eq('id', draftChangelogAId);
    expect(draftCl.data ?? []).toHaveLength(0);

    const fb = await anon
      .from('feedback_items')
      .select('id, title, status, vote_count')
      .eq('id', feedbackAId);
    expect(fb.error).toBeNull();
    expect(fb.data?.length).toBe(1);

    const keys = await anon.from('api_keys').select('id');
    expect(keys.error).not.toBeNull();

    const hooks = await anon.from('webhooks').select('id');
    expect(hooks.error).not.toBeNull();

    const deliveries = await anon.from('webhook_deliveries').select('id');
    expect(deliveries.error).not.toBeNull();
  });

  it('lets member triage feedback in their workspace but blocks api_keys and webhooks', async () => {
    const updateRes = await memberAClient
      .from('feedback_items')
      .update({ status: 'planned' })
      .eq('id', feedbackAId)
      .select('status')
      .single();
    expect(updateRes.error).toBeNull();
    expect(updateRes.data?.status).toBe('planned');

    const readKeys = await memberAClient.from('api_keys').select('id').eq('id', apiKeyAId);
    expect(readKeys.data ?? []).toHaveLength(0);

    const readHooks = await memberAClient.from('webhooks').select('id').eq('id', webhookAId);
    expect(readHooks.data ?? []).toHaveLength(0);
  });

  it('isolates Workspace B owner from Workspace A data and blocks cross-tenant updates', async () => {
    const draftRes = await ownerBClient
      .from('changelog_entries')
      .select('id')
      .eq('id', draftChangelogAId);
    expect(draftRes.data ?? []).toHaveLength(0);

    const keysRes = await ownerBClient.from('api_keys').select('id').eq('id', apiKeyAId);
    expect(keysRes.data ?? []).toHaveLength(0);

    const hooksRes = await ownerBClient.from('webhooks').select('id').eq('id', webhookAId);
    expect(hooksRes.data ?? []).toHaveLength(0);

    const membersRes = await ownerBClient
      .from('workspace_members')
      .select('user_id')
      .eq('workspace_id', wsAId);
    expect(membersRes.data ?? []).toHaveLength(0);

    const updateRes = await ownerBClient
      .from('feedback_items')
      .update({ status: 'closed' })
      .eq('id', feedbackAId)
      .select('id');
    expect(updateRes.data ?? []).toHaveLength(0);

    const ownerKeyCheck = await ownerAClient.from('api_keys').select('id').eq('id', apiKeyAId);
    expect(ownerKeyCheck.data).toHaveLength(1);
  });

  it('updates vote_count atomically via trigger and rejects duplicate voter_hash', async () => {
    const voterHash = `vh_${suffix}`;
    const first = await admin
      .from('feedback_votes')
      .insert({ feedback_id: feedbackAId, voter_hash: voterHash })
      .select('id')
      .single();
    expect(first.error).toBeNull();

    const dup = await admin
      .from('feedback_votes')
      .insert({ feedback_id: feedbackAId, voter_hash: voterHash });
    expect(dup.error?.code).toBe('23505');

    const afterInsert = await admin
      .from('feedback_items')
      .select('vote_count')
      .eq('id', feedbackAId)
      .single();
    expect(afterInsert.data?.vote_count).toBe(1);

    await admin.from('feedback_votes').delete().eq('id', first.data!.id);
    const afterDelete = await admin
      .from('feedback_items')
      .select('vote_count')
      .eq('id', feedbackAId)
      .single();
    expect(afterDelete.data?.vote_count).toBe(0);
  });

  it('enforces consume_rate_limit strictly for service_role only', async () => {
    const bucket = `rls-test-${suffix}-rl`;
    const r1 = await admin.rpc('consume_rate_limit', {
      p_key: bucket,
      p_limit: 2,
      p_window_seconds: 60,
    });
    const r2 = await admin.rpc('consume_rate_limit', {
      p_key: bucket,
      p_limit: 2,
      p_window_seconds: 60,
    });
    const r3 = await admin.rpc('consume_rate_limit', {
      p_key: bucket,
      p_limit: 2,
      p_window_seconds: 60,
    });

    expect(r1.data?.[0]?.allowed).toBe(true);
    expect(r2.data?.[0]?.allowed).toBe(true);
    expect(r3.data?.[0]?.allowed).toBe(false);

    const anonRpc = await anon.rpc('consume_rate_limit', {
      p_key: bucket,
      p_limit: 100,
      p_window_seconds: 60,
    });
    expect(anonRpc.error).not.toBeNull();

    const authRpc = await ownerAClient.rpc('consume_rate_limit', {
      p_key: bucket,
      p_limit: 100,
      p_window_seconds: 60,
    });
    expect(authRpc.error).not.toBeNull();
  });

  it('hides feedback_items.author_email from authenticated users and blocks direct vote_count writes', async () => {
    const emailLeak = await ownerBClient
      .from('feedback_items')
      .select('author_email')
      .eq('id', feedbackAId);
    expect(emailLeak.error).not.toBeNull();

    const voteTamper = await memberAClient
      .from('feedback_items')
      .update({ vote_count: 9999 })
      .eq('id', feedbackAId);
    expect(voteTamper.error).not.toBeNull();
  });

  it('blocks authenticated users from flipping workspaces.is_demo or deleting/mutating demo flags', async () => {
    const flipRes = await ownerAClient
      .from('workspaces')
      .update({ is_demo: true })
      .eq('id', wsAId);
    expect(flipRes.error).not.toBeNull();

    const badWebhook = await ownerAClient
      .from('webhooks')
      .insert({
        workspace_id: wsAId,
        project_id: projAId,
        url: 'https://hooks.example.com/spoof-sink',
        secret: `whsec_spoof_${suffix}`,
        events: ['webhook.test'],
        is_demo_sink: true,
      });
    expect(badWebhook.error).not.toBeNull();
  });

  it('prevents cross-tenant project_id mismatch, forged vote_count inserts, profile.is_demo updates, and webhooks.secret reads', async () => {
    const crossKey = await ownerBClient.from('api_keys').insert({
      workspace_id: wsBId,
      project_id: projAId,
      name: 'Cross-Tenant Attack Key',
      key_prefix: 'rota_live_evil00',
      key_hash: `evil_hash_${suffix}_${randomUUID()}`,
      scopes: ['feedback:read'],
      created_by: (await ownerBClient.auth.getUser()).data.user!.id,
    });
    expect(crossKey.error).not.toBeNull();

    const crossHook = await ownerBClient.from('webhooks').insert({
      workspace_id: wsBId,
      project_id: projAId,
      url: 'https://hooks.example.com/evil',
      secret: `whsec_evil_${suffix}`,
      events: ['feedback.created'],
    });
    expect(crossHook.error).not.toBeNull();

    const forgedInsert = await memberAClient.from('feedback_items').insert({
      project_id: projAId,
      title: 'Forged vote count',
      vote_count: 5000,
    });
    expect(forgedInsert.error).not.toBeNull();

    const uid = (await memberAClient.auth.getUser()).data.user!.id;
    const demoFlag = await memberAClient
      .from('profiles')
      .update({ is_demo: true })
      .eq('id', uid);
    expect(demoFlag.error).not.toBeNull();

    const secretRead = await ownerAClient
      .from('webhooks')
      .select('secret')
      .eq('id', webhookAId);
    expect(secretRead.error).not.toBeNull();

    const anonProjects = await anon.from('projects').select('id');
    expect(anonProjects.error).not.toBeNull();
  });
});
