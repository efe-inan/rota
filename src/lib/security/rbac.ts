export type WorkspaceRole = 'owner' | 'admin' | 'member';

export type Permission =
  | 'feedback:triage'
  | 'changelog:publish'
  | 'widget:manage'
  | 'apikeys:manage'
  | 'webhooks:manage'
  | 'invites:manage'
  | 'roles:manage'
  | 'workspace:delete';

const ROLE_PERMISSIONS: Record<WorkspaceRole, ReadonlySet<Permission>> = {
  member: new Set<Permission>(['feedback:triage', 'changelog:publish']),
  admin: new Set<Permission>([
    'feedback:triage',
    'changelog:publish',
    'widget:manage',
    'apikeys:manage',
    'webhooks:manage',
    'invites:manage',
  ]),
  owner: new Set<Permission>([
    'feedback:triage',
    'changelog:publish',
    'widget:manage',
    'apikeys:manage',
    'webhooks:manage',
    'invites:manage',
    'roles:manage',
    'workspace:delete',
  ]),
};

export function canPerform(
  role: WorkspaceRole | null,
  permission: Permission,
  opts?: { isDemoWorkspace?: boolean },
): boolean {
  if (!role) return false;
  if (permission === 'workspace:delete' && opts?.isDemoWorkspace) {
    return false;
  }
  return ROLE_PERMISSIONS[role].has(permission);
}

export function canChangeRole(
  actorRole: WorkspaceRole,
  targetCurrentRole: WorkspaceRole,
  targetNextRole: WorkspaceRole,
  opts?: { isDemoWorkspace?: boolean; targetIsDemoOwner?: boolean },
): boolean {
  if (actorRole !== 'owner') return false;
  if (opts?.isDemoWorkspace && opts?.targetIsDemoOwner && targetNextRole !== 'owner') {
    return false;
  }
  if (targetCurrentRole === 'owner' && targetNextRole !== 'owner' && opts?.targetIsDemoOwner) {
    return false;
  }
  return true;
}
