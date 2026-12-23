import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cookies } from 'next/headers';
import { createAdminClient, getAuthenticatedUser } from '@/lib/supabase/server';
import { renderSanitizedMarkdown } from '@/lib/security/markdown';
import {
  VOTER_COOKIE_NAME,
  getVoterSecret,
  verifySignedVoterToken,
} from '@/lib/security/voter-cookie';
import { PublicPortal } from '@/components/portal/PublicPortal';

const getPublicProject = cache(async (projectSlug: string) => {
  const admin = createAdminClient();
  const { data } = await admin
    .from('projects')
    .select('id, workspace_id, name, slug')
    .eq('slug', projectSlug)
    .maybeSingle();
  return data;
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ projectSlug: string }>;
}): Promise<Metadata> {
  const { projectSlug } = await params;
  const project = await getPublicProject(projectSlug);

  if (!project) {
    return { title: 'Portal not found', robots: { index: false, follow: false } };
  }
  const desc = `Submit feedback, upvote requests, and track the public roadmap and changelog for ${project.name}.`;
  return {
    title: `${project.name} — Feedback & Roadmap`,
    description: desc,
    alternates: { canonical: `/p/${project.slug}` },
    openGraph: {
      title: `${project.name} — Feedback & Roadmap`,
      description: desc,
      url: `/p/${project.slug}`,
    },
  };
}

export default async function PublicPortalPage({
  params,
}: {
  params: Promise<{ projectSlug: string }>;
}) {
  const { projectSlug } = await params;
  const admin = createAdminClient();

  const project = await getPublicProject(projectSlug);

  if (!project) {
    notFound();
  }

  const [{ data: items }, { data: changelogs }, user] = await Promise.all([
    admin
      .from('feedback_items')
      .select('id, title, description, status, category, vote_count, author_name, source, created_at')
      .eq('project_id', project.id)
      .order('vote_count', { ascending: false })
      .limit(100),
    admin
      .from('changelog_entries')
      .select('id, title, version, label, body_md, published_at')
      .eq('project_id', project.id)
      .eq('status', 'published')
      .order('published_at', { ascending: false })
      .limit(50),
    getAuthenticatedUser(),
  ]);

  const feedbackIds = (items ?? []).map((i) => i.id);
  let comments: {
    id: string;
    feedback_id: string;
    body: string;
    is_official: boolean;
    created_at: string;
    author_name: string;
  }[] = [];

  if (feedbackIds.length > 0) {
    const { data: rawComments } = await admin
      .from('feedback_comments')
      .select('id, feedback_id, author_user_id, body, is_official, created_at')
      .in('feedback_id', feedbackIds)
      .order('created_at', { ascending: true })
      .limit(500);

    const authorIds = Array.from(new Set((rawComments ?? []).map((c) => c.author_user_id)));
    const profileMap = new Map<string, string>();
    if (authorIds.length > 0) {
      const { data: profiles } = await admin
        .from('profiles')
        .select('id, full_name')
        .in('id', authorIds);
      for (const p of profiles ?? []) {
        if (p.full_name) profileMap.set(p.id, p.full_name);
      }
    }

    comments = (rawComments ?? []).map((c) => ({
      id: c.id,
      feedback_id: c.feedback_id,
      body: c.body,
      is_official: c.is_official,
      created_at: c.created_at,
      author_name: profileMap.get(c.author_user_id) || 'User',
    }));
  }

  let initialVotedIds: string[] = [];
  if (feedbackIds.length > 0) {
    if (user) {
      const { data: votes } = await admin
        .from('feedback_votes')
        .select('feedback_id')
        .eq('user_id', user.id)
        .in('feedback_id', feedbackIds);
      initialVotedIds = (votes ?? []).map((v) => v.feedback_id);
    } else {
      const cookieStore = await cookies();
      let voterHash: string | null = null;
      try {
        voterHash = verifySignedVoterToken(
          cookieStore.get(VOTER_COOKIE_NAME)?.value,
          getVoterSecret(),
        );
      } catch {
        voterHash = null;
      }
      if (voterHash) {
        const { data: votes } = await admin
          .from('feedback_votes')
          .select('feedback_id')
          .eq('voter_hash', voterHash)
          .in('feedback_id', feedbackIds);
        initialVotedIds = (votes ?? []).map((v) => v.feedback_id);
      }
    }
  }

  let adminHref: string | null = null;
  if (user) {
    const { data: membership } = await admin
      .from('workspace_members')
      .select('workspace_id, workspaces ( slug )')
      .eq('workspace_id', project.workspace_id)
      .eq('user_id', user.id)
      .maybeSingle();
    const wsSlug = (membership?.workspaces as unknown as { slug?: string } | null)?.slug;
    if (wsSlug) adminHref = `/app/${wsSlug}/feedback`;
  }

  return (
    <PublicPortal
      project={{ id: project.id, name: project.name, slug: project.slug }}
      initialItems={items ?? []}
      initialComments={comments}
      initialVotedIds={initialVotedIds}
      changelogEntries={(changelogs ?? []).map((c) => ({
        id: c.id,
        title: c.title,
        version: c.version,
        label: c.label,
        published_at: c.published_at,
        html: renderSanitizedMarkdown(c.body_md),
      }))}
      isSignedIn={Boolean(user)}
      adminHref={adminHref}
    />
  );
}
