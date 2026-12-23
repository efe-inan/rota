import { describe, it, expect } from 'vitest';
import { canChangeRole, canPerform } from '@/lib/security/rbac';

describe('RBAC permission matrix', () => {
  it('enforces member, admin, and owner permissions', () => {
    expect(canPerform(null, 'feedback:triage')).toBe(false);

    expect(canPerform('member', 'feedback:triage')).toBe(true);
    expect(canPerform('member', 'changelog:publish')).toBe(true);
    expect(canPerform('member', 'apikeys:manage')).toBe(false);
    expect(canPerform('member', 'webhooks:manage')).toBe(false);
    expect(canPerform('member', 'widget:manage')).toBe(false);
    expect(canPerform('member', 'roles:manage')).toBe(false);
    expect(canPerform('member', 'workspace:delete')).toBe(false);

    expect(canPerform('admin', 'apikeys:manage')).toBe(true);
    expect(canPerform('admin', 'webhooks:manage')).toBe(true);
    expect(canPerform('admin', 'widget:manage')).toBe(true);
    expect(canPerform('admin', 'invites:manage')).toBe(true);
    expect(canPerform('admin', 'roles:manage')).toBe(false);
    expect(canPerform('admin', 'workspace:delete')).toBe(false);

    expect(canPerform('owner', 'roles:manage')).toBe(true);
    expect(canPerform('owner', 'workspace:delete')).toBe(true);
  });

  it('blocks deleting the demo workspace and demoting the demo owner', () => {
    expect(canPerform('owner', 'workspace:delete', { isDemoWorkspace: true })).toBe(false);
    expect(
      canChangeRole('owner', 'owner', 'admin', { isDemoWorkspace: true, targetIsDemoOwner: true }),
    ).toBe(false);
    expect(canChangeRole('admin', 'member', 'admin')).toBe(false);
    expect(canChangeRole('owner', 'member', 'admin')).toBe(true);
  });
});
