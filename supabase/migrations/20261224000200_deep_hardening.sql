-- Deep pre-release hardening migration:
-- 1. Composite FK (workspace_id, project_id) + RLS check preventing cross-tenant api_keys/webhooks
-- 2. Column-level INSERT grants on feedback_items and UPDATE grants on profiles
-- 3. Hide webhooks.secret from authenticated SELECT (shown once on creation)
-- 4. Eliminate cross-tenant enumeration on profiles and anon projects

-- 1. Composite unique + FKs guaranteeing project_id belongs to workspace_id
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'projects_workspace_id_id_unique'
  ) THEN
    ALTER TABLE public.projects
      ADD CONSTRAINT projects_workspace_id_id_unique UNIQUE (workspace_id, id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'api_keys_workspace_project_fkey'
  ) THEN
    ALTER TABLE public.api_keys
      ADD CONSTRAINT api_keys_workspace_project_fkey
      FOREIGN KEY (workspace_id, project_id)
      REFERENCES public.projects (workspace_id, id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'webhooks_workspace_project_fkey'
  ) THEN
    ALTER TABLE public.webhooks
      ADD CONSTRAINT webhooks_workspace_project_fkey
      FOREIGN KEY (workspace_id, project_id)
      REFERENCES public.projects (workspace_id, id) ON DELETE CASCADE;
  END IF;
END $$;

DROP POLICY IF EXISTS "api_keys_insert_admin" ON public.api_keys;
CREATE POLICY "api_keys_insert_admin" ON public.api_keys
  FOR INSERT TO authenticated
  WITH CHECK (
    private.workspace_role(workspace_id) IN ('owner', 'admin')
    AND private.project_workspace_id(project_id) = workspace_id
    AND created_by = (SELECT auth.uid())
  );

DROP POLICY IF EXISTS "api_keys_update_admin" ON public.api_keys;
CREATE POLICY "api_keys_update_admin" ON public.api_keys
  FOR UPDATE TO authenticated
  USING (private.workspace_role(workspace_id) IN ('owner', 'admin'))
  WITH CHECK (
    private.workspace_role(workspace_id) IN ('owner', 'admin')
    AND private.project_workspace_id(project_id) = workspace_id
  );

DROP POLICY IF EXISTS "webhooks_insert_admin" ON public.webhooks;
CREATE POLICY "webhooks_insert_admin" ON public.webhooks
  FOR INSERT TO authenticated
  WITH CHECK (
    private.workspace_role(workspace_id) IN ('owner', 'admin')
    AND private.project_workspace_id(project_id) = workspace_id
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
    AND private.project_workspace_id(project_id) = workspace_id
    AND EXISTS (
      SELECT 1 FROM public.workspaces w
      WHERE w.id = webhooks.workspace_id
        AND w.is_demo = webhooks.is_demo_sink
    )
  );

-- 2. Lock feedback_items INSERT columns & author_user_id ownership
REVOKE INSERT ON public.feedback_items FROM authenticated;
GRANT INSERT (
  project_id, title, description, status, category,
  author_user_id, author_name, source
) ON public.feedback_items TO authenticated;

DROP POLICY IF EXISTS "feedback_items_insert_member" ON public.feedback_items;
CREATE POLICY "feedback_items_insert_member" ON public.feedback_items
  FOR INSERT TO authenticated
  WITH CHECK (
    private.workspace_role(private.project_workspace_id(project_id)) IS NOT NULL
    AND (author_user_id IS NULL OR author_user_id = (SELECT auth.uid()))
  );

-- Lock profiles UPDATE columns (users cannot set is_demo = true)
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (full_name, avatar_url) ON public.profiles TO authenticated;

-- 3. Hide webhooks.secret from authenticated SELECT
REVOKE SELECT ON public.webhooks FROM authenticated;
GRANT SELECT (
  id, workspace_id, project_id, url, events, is_active, is_demo_sink, created_at
) ON public.webhooks TO authenticated;

-- 4. Eliminate cross-tenant enumeration on profiles and anon projects
DROP POLICY IF EXISTS "profiles_public_read" ON public.profiles;
REVOKE ALL ON public.profiles FROM anon;

CREATE POLICY "profiles_select_scoped" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.workspace_members m1
      JOIN public.workspace_members m2 ON m1.workspace_id = m2.workspace_id
      WHERE m1.user_id = (SELECT auth.uid())
        AND m2.user_id = public.profiles.id
    )
  );

DROP POLICY IF EXISTS "projects_anon_select" ON public.projects;
REVOKE ALL ON public.projects FROM anon;
