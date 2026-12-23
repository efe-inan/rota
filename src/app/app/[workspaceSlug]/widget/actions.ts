'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getWorkspaceContext } from '@/lib/workspace/context';
import { canPerform } from '@/lib/security/rbac';
import { normalizeOrigin } from '@/lib/security/cors';

const schema = z.object({
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  position: z.enum(['bottom-right', 'bottom-left']),
  defaultLang: z.enum(['en', 'tr', 'auto']),
  theme: z.enum(['light', 'dark', 'auto']),
  allowedOriginsText: z.string().max(4000),
});

export async function updateWidgetConfigAction(
  workspaceSlug: string,
  input: {
    accentColor: string;
    position: string;
    defaultLang: string;
    theme: string;
    allowedOriginsText: string;
  },
) {
  const ctx = await getWorkspaceContext(workspaceSlug);
  if (!canPerform(ctx.role, 'widget:manage')) {
    return { ok: false as const, error: 'Unauthorized' };
  }

  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: 'Please check widget configuration values.' };
  }

  const allowedOrigins = Array.from(
    new Set(
      parsed.data.allowedOriginsText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map(normalizeOrigin)
        .filter((x): x is string => x !== null),
    ),
  );

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from('projects')
    .update({
      widget_config: {
        accentColor: parsed.data.accentColor,
        position: parsed.data.position,
        defaultLang: parsed.data.defaultLang,
        theme: parsed.data.theme,
      },
      allowed_origins: allowedOrigins,
    })
    .eq('id', ctx.project.id);

  if (error) {
    return { ok: false as const, error: error.message };
  }

  revalidatePath(`/app/${workspaceSlug}/widget`);
  return { ok: true as const, allowedOrigins };
}
