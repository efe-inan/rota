'use client';

import { useCallback, useState } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
  Webhook,
  X,
} from 'lucide-react';
import { useI18n } from '@/i18n/provider';
import { useDialogA11y } from '@/components/shared/useDialogA11y';
import {
  createApiKeyAction,
  createWebhookAction,
  deleteWebhookAction,
  revokeApiKeyAction,
  toggleWebhookAction,
} from '@/app/app/[workspaceSlug]/developers/actions';

export interface ApiKeyView {
  id: string;
  name: string;
  key_prefix: string;
  scopes: string[];
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

export interface WebhookView {
  id: string;
  url: string;
  events: string[];
  is_active: boolean;
  is_demo_sink: boolean;
  created_at: string;
}

export interface DeliveryView {
  id: string;
  webhook_id: string;
  event_type: string;
  payload: unknown;
  signature: string;
  status_code: number | null;
  response_body: string | null;
  duration_ms: number | null;
  success: boolean;
  attempt: number;
  created_at: string;
}

const ALL_SCOPES = ['feedback:read', 'feedback:write', 'changelog:read', 'changelog:write'] as const;
const ALL_EVENTS = ['feedback.created', 'feedback.status_changed', 'changelog.published', 'webhook.test'] as const;

export function DevelopersConsole({
  workspaceSlug,
  isDemoWorkspace,
  appOrigin,
  canManage,
  initialKeys,
  initialWebhooks,
  initialDeliveries,
}: {
  workspaceSlug: string;
  isDemoWorkspace: boolean;
  appOrigin: string;
  canManage: boolean;
  initialKeys: ApiKeyView[];
  initialWebhooks: WebhookView[];
  initialDeliveries: DeliveryView[];
}) {
  const { locale, dict } = useI18n();
  const [tab, setTab] = useState<'keys' | 'webhooks'>('webhooks');
  const [keys, setKeys] = useState(initialKeys);
  const [prevInitialKeys, setPrevInitialKeys] = useState(initialKeys);
  if (prevInitialKeys !== initialKeys) {
    setPrevInitialKeys(initialKeys);
    setKeys(initialKeys);
  }
  const [webhooks, setWebhooks] = useState(initialWebhooks);
  const [prevInitialWebhooks, setPrevInitialWebhooks] = useState(initialWebhooks);
  if (prevInitialWebhooks !== initialWebhooks) {
    setPrevInitialWebhooks(initialWebhooks);
    setWebhooks(initialWebhooks);
  }
  const [deliveries, setDeliveries] = useState(initialDeliveries);
  const [prevInitialDeliveries, setPrevInitialDeliveries] = useState(initialDeliveries);
  if (prevInitialDeliveries !== initialDeliveries) {
    setPrevInitialDeliveries(initialDeliveries);
    setDeliveries(initialDeliveries);
  }

  // API key creation state
  const [keyName, setKeyName] = useState('');
  const [selectedScopes, setSelectedScopes] = useState<string[]>(['feedback:read', 'changelog:read']);
  const [creatingKey, setCreatingKey] = useState(false);
  const [revealedKey, setRevealedKey] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Webhook creation state
  const defaultSinkUrl = `${appOrigin}/api/demo/webhook-sink`;
  const [webhookUrl, setWebhookUrl] = useState(isDemoWorkspace ? defaultSinkUrl : '');
  const [selectedEvents, setSelectedEvents] = useState<string[]>([
    'feedback.created',
    'feedback.status_changed',
    'changelog.published',
    'webhook.test',
  ]);
  const [creatingHook, setCreatingHook] = useState(false);
  const [revealedSecret, setRevealedSecret] = useState<string | null>(null);
  const [testingHookId, setTestingHookId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [expandedDeliveryId, setExpandedDeliveryId] = useState<string | null>(null);

  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const closeKeyModal = useCallback(() => setRevealedKey(null), []);
  const closeSecretModal = useCallback(() => setRevealedSecret(null), []);
  useDialogA11y(Boolean(revealedKey), closeKeyModal);
  useDialogA11y(Boolean(revealedSecret), closeSecretModal);

  function notify(kind: 'ok' | 'err', text: string) {
    setToast({ kind, text });
    setTimeout(() => setToast(null), 3500);
  }

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      notify('err', dict.common.errorGeneric);
    }
  }

  if (!canManage) {
    return (
      <div className="rounded-xl border border-[var(--warning-border)] bg-[var(--warning-soft)] p-6">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-[var(--warning)] shrink-0" />
          <div>
            <h1 className="text-base font-semibold text-[var(--warning-ink)]">
              {dict.developers.adminOnlyTitle}
            </h1>
            <p className="mt-1 text-sm text-[var(--warning-ink)]">{dict.developers.adminOnlyBody}</p>
          </div>
        </div>
      </div>
    );
  }

  async function handleCreateKey(e: React.FormEvent) {
    e.preventDefault();
    if (!keyName.trim() || selectedScopes.length === 0) return;
    setCreatingKey(true);
    const res = await createApiKeyAction(workspaceSlug, {
      name: keyName.trim(),
      scopes: selectedScopes,
    });
    setCreatingKey(false);
    if (!res.ok) {
      notify('err', res.error);
      return;
    }
    setKeys((prev) => [res.apiKey, ...prev]);
    setRevealedKey(res.plaintext);
    setKeyName('');
  }

  async function handleRevokeKey(id: string) {
    const res = await revokeApiKeyAction(workspaceSlug, id);
    if (!res.ok) {
      notify('err', res.error);
      return;
    }
    setKeys((prev) =>
      prev.map((k) => (k.id === id ? { ...k, revoked_at: new Date().toISOString() } : k)),
    );
    notify('ok', dict.developers.keyRevoked);
  }

  async function handleCreateWebhook(e: React.FormEvent) {
    e.preventDefault();
    if (selectedEvents.length === 0) return;
    setCreatingHook(true);
    const res = await createWebhookAction(workspaceSlug, {
      url: isDemoWorkspace ? defaultSinkUrl : webhookUrl.trim(),
      events: selectedEvents,
    });
    setCreatingHook(false);
    if (!res.ok) {
      notify('err', res.error);
      return;
    }
    setWebhooks((prev) => [res.webhook, ...prev]);
    if (res.secret) setRevealedSecret(res.secret);
    if (!isDemoWorkspace) setWebhookUrl('');
    notify('ok', dict.developers.webhookCreated);
  }

  async function handleToggleHook(hook: WebhookView) {
    const res = await toggleWebhookAction(workspaceSlug, hook.id, !hook.is_active);
    if (!res.ok) {
      notify('err', res.error);
      return;
    }
    setWebhooks((prev) =>
      prev.map((w) => (w.id === hook.id ? { ...w, is_active: !hook.is_active } : w)),
    );
  }

  async function handleDeleteHook(id: string) {
    const res = await deleteWebhookAction(workspaceSlug, id);
    if (!res.ok) {
      notify('err', res.error);
      return;
    }
    setWebhooks((prev) => prev.filter((w) => w.id !== id));
    setDeliveries((prev) => prev.filter((d) => d.webhook_id !== id));
    notify('ok', dict.developers.webhookDeleted);
  }

  async function handleSendTest(webhookId: string) {
    setTestingHookId(webhookId);
    try {
      const res = await fetch('/api/webhooks/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ webhookId }),
      });
      let data: { ok?: boolean; delivery?: DeliveryView; error?: string } | null = null;
      try {
        data = (await res.json()) as { ok?: boolean; delivery?: DeliveryView; error?: string };
      } catch {
        data = null;
      }
      if (data?.delivery) {
        setDeliveries((prev) => [data.delivery!, ...prev]);
        setExpandedDeliveryId(data.delivery.id);
      }
      if (!res.ok || !data?.ok) {
        notify('err', data?.error || dict.developers.testSentFailed);
        return;
      }
      notify('ok', dict.developers.testSentSuccess);
    } catch {
      notify('err', dict.developers.testSentFailed);
    } finally {
      setTestingHookId(null);
    }
  }

  async function handleRetry(deliveryId: string) {
    setRetryingId(deliveryId);
    try {
      const res = await fetch('/api/webhooks/retry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deliveryId }),
      });
      let data: { ok?: boolean; delivery?: DeliveryView; error?: string } | null = null;
      try {
        data = (await res.json()) as { ok?: boolean; delivery?: DeliveryView; error?: string };
      } catch {
        data = null;
      }
      if (data?.delivery) {
        setDeliveries((prev) => [data.delivery!, ...prev]);
      }
      if (!res.ok || !data?.ok) {
        notify('err', data?.error || dict.developers.testSentFailed);
        return;
      }
      notify('ok', dict.developers.testSentSuccess);
    } catch {
      notify('err', dict.developers.testSentFailed);
    } finally {
      setRetryingId(null);
    }
  }

  const curlSnippet = `curl -s ${appOrigin}/api/v1/feedback \\
  -H "Authorization: Bearer rota_live_YOUR_KEY"`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{dict.developers.title}</h1>
        <p className="mt-1 text-sm text-[var(--ink-secondary)]">{dict.developers.subtitle}</p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-6 border-b border-[var(--border)]">
        <button
          type="button"
          onClick={() => setTab('webhooks')}
          className={`inline-flex items-center gap-2 border-b-2 pb-2.5 text-sm font-medium cursor-pointer ${
            tab === 'webhooks'
              ? 'border-[var(--ink)] text-[var(--ink)]'
              : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)]'
          }`}
        >
          <Webhook className="h-4 w-4" />
          {dict.developers.webhooksTab}
        </button>
        <button
          type="button"
          onClick={() => setTab('keys')}
          className={`inline-flex items-center gap-2 border-b-2 pb-2.5 text-sm font-medium cursor-pointer ${
            tab === 'keys'
              ? 'border-[var(--ink)] text-[var(--ink)]'
              : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)]'
          }`}
        >
          <KeyRound className="h-4 w-4" />
          {dict.developers.apiKeysTab}
        </button>
      </div>

      {tab === 'keys' ? (
        <div className="space-y-5">
          <form
            onSubmit={(e) => void handleCreateKey(e)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="key-name" className="block text-xs font-medium">
                  {dict.developers.keyName}
                </label>
                <input
                  id="key-name"
                  required
                  value={keyName}
                  onChange={(e) => setKeyName(e.target.value)}
                  placeholder={dict.developers.keyNamePlaceholder}
                  className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <div>
                <span className="block text-xs font-medium">{dict.developers.scopes}</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ALL_SCOPES.map((scope) => {
                    const checked = selectedScopes.includes(scope);
                    return (
                      <label
                        key={scope}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs cursor-pointer focus-within:outline-2 focus-within:outline-[var(--accent)] focus-within:outline-offset-2 ${
                          checked
                            ? 'border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]'
                            : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() =>
                            setSelectedScopes((prev) =>
                              checked ? prev.filter((s) => s !== scope) : [...prev, scope],
                            )
                          }
                        />
                        {scope}
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>
            <button
              type="submit"
              disabled={creatingKey || selectedScopes.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-3.5 py-2 text-xs font-medium text-[var(--btn-primary-ink)] disabled:opacity-50 cursor-pointer"
            >
              {creatingKey ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              {dict.developers.createKeyButton}
            </button>
          </form>

          <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            {keys.length === 0 ? (
              <p className="p-6 text-center text-xs text-[var(--ink-muted)]">
                {dict.developers.noKeys}
              </p>
            ) : (
              <div className="divide-y divide-[var(--border)]">
                {keys.map((k) => (
                  <div
                    key={k.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[var(--ink)]">{k.name}</span>
                        <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
                          {k.key_prefix}…
                        </code>
                        {k.revoked_at ? (
                          <span className="rounded bg-[var(--danger-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--danger)]">
                            {dict.common.revoked}
                          </span>
                        ) : (
                          <span className="rounded bg-[var(--success-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--success)]">
                            {dict.common.active}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]">
                        {k.scopes.map((s) => (
                          <span key={s} className="font-mono text-[11px]">
                            {s}
                          </span>
                        ))}
                        <span>
                          · {dict.developers.lastUsed}:{' '}
                          {k.last_used_at
                            ? new Intl.DateTimeFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
                                dateStyle: 'short',
                              }).format(new Date(k.last_used_at))
                            : dict.developers.neverUsed}
                        </span>
                      </div>
                    </div>
                    {!k.revoked_at ? (
                      <button
                        type="button"
                        onClick={() => void handleRevokeKey(k.id)}
                        className="rounded-md border border-[var(--danger-border)] px-2.5 py-1 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                      >
                        {dict.developers.revokeKey}
                      </button>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[#18181b] p-4 text-zinc-100 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-400">
                {dict.developers.curlHeading}
              </span>
              <button
                type="button"
                onClick={() => void copyText('curl', curlSnippet)}
                className="inline-flex items-center gap-1 rounded bg-zinc-800 px-2 py-1 text-[11px] text-zinc-200 hover:bg-zinc-700 cursor-pointer"
              >
                {copiedId === 'curl' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedId === 'curl' ? dict.common.copied : dict.common.copy}
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-xs leading-relaxed">
              <code>{curlSnippet}</code>
            </pre>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {isDemoWorkspace ? (
            <div className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-4 py-3 text-xs text-[var(--accent-ink)]">
              {dict.developers.demoSinkNotice}
            </div>
          ) : null}

          <form
            onSubmit={(e) => void handleCreateWebhook(e)}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4"
          >
            <div>
              <label htmlFor="wh-url" className="block text-xs font-medium">
                {dict.developers.webhookUrl}
              </label>
              <input
                id="wh-url"
                type="url"
                required
                disabled={isDemoWorkspace}
                value={isDemoWorkspace ? defaultSinkUrl : webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder={dict.developers.webhookUrlPlaceholder}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--input-bg)] px-3 py-2 font-mono text-xs text-[var(--ink)] disabled:bg-[var(--surface-muted)]"
              />
            </div>

            <div>
              <span className="block text-xs font-medium">{dict.developers.webhookEvents}</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {ALL_EVENTS.map((ev) => {
                  const checked = selectedEvents.includes(ev);
                  return (
                    <label
                      key={ev}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-xs cursor-pointer focus-within:outline-2 focus-within:outline-[var(--accent)] focus-within:outline-offset-2 ${
                        checked
                          ? 'border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-ink)]'
                          : 'border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={checked}
                        onChange={() =>
                          setSelectedEvents((prev) =>
                            checked ? prev.filter((e) => e !== ev) : [...prev, ev],
                          )
                        }
                      />
                      {ev}
                    </label>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={creatingHook || selectedEvents.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] px-3.5 py-2 text-xs font-medium text-[var(--btn-primary-ink)] disabled:opacity-50 cursor-pointer"
            >
              {creatingHook ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              {dict.developers.createWebhookButton}
            </button>
          </form>

          {/* Registered webhooks */}
          <div className="space-y-3">
            {webhooks.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-6 text-center text-xs text-[var(--ink-muted)]">
                {dict.developers.noWebhooks}
              </p>
            ) : (
              webhooks.map((hook) => (
                <div
                  key={hook.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="w-full min-w-0 space-y-1 sm:w-auto sm:flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <code className="block max-w-full truncate font-mono text-xs font-medium text-[var(--ink)]">
                          {hook.url}
                        </code>
                        {hook.is_demo_sink ? (
                          <span className="rounded border border-[var(--accent-border)] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-ink)]">
                            {dict.developers.demoSinkLabel}
                          </span>
                        ) : null}
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                            hook.is_active
                              ? 'bg-[var(--success-soft)] text-[var(--success)]'
                              : 'bg-[var(--surface-muted)] text-[var(--ink-muted)]'
                          }`}
                        >
                          {hook.is_active ? dict.common.active : dict.common.inactive}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-[11px] font-mono text-[var(--ink-muted)]">
                        {hook.events.map((ev) => (
                          <span key={ev} className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5">
                            {ev}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={testingHookId === hook.id}
                        onClick={() => void handleSendTest(hook.id)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--surface-muted)] cursor-pointer"
                      >
                        {testingHookId === hook.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Send className="h-3.5 w-3.5" />
                        )}
                        {dict.developers.sendTest}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleHook(hook)}
                        className="rounded-md border border-[var(--border-strong)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--surface-muted)] cursor-pointer"
                      >
                        {hook.is_active ? dict.common.inactive : dict.common.active}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteHook(hook.id)}
                        aria-label={dict.common.delete}
                        className="rounded-md p-1.5 text-[var(--danger)] hover:bg-[var(--danger-soft)] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Delivery Logs */}
          <div className="space-y-3">
            <h2 className="text-sm font-semibold">{dict.developers.deliveriesHeading}</h2>
            {deliveries.length === 0 ? (
              <p className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-6 text-center text-xs text-[var(--ink-muted)]">
                {dict.developers.noDeliveries}
              </p>
            ) : (
              <div className="divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                {deliveries.map((d) => {
                  const open = expandedDeliveryId === d.id;
                  return (
                    <div key={d.id} className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setExpandedDeliveryId(open ? null : d.id)}
                          className="flex flex-wrap items-center gap-2.5 text-left cursor-pointer"
                        >
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                              d.success
                                ? 'bg-[var(--success-soft)] text-[var(--success)]'
                                : 'bg-[var(--danger-soft)] text-[var(--danger)]'
                            }`}
                          >
                            {d.status_code ?? 'ERR'}
                          </span>
                          <span className="font-mono text-xs font-medium text-[var(--ink)]">
                            {d.event_type}
                          </span>
                          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
                            {d.duration_ms ?? 0}ms · #{d.attempt}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={retryingId === d.id}
                          onClick={() => void handleRetry(d.id)}
                          className="inline-flex items-center gap-1 rounded border border-[var(--border-strong)] bg-[var(--surface)] px-2 py-1 text-[11px] font-medium hover:bg-[var(--surface-muted)] cursor-pointer"
                        >
                          <RefreshCw className={`h-3 w-3 ${retryingId === d.id ? 'animate-spin' : ''}`} />
                          {dict.common.retry}
                        </button>
                      </div>

                      {open ? (
                        <div className="mt-3 space-y-2 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-[11px]">
                          <div>
                            <span className="font-semibold text-[var(--ink-secondary)]">
                              {dict.developers.deliverySignature}:
                            </span>{' '}
                            <code className="break-all font-mono text-[var(--ink)]">
                              {d.signature}
                            </code>
                          </div>
                          <div>
                            <span className="font-semibold text-[var(--ink-secondary)]">
                              {dict.developers.deliveryPayload}:
                            </span>
                            <pre className="mt-1 max-h-40 overflow-auto rounded bg-[#18181b] p-2 font-mono text-zinc-100">
                              {JSON.stringify(d.payload, null, 2)}
                            </pre>
                          </div>
                          <div>
                            <span className="font-semibold text-[var(--ink-secondary)]">
                              {dict.developers.deliveryResponse}:
                            </span>
                            <pre className="mt-1 overflow-auto rounded border border-[var(--border)] bg-[var(--input-bg)] p-2 font-mono text-[var(--ink)]">
                              {d.response_body || '(empty)'}
                            </pre>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Show-once API key modal */}
      {revealedKey ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setRevealedKey(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={dict.developers.keyCreatedTitle}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">{dict.developers.keyCreatedTitle}</h2>
              <button
                type="button"
                onClick={() => setRevealedKey(null)}
                aria-label={dict.common.close}
                className="rounded p-1 text-[var(--ink-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--warning-ink)] rounded-lg border border-[var(--warning-border)] bg-[var(--warning-soft)] p-3">
              {dict.developers.keyCreatedWarning}
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-xs">
                {revealedKey}
              </code>
              <button
                type="button"
                onClick={() => void copyText('newkey', revealedKey)}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--btn-primary-bg)] px-3 py-2 text-xs font-medium text-[var(--btn-primary-ink)] cursor-pointer"
              >
                {copiedId === 'newkey' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedId === 'newkey' ? dict.common.copied : dict.common.copy}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Show-once Webhook signing secret modal */}
      {revealedSecret ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={closeSecretModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={dict.developers.webhookSecretCreatedTitle}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-xl border border-[var(--border-strong)] bg-[var(--surface-elevated)] p-6 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold">{dict.developers.webhookSecretCreatedTitle}</h2>
              <button
                type="button"
                onClick={closeSecretModal}
                aria-label={dict.common.close}
                className="rounded p-1 text-[var(--ink-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--warning-ink)] rounded-lg border border-[var(--warning-border)] bg-[var(--warning-soft)] p-3">
              {dict.developers.webhookSecretCreatedWarning}
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 font-mono text-xs">
                {revealedSecret}
              </code>
              <button
                type="button"
                onClick={() => void copyText('newsecret', revealedSecret)}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--btn-primary-bg)] px-3 py-2 text-xs font-medium text-[var(--btn-primary-ink)] cursor-pointer"
              >
                {copiedId === 'newsecret' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedId === 'newsecret' ? dict.common.copied : dict.common.copy}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div
          role="status"
          className={`fixed right-5 bottom-5 z-50 rounded-lg border px-4 py-2.5 text-xs font-medium shadow-lg ${
            toast.kind === 'ok'
              ? 'border-[var(--success-border)] bg-[var(--success-soft)] text-[var(--success)]'
              : 'border-[var(--danger-border)] bg-[var(--danger-soft)] text-[var(--danger)]'
          }`}
        >
          {toast.text}
        </div>
      ) : null}
    </div>
  );
}
