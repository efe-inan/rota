-- Rota multi-tenant PostgreSQL schema, triggers, private helpers, and strict RLS policies

-- 1. Non-exposed private schema for SECURITY DEFINER helpers
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT USAGE ON SCHEMA private TO service_role;

-- 2. Core tables
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  avatar_url text,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$'),
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.workspace_members (
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.workspace_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin', 'member')),
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  accepted_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,48}[a-z0-9])?$'),
  public_key text NOT NULL UNIQUE,
  widget_config jsonb NOT NULL DEFAULT '{"accentColor":"#1d4ed8","position":"bottom-right","defaultLang":"auto","theme":"light"}'::jsonb,
  allowed_origins text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.feedback_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 4000),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'planned', 'in_progress', 'shipped', 'closed')),
  category text NOT NULL DEFAULT 'feature' CHECK (category IN ('feature', 'bug', 'improvement', 'integration')),
  vote_count int NOT NULL DEFAULT 0 CHECK (vote_count >= 0),
  author_user_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  author_name text NULL CHECK (author_name IS NULL OR char_length(author_name) <= 80),
  author_email text NULL CHECK (author_email IS NULL OR char_length(author_email) <= 160),
  source text NOT NULL DEFAULT 'portal' CHECK (source IN ('portal', 'widget', 'admin', 'api')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.feedback_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_id uuid NOT NULL REFERENCES public.feedback_items(id) ON DELETE CASCADE,
  user_id uuid NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  voter_hash text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT feedback_votes_single_identity CHECK ((user_id IS NOT NULL) <> (voter_hash IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS public.feedback_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feedback_id uuid NOT NULL REFERENCES public.feedback_items(id) ON DELETE CASCADE,
  author_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(trim(body)) BETWEEN 1 AND 2000),
  is_official boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.changelog_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 160),
  version text NULL CHECK (version IS NULL OR char_length(version) <= 32),
  label text NOT NULL DEFAULT 'new' CHECK (label IN ('new', 'improved', 'fixed')),
  body_md text NOT NULL DEFAULT '' CHECK (char_length(body_md) <= 20000),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz NULL,
  author_user_id uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 1 AND 80),
  key_prefix text NOT NULL,
  key_hash text NOT NULL UNIQUE,
  scopes text[] NOT NULL CHECK (cardinality(scopes) > 0),
  last_used_at timestamptz NULL,
  revoked_at timestamptz NULL,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.webhooks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.workspaces(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  url text NOT NULL CHECK (char_length(url) BETWEEN 8 AND 500),
  secret text NOT NULL,
  events text[] NOT NULL CHECK (cardinality(events) > 0),
  is_active boolean NOT NULL DEFAULT true,
  is_demo_sink boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.webhook_deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  webhook_id uuid NOT NULL REFERENCES public.webhooks(id) ON DELETE CASCADE,
  event_type text NOT NULL,
  payload jsonb NOT NULL,
  signature text NOT NULL,
  status_code int NULL,
  response_body text NULL,
  duration_ms int NULL,
  success boolean NOT NULL DEFAULT false,
  attempt int NOT NULL DEFAULT 1 CHECK (attempt >= 1),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rate_limits (
  bucket_key text PRIMARY KEY,
  count int NOT NULL,
  reset_at timestamptz NOT NULL
);

-- 3. Indexes (all foreign keys + partial uniques + hot query indexes)
CREATE UNIQUE INDEX IF NOT EXISTS feedback_votes_user_unique
  ON public.feedback_votes (feedback_id, user_id)
  WHERE user_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS feedback_votes_voter_unique
  ON public.feedback_votes (feedback_id, voter_hash)
  WHERE voter_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_workspace_members_user_id ON public.workspace_members (user_id);
CREATE INDEX IF NOT EXISTS idx_workspace_invites_workspace_id ON public.workspace_invites (workspace_id);
CREATE INDEX IF NOT EXISTS idx_workspace_invites_accepted_by ON public.workspace_invites (accepted_by);
CREATE INDEX IF NOT EXISTS idx_workspace_invites_created_by ON public.workspace_invites (created_by);
CREATE INDEX IF NOT EXISTS idx_projects_workspace_id ON public.projects (workspace_id);
CREATE INDEX IF NOT EXISTS idx_feedback_items_project_status_votes ON public.feedback_items (project_id, status, vote_count DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_items_project_created ON public.feedback_items (project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_items_author_user_id ON public.feedback_items (author_user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_votes_user_id ON public.feedback_votes (user_id);
CREATE INDEX IF NOT EXISTS idx_feedback_comments_feedback_created ON public.feedback_comments (feedback_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_feedback_comments_author_user_id ON public.feedback_comments (author_user_id);
CREATE INDEX IF NOT EXISTS idx_changelog_entries_project_status_pub ON public.changelog_entries (project_id, status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_changelog_entries_author_user_id ON public.changelog_entries (author_user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_workspace_id ON public.api_keys (workspace_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_project_id ON public.api_keys (project_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_created_by ON public.api_keys (created_by);
CREATE INDEX IF NOT EXISTS idx_webhooks_workspace_id ON public.webhooks (workspace_id);
CREATE INDEX IF NOT EXISTS idx_webhooks_project_id ON public.webhooks (project_id);
CREATE INDEX IF NOT EXISTS idx_webhook_deliveries_webhook_created ON public.webhook_deliveries (webhook_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at ON public.rate_limits (reset_at);

-- 4. Private SECURITY DEFINER helper functions
CREATE OR REPLACE FUNCTION private.workspace_role(p_workspace_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT wm.role
  FROM public.workspace_members wm
  WHERE wm.workspace_id = p_workspace_id
    AND wm.user_id = (SELECT auth.uid())
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION private.workspace_role(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.workspace_role(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION private.project_workspace_id(p_project_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.workspace_id
  FROM public.projects p
  WHERE p.id = p_project_id
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION private.project_workspace_id(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.project_workspace_id(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION private.feedback_workspace_id(p_feedback_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.workspace_id
  FROM public.feedback_items fi
  JOIN public.projects p ON p.id = fi.project_id
  WHERE fi.id = p_feedback_id
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION private.feedback_workspace_id(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.feedback_workspace_id(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION private.check_rate_limit(
  p_key text,
  p_limit int,
  p_window_seconds int
)
RETURNS TABLE (allowed boolean, remaining int, reset_at timestamptz)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_now timestamptz := clock_timestamp();
  v_window timestamptz := v_now + make_interval(secs => GREATEST(p_window_seconds, 1));
  v_count int;
  v_reset timestamptz;
BEGIN
  INSERT INTO public.rate_limits (bucket_key, count, reset_at)
  VALUES (p_key, 1, v_window)
  ON CONFLICT (bucket_key) DO UPDATE
  SET
    count = CASE
      WHEN public.rate_limits.reset_at <= v_now THEN 1
      ELSE public.rate_limits.count + 1
    END,
    reset_at = CASE
      WHEN public.rate_limits.reset_at <= v_now THEN v_window
      ELSE public.rate_limits.reset_at
    END
  RETURNING public.rate_limits.count, public.rate_limits.reset_at
  INTO v_count, v_reset;

  RETURN QUERY
  SELECT
    v_count <= p_limit,
    GREATEST(p_limit - v_count, 0),
    v_reset;
END;
$$;

REVOKE ALL ON FUNCTION private.check_rate_limit(text, int, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.check_rate_limit(text, int, int) TO service_role;

-- Thin service_role-only RPC wrapper for PostgREST
CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_key text,
  p_limit int,
  p_window_seconds int
)
RETURNS TABLE (allowed boolean, remaining int, reset_at timestamptz)
LANGUAGE sql
VOLATILE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT r.allowed, r.remaining, r.reset_at
  FROM private.check_rate_limit(p_key, p_limit, p_window_seconds) r;
$$;

REVOKE ALL ON FUNCTION public.consume_rate_limit(text, int, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(text, int, int) TO service_role;

-- 5. Triggers
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_feedback_items_updated_at ON public.feedback_items;
CREATE TRIGGER trg_feedback_items_updated_at
  BEFORE UPDATE ON public.feedback_items
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

DROP TRIGGER IF EXISTS trg_changelog_entries_updated_at ON public.changelog_entries;
CREATE TRIGGER trg_changelog_entries_updated_at
  BEFORE UPDATE ON public.changelog_entries
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), ''),
    NULLIF(trim(COALESCE(NEW.raw_user_meta_data ->> 'avatar_url', '')), '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

CREATE OR REPLACE FUNCTION private.sync_feedback_vote_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.feedback_items
    SET vote_count = vote_count + 1
    WHERE id = NEW.feedback_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.feedback_items
    SET vote_count = GREATEST(vote_count - 1, 0)
    WHERE id = OLD.feedback_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_feedback_votes_count ON public.feedback_votes;
CREATE TRIGGER trg_feedback_votes_count
  AFTER INSERT OR DELETE ON public.feedback_votes
  FOR EACH ROW EXECUTE FUNCTION private.sync_feedback_vote_count();

-- 6. Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workspace_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.feedback_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.changelog_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

-- 7. Explicit least-privilege table grants
REVOKE ALL ON public.rate_limits FROM anon, authenticated;
REVOKE ALL ON public.api_keys FROM anon;
REVOKE ALL ON public.webhooks FROM anon;
REVOKE ALL ON public.webhook_deliveries FROM anon;
REVOKE ALL ON public.workspace_invites FROM anon;
REVOKE ALL ON public.workspace_members FROM anon;
REVOKE ALL ON public.workspaces FROM anon;
REVOKE ALL ON public.feedback_votes FROM anon;

REVOKE ALL ON public.projects FROM anon;
REVOKE ALL ON public.feedback_items FROM anon;
REVOKE ALL ON public.feedback_comments FROM anon;
REVOKE ALL ON public.changelog_entries FROM anon;
REVOKE ALL ON public.profiles FROM anon;

GRANT SELECT (id, name, slug, public_key, widget_config, created_at) ON public.projects TO anon;
GRANT SELECT (id, project_id, title, description, status, category, vote_count, author_user_id, author_name, source, created_at, updated_at) ON public.feedback_items TO anon;
GRANT SELECT (id, feedback_id, author_user_id, body, is_official, created_at) ON public.feedback_comments TO anon;
GRANT SELECT (id, project_id, title, version, label, body_md, status, published_at, created_at, updated_at) ON public.changelog_entries TO anon;
GRANT SELECT (id, full_name, avatar_url) ON public.profiles TO anon;

-- 8. RLS Policies

-- profiles
CREATE POLICY "profiles_public_read" ON public.profiles
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- workspaces
CREATE POLICY "workspaces_select_member" ON public.workspaces
  FOR SELECT TO authenticated
  USING (private.workspace_role(id) IS NOT NULL);

CREATE POLICY "workspaces_update_admin" ON public.workspaces
  FOR UPDATE TO authenticated
  USING (private.workspace_role(id) IN ('owner', 'admin'))
  WITH CHECK (private.workspace_role(id) IN ('owner', 'admin'));

CREATE POLICY "workspaces_delete_owner" ON public.workspaces
  FOR DELETE TO authenticated
  USING (private.workspace_role(id) = 'owner' AND is_demo = false);

-- workspace_members
CREATE POLICY "workspace_members_select_member" ON public.workspace_members
  FOR SELECT TO authenticated
  USING (private.workspace_role(workspace_id) IS NOT NULL);

CREATE POLICY "workspace_members_update_owner" ON public.workspace_members
  FOR UPDATE TO authenticated
  USING (private.workspace_role(workspace_id) = 'owner')
  WITH CHECK (private.workspace_role(workspace_id) = 'owner');

CREATE POLICY "workspace_members_delete_owner" ON public.workspace_members
  FOR DELETE TO authenticated
  USING (private.workspace_role(workspace_id) = 'owner');

-- workspace_invites (admins and owners only)
CREATE POLICY "workspace_invites_select_admin" ON public.workspace_invites
  FOR SELECT TO authenticated
  USING (private.workspace_role(workspace_id) IN ('owner', 'admin'));

CREATE POLICY "workspace_invites_insert_admin" ON public.workspace_invites
  FOR INSERT TO authenticated
  WITH CHECK (
    private.workspace_role(workspace_id) IN ('owner', 'admin')
    AND created_by = (SELECT auth.uid())
  );

CREATE POLICY "workspace_invites_delete_admin" ON public.workspace_invites
  FOR DELETE TO authenticated
  USING (private.workspace_role(workspace_id) IN ('owner', 'admin'));

-- projects (anon reads only non-sensitive columns; authenticated members read their own workspace projects)
CREATE POLICY "projects_anon_select" ON public.projects
  FOR SELECT TO anon
  USING (true);

CREATE POLICY "projects_member_select" ON public.projects
  FOR SELECT TO authenticated
  USING (private.workspace_role(workspace_id) IS NOT NULL);

CREATE POLICY "projects_update_admin" ON public.projects
  FOR UPDATE TO authenticated
  USING (private.workspace_role(workspace_id) IN ('owner', 'admin'))
  WITH CHECK (private.workspace_role(workspace_id) IN ('owner', 'admin'));

-- feedback_items
CREATE POLICY "feedback_items_public_select" ON public.feedback_items
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "feedback_items_insert_member" ON public.feedback_items
  FOR INSERT TO authenticated
  WITH CHECK (
    private.workspace_role(private.project_workspace_id(project_id)) IS NOT NULL
  );

CREATE POLICY "feedback_items_update_member" ON public.feedback_items
  FOR UPDATE TO authenticated
  USING (private.workspace_role(private.project_workspace_id(project_id)) IS NOT NULL)
  WITH CHECK (private.workspace_role(private.project_workspace_id(project_id)) IS NOT NULL);

CREATE POLICY "feedback_items_delete_admin" ON public.feedback_items
  FOR DELETE TO authenticated
  USING (private.workspace_role(private.project_workspace_id(project_id)) IN ('owner', 'admin'));

-- feedback_votes (authenticated users manage only their own votes)
CREATE POLICY "feedback_votes_select_own" ON public.feedback_votes
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE POLICY "feedback_votes_insert_own" ON public.feedback_votes
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid()) AND voter_hash IS NULL);

CREATE POLICY "feedback_votes_delete_own" ON public.feedback_votes
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- feedback_comments
CREATE POLICY "feedback_comments_public_select" ON public.feedback_comments
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "feedback_comments_insert_auth" ON public.feedback_comments
  FOR INSERT TO authenticated
  WITH CHECK (
    author_user_id = (SELECT auth.uid())
    AND (
      is_official = false
      OR private.workspace_role(private.feedback_workspace_id(feedback_id)) IS NOT NULL
    )
  );

CREATE POLICY "feedback_comments_delete_own_or_admin" ON public.feedback_comments
  FOR DELETE TO authenticated
  USING (
    author_user_id = (SELECT auth.uid())
    OR private.workspace_role(private.feedback_workspace_id(feedback_id)) IN ('owner', 'admin')
  );

-- changelog_entries
CREATE POLICY "changelog_entries_select_published_anon" ON public.changelog_entries
  FOR SELECT TO anon
  USING (status = 'published');

CREATE POLICY "changelog_entries_select_auth" ON public.changelog_entries
  FOR SELECT TO authenticated
  USING (
    status = 'published'
    OR private.workspace_role(private.project_workspace_id(project_id)) IS NOT NULL
  );

CREATE POLICY "changelog_entries_insert_member" ON public.changelog_entries
  FOR INSERT TO authenticated
  WITH CHECK (
    private.workspace_role(private.project_workspace_id(project_id)) IS NOT NULL
  );

CREATE POLICY "changelog_entries_update_member" ON public.changelog_entries
  FOR UPDATE TO authenticated
  USING (private.workspace_role(private.project_workspace_id(project_id)) IS NOT NULL)
  WITH CHECK (private.workspace_role(private.project_workspace_id(project_id)) IS NOT NULL);

CREATE POLICY "changelog_entries_delete_member" ON public.changelog_entries
  FOR DELETE TO authenticated
  USING (private.workspace_role(private.project_workspace_id(project_id)) IS NOT NULL);

-- api_keys (admin / owner only)
CREATE POLICY "api_keys_select_admin" ON public.api_keys
  FOR SELECT TO authenticated
  USING (private.workspace_role(workspace_id) IN ('owner', 'admin'));

CREATE POLICY "api_keys_insert_admin" ON public.api_keys
  FOR INSERT TO authenticated
  WITH CHECK (
    private.workspace_role(workspace_id) IN ('owner', 'admin')
    AND created_by = (SELECT auth.uid())
  );

CREATE POLICY "api_keys_update_admin" ON public.api_keys
  FOR UPDATE TO authenticated
  USING (private.workspace_role(workspace_id) IN ('owner', 'admin'))
  WITH CHECK (private.workspace_role(workspace_id) IN ('owner', 'admin'));

CREATE POLICY "api_keys_delete_admin" ON public.api_keys
  FOR DELETE TO authenticated
  USING (private.workspace_role(workspace_id) IN ('owner', 'admin'));

-- webhooks (admin / owner only)
CREATE POLICY "webhooks_select_admin" ON public.webhooks
  FOR SELECT TO authenticated
  USING (private.workspace_role(workspace_id) IN ('owner', 'admin'));

CREATE POLICY "webhooks_insert_admin" ON public.webhooks
  FOR INSERT TO authenticated
  WITH CHECK (private.workspace_role(workspace_id) IN ('owner', 'admin'));

CREATE POLICY "webhooks_update_admin" ON public.webhooks
  FOR UPDATE TO authenticated
  USING (private.workspace_role(workspace_id) IN ('owner', 'admin'))
  WITH CHECK (private.workspace_role(workspace_id) IN ('owner', 'admin'));

CREATE POLICY "webhooks_delete_admin" ON public.webhooks
  FOR DELETE TO authenticated
  USING (private.workspace_role(workspace_id) IN ('owner', 'admin'));

-- webhook_deliveries (admin / owner only via parent webhook)
CREATE POLICY "webhook_deliveries_select_admin" ON public.webhook_deliveries
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.webhooks w
      WHERE w.id = webhook_deliveries.webhook_id
        AND private.workspace_role(w.workspace_id) IN ('owner', 'admin')
    )
  );
