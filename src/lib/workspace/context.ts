import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';
import { createServerSupabaseClient, getAuthenticatedUser } from '@/lib/supabase/server';
import type { WorkspaceRole } from '@/lib/security/rbac';

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  is_demo: boolean;
  role: WorkspaceRole;
}

export interface ProjectSummary {
  id: string;
  workspace_id: string;
  name: string;
  slug: string;
  public_key: string;
  widget_config: {
    accentColor?: string;
    position?: 'bottom-right' | 'bottom-left';
    defaultLang?: 'en' | 'tr' | 'auto';
    theme?: 'light' | 'dark' | 'auto';
  };
  allowed_origins: string[];
}

export const getWorkspaceContext = cache(async function getWorkspaceContext(workspaceSlug: string): Promise<{
  user: { id: string; email: string | null; fullName: string | null };
  workspace: WorkspaceSummary;
  project: ProjectSummary;
  role: WorkspaceRole;
  workspaces: WorkspaceSummary[];
}> {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/app/${workspaceSlug}/feedback`)}`);
  }

  const supabase = await createServerSupabaseClient();

  const { data: memberships } = await supabase
    .from('workspace_members')
    .select('role, workspaces ( id, name, slug, is_demo )')
    .eq('user_id', user.id);

  const workspaces: WorkspaceSummary[] = (memberships ?? [])
    .map((m) => {
      const ws = m.workspaces as unknown as {
        id: string;
        name: string;
        slug: string;
        is_demo: boolean;
      } | null;
      if (!ws) return null;
      return {
        ...ws,
        role: m.role as WorkspaceRole,
      };
    })
    .filter((x): x is WorkspaceSummary => x !== null)
    .sort((a, b) => a.name.localeCompare(b.name));

  const current = workspaces.find((w) => w.slug === workspaceSlug);
  if (!current) {
    notFound();
  }

  const [{ data: project }, { data: profile }] = await Promise.all([
    supabase
      .from('projects')
      .select('id, workspace_id, name, slug, public_key, widget_config, allowed_origins')
      .eq('workspace_id', current.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .maybeSingle(),
  ]);

  if (!project) {
    notFound();
  }

  return {
    user: {
      id: user.id,
      email: user.email ?? null,
      fullName: profile?.full_name ?? null,
    },
    workspace: current,
    project: {
      ...project,
      widget_config: (project.widget_config ?? {}) as ProjectSummary['widget_config'],
    },
    role: current.role,
    workspaces,
  };
});
