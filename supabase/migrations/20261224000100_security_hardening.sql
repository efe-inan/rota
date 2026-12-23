-- Pre-deploy security hardening:
-- 1. Hide feedback_items.author_email from authenticated users & lock vote_count to triggers only
-- 2. Enforce immutability of demo workspace/project flags, slugs, members, and invites at DB level
-- 3. Restrict webhooks.is_demo_sink strictly to demo workspaces
-- 4. Opportunistic cleanup of expired rows in rate_limits

-- 1. Column-level least-privilege grants on public.feedback_items for authenticated
REVOKE SELECT, UPDATE ON public.feedback_items FROM authenticated;
GRANT SELECT (
  id, project_id, title, description, status, category, vote_count,
  author_user_id, author_name, source, created_at, updated_at
) ON public.feedback_items TO authenticated;
GRANT UPDATE (title, description, status, category) ON public.feedback_items TO authenticated;

-- 2. Protect demo workspace/project invariants via triggers
CREATE OR REPLACE FUNCTION private.guard_demo_workspace()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF COALESCE(current_setting('role', true), '') <> 'service_role'
     AND current_user NOT IN ('postgres', 'supabase_admin', 'service_role') THEN
    IF NEW.is_demo IS DISTINCT FROM OLD.is_demo THEN
      RAISE EXCEPTION 'Cannot modify workspaces.is_demo';
    END IF;
    IF OLD.is_demo = true AND NEW.slug IS DISTINCT FROM OLD.slug THEN
      RAISE EXCEPTION 'Cannot modify demo workspace slug';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_demo_workspace ON public.workspaces;
CREATE TRIGGER trg_guard_demo_workspace
  BEFORE UPDATE ON public.workspaces
  FOR EACH ROW EXECUTE FUNCTION private.guard_demo_workspace();

CREATE OR REPLACE FUNCTION private.guard_demo_project()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_is_demo boolean;
BEGIN
  IF COALESCE(current_setting('role', true), '') <> 'service_role'
     AND current_user NOT IN ('postgres', 'supabase_admin', 'service_role') THEN
    SELECT w.is_demo INTO v_is_demo
    FROM public.workspaces w
    WHERE w.id = OLD.workspace_id;

    IF COALESCE(v_is_demo, false) = true THEN
      IF NEW.slug IS DISTINCT FROM OLD.slug OR NEW.public_key IS DISTINCT FROM OLD.public_key THEN
        RAISE EXCEPTION 'Cannot modify demo project slug or public_key';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_demo_project ON public.projects;
CREATE TRIGGER trg_guard_demo_project
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION private.guard_demo_project();

-- Tighten member/invite policies on demo workspaces
DROP POLICY IF EXISTS "workspace_members_update_owner" ON public.workspace_members;
CREATE POLICY "workspace_members_update_owner" ON public.workspace_members
  FOR UPDATE TO authenticated
  USING (
    private.workspace_role(workspace_id) = 'owner'
    AND NOT EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = workspace_members.workspace_id AND w.is_demo = true
    )
  )
  WITH CHECK (
    private.workspace_role(workspace_id) = 'owner'
    AND NOT EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = workspace_members.workspace_id AND w.is_demo = true
    )
  );

DROP POLICY IF EXISTS "workspace_members_delete_owner" ON public.workspace_members;
CREATE POLICY "workspace_members_delete_owner" ON public.workspace_members
  FOR DELETE TO authenticated
  USING (
    private.workspace_role(workspace_id) = 'owner'
    AND NOT EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = workspace_members.workspace_id AND w.is_demo = true
    )
  );

DROP POLICY IF EXISTS "workspace_invites_insert_admin" ON public.workspace_invites;
CREATE POLICY "workspace_invites_insert_admin" ON public.workspace_invites
  FOR INSERT TO authenticated
  WITH CHECK (
    private.workspace_role(workspace_id) IN ('owner', 'admin')
    AND created_by = (SELECT auth.uid())
    AND NOT EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = workspace_invites.workspace_id AND w.is_demo = true
    )
  );

-- 3. Bind webhooks.is_demo_sink strictly to workspaces.is_demo
DROP POLICY IF EXISTS "webhooks_insert_admin" ON public.webhooks;
CREATE POLICY "webhooks_insert_admin" ON public.webhooks
  FOR INSERT TO authenticated
  WITH CHECK (
    private.workspace_role(workspace_id) IN ('owner', 'admin')
    AND EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = webhooks.workspace_id
        AND w.is_demo = webhooks.is_demo_sink
    )
  );

DROP POLICY IF EXISTS "webhooks_update_admin" ON public.webhooks;
CREATE POLICY "webhooks_update_admin" ON public.webhooks
  FOR UPDATE TO authenticated
  USING (private.workspace_role(workspace_id) IN ('owner', 'admin'))
  WITH CHECK (
    private.workspace_role(workspace_id) IN ('owner', 'admin')
    AND EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = webhooks.workspace_id
        AND w.is_demo = webhooks.is_demo_sink
    )
  );

-- 4. Opportunistic rate_limits expiry cleanup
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
  IF random() < 0.02 THEN
    DELETE FROM public.rate_limits
    WHERE reset_at < v_now - interval '1 hour';
  END IF;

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
