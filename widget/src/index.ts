import { resolveWidgetLang, WIDGET_DICT } from './i18n';
import { buildWidgetCss } from './styles';

interface ChangelogPreview {
  id: string;
  title: string;
  version: string | null;
  label: string;
  published_at: string | null;
}

interface BootstrapResponse {
  project?: {
    name: string;
    slug: string;
    widget_config?: {
      accentColor?: string;
      position?: 'bottom-right' | 'bottom-left';
      defaultLang?: 'en' | 'tr' | 'auto';
      theme?: 'light' | 'dark' | 'auto';
    };
  };
  changelog?: ChangelogPreview[];
}

declare global {
  interface Window {
    __ROTA_WIDGET_UNMOUNT__?: () => void;
  }
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const INITIAL_SCRIPT =
  typeof document !== 'undefined' && document.currentScript instanceof HTMLScriptElement
    ? document.currentScript
    : null;

function findScriptElement(): HTMLScriptElement | null {
  if (INITIAL_SCRIPT) return INITIAL_SCRIPT;
  if (document.currentScript instanceof HTMLScriptElement) {
    return document.currentScript;
  }
  const scripts = document.querySelectorAll('script[data-project-key]');
  return (scripts[scripts.length - 1] as HTMLScriptElement | undefined) ?? null;
}

function sanitizeHex(raw: string | null | undefined, fallback: string): string {
  if (!raw) return fallback;
  return /^#[0-9a-fA-F]{6}$/.test(raw) ? raw : fallback;
}

function mount() {
  const script = findScriptElement();
  const projectKey = script?.getAttribute('data-project-key');
  if (!projectKey) return;

  if (typeof window.__ROTA_WIDGET_UNMOUNT__ === 'function') {
    window.__ROTA_WIDGET_UNMOUNT__();
  }

  let apiBase = script?.getAttribute('data-api-base') || '';
  if (apiBase && !/^https?:\/\//i.test(apiBase)) {
    apiBase = '';
  }
  if (!apiBase && script?.src) {
    try {
      const parsed = new URL(script.src);
      apiBase = /^https?:$/i.test(parsed.protocol) ? parsed.origin : window.location.origin;
    } catch {
      apiBase = window.location.origin;
    }
  }
  if (!apiBase) apiBase = window.location.origin;

  const langAttr = script?.getAttribute('data-lang');
  const posAttr = script?.getAttribute('data-position');
  const accentAttr = script?.getAttribute('data-accent');
  const themeAttr = script?.getAttribute('data-theme');

  let lang = resolveWidgetLang(langAttr);
  let position: 'bottom-right' | 'bottom-left' =
    posAttr === 'bottom-left' ? 'bottom-left' : 'bottom-right';
  let accent = sanitizeHex(accentAttr, '#1d4ed8');
  let dark =
    themeAttr === 'dark' ||
    (themeAttr === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  const host = document.createElement('div');
  host.id = 'rota-widget-root';
  host.setAttribute('data-rota-widget', 'true');
  const shadow = host.attachShadow({ mode: 'open' });
  document.body.appendChild(host);

  let isOpen = false;
  let activeTab: 'feedback' | 'changelog' = 'feedback';
  let projectTitle = '';
  let changelog: ChangelogPreview[] = [];
  let loaded = false;
  let statusMsg: { kind: 'ok' | 'err'; text: string } | null = null;

  const styleEl = document.createElement('style');
  const wrap = document.createElement('div');
  wrap.className = 'wrap';
  shadow.append(styleEl, wrap);

  function applyStyles() {
    styleEl.textContent = buildWidgetCss(accent, position, dark);
  }

  function render() {
    const t = WIDGET_DICT[lang];
    applyStyles();

    const labelFor = (l: string) =>
      l === 'improved' ? t.labelImproved : l === 'fixed' ? t.labelFixed : t.labelNew;

    const changelogHtml =
      changelog.length === 0
        ? `<p class="empty">${escapeHtml(t.emptyChangelog)}</p>`
        : `<ul class="list">${changelog
            .map(
              (c) =>
                `<li class="item"><div class="item-meta"><span class="badge">${escapeHtml(
                  labelFor(c.label),
                )}</span>${
                  c.version ? `<span class="ver">${escapeHtml(c.version)}</span>` : ''
                }</div><p class="item-title">${escapeHtml(c.title)}</p></li>`,
            )
            .join('')}</ul>`;

    const feedbackHtml = `<form class="form" id="rota-fb-form">
      <div><label class="label" for="rota-t">${escapeHtml(t.titleLabel)}</label>
      <input id="rota-t" class="field" name="title" required minlength="3" maxlength="160" placeholder="${escapeHtml(t.titlePlaceholder)}" /></div>
      <div><label class="label" for="rota-d">${escapeHtml(t.descLabel)}</label>
      <textarea id="rota-d" class="field" name="description" maxlength="4000" placeholder="${escapeHtml(t.descPlaceholder)}"></textarea></div>
      <div><label class="label" for="rota-c">${escapeHtml(t.categoryLabel)}</label>
      <select id="rota-c" class="field" name="category">
        <option value="feature">${escapeHtml(t.catFeature)}</option>
        <option value="bug">${escapeHtml(t.catBug)}</option>
        <option value="improvement">${escapeHtml(t.catImprovement)}</option>
        <option value="integration">${escapeHtml(t.catIntegration)}</option>
      </select></div>
      <div><label class="label" for="rota-e">${escapeHtml(t.emailLabel)}</label>
      <input id="rota-e" class="field" name="email" type="email" maxlength="160" placeholder="${escapeHtml(t.emailPlaceholder)}" /></div>
      <div id="rota-msg" role="status" aria-live="polite">${
        statusMsg ? `<p class="msg ${statusMsg.kind}">${escapeHtml(statusMsg.text)}</p>` : ''
      }</div>
      <button type="submit" class="submit" id="rota-submit">${escapeHtml(t.submit)}</button>
    </form>`;

    wrap.innerHTML = `<div class="panel" role="dialog" aria-label="${escapeHtml(
      projectTitle || t.titleFallback,
    )}" ${isOpen ? '' : 'hidden'}>
      <div class="head">
        <p class="title">${escapeHtml(projectTitle || t.titleFallback)}</p>
        <button type="button" class="close" id="rota-close" aria-label="${escapeHtml(t.close)}">&times;</button>
      </div>
      <div class="tabs" role="tablist">
        <button type="button" role="tab" aria-selected="${activeTab === 'feedback'}" class="tab ${
          activeTab === 'feedback' ? 'active' : ''
        }" data-tab="feedback">${escapeHtml(t.feedbackTab)}</button>
        <button type="button" role="tab" aria-selected="${activeTab === 'changelog'}" class="tab ${
          activeTab === 'changelog' ? 'active' : ''
        }" data-tab="changelog">${escapeHtml(t.changelogTab)}</button>
      </div>
      <div class="body">${activeTab === 'feedback' ? feedbackHtml : changelogHtml}</div>
      <div class="foot"><a href="${escapeHtml(apiBase)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
        t.poweredBy,
      )}</a></div>
    </div>
    <button type="button" class="launcher" id="rota-launch" aria-expanded="${isOpen}">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      <span>${escapeHtml(t.launcher)}</span>
    </button>`;

    const launchBtn = shadow.getElementById('rota-launch');
    const closeBtn = shadow.getElementById('rota-close');
    launchBtn?.addEventListener('click', () => {
      isOpen = !isOpen;
      statusMsg = null;
      if (isOpen && !loaded) void fetchBootstrap();
      render();
      if (isOpen) shadow.getElementById('rota-t')?.focus();
    });
    closeBtn?.addEventListener('click', () => {
      isOpen = false;
      statusMsg = null;
      render();
      (shadow.getElementById('rota-launch') as HTMLElement | null)?.focus();
    });

    shadow.querySelectorAll('[data-tab]').forEach((el) => {
      el.addEventListener('click', () => {
        activeTab = el.getAttribute('data-tab') === 'changelog' ? 'changelog' : 'feedback';
        statusMsg = null;
        render();
      });
    });

    const form = shadow.getElementById('rota-fb-form') as HTMLFormElement | null;
    form?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const submitBtn = shadow.getElementById('rota-submit') as HTMLButtonElement | null;
      const msgEl = shadow.getElementById('rota-msg');
      const fd = new FormData(form);
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = t.submitting;
      }
      try {
        const res = await fetch(`${apiBase}/api/v1/widget/feedback`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            projectKey,
            title: String(fd.get('title') || '').trim(),
            description: String(fd.get('description') || '').trim(),
            category: String(fd.get('category') || 'feature'),
            authorEmail: String(fd.get('email') || '').trim() || undefined,
          }),
        });
        if (!res.ok) throw new Error('Request failed');
        form.reset();
        statusMsg = { kind: 'ok', text: t.success };
        if (msgEl) msgEl.innerHTML = `<p class="msg ok">${escapeHtml(t.success)}</p>`;
      } catch {
        statusMsg = { kind: 'err', text: t.error };
        if (msgEl) msgEl.innerHTML = `<p class="msg err">${escapeHtml(t.error)}</p>`;
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = t.submit;
        }
      }
    });
  }

  async function fetchBootstrap() {
    try {
      const res = await fetch(
        `${apiBase}/api/v1/widget/bootstrap?projectKey=${encodeURIComponent(projectKey!)}`,
      );
      if (!res.ok) return;
      const data = (await res.json()) as BootstrapResponse;
      loaded = true;
      const prevLang = lang;
      if (data.project) {
        projectTitle = data.project.name;
        const cfg = data.project.widget_config;
        if (!langAttr && cfg?.defaultLang) lang = resolveWidgetLang(cfg.defaultLang);
        if (!posAttr && cfg?.position) position = cfg.position;
        if (!accentAttr && cfg?.accentColor) accent = sanitizeHex(cfg.accentColor, accent);
        if (!themeAttr && cfg?.theme) {
          dark =
            cfg.theme === 'dark' ||
            (cfg.theme === 'auto' &&
              window.matchMedia?.('(prefers-color-scheme: dark)').matches);
        }
      }
      if (Array.isArray(data.changelog)) changelog = data.changelog;
      // Preserve in-progress feedback inputs unless language itself changed
      if (isOpen && activeTab === 'feedback' && prevLang === lang) {
        const titleEl = shadow.querySelector('.title');
        if (titleEl) titleEl.textContent = projectTitle || WIDGET_DICT[lang].titleFallback;
        applyStyles();
      } else {
        const tVal = (shadow.getElementById('rota-t') as HTMLInputElement | null)?.value ?? '';
        const dVal = (shadow.getElementById('rota-d') as HTMLTextAreaElement | null)?.value ?? '';
        const cVal = (shadow.getElementById('rota-c') as HTMLSelectElement | null)?.value ?? '';
        const eVal = (shadow.getElementById('rota-e') as HTMLInputElement | null)?.value ?? '';
        render();
        const tEl = shadow.getElementById('rota-t') as HTMLInputElement | null;
        const dEl = shadow.getElementById('rota-d') as HTMLTextAreaElement | null;
        const cEl = shadow.getElementById('rota-c') as HTMLSelectElement | null;
        const eEl = shadow.getElementById('rota-e') as HTMLInputElement | null;
        if (tVal && tEl) tEl.value = tVal;
        if (dVal && dEl) dEl.value = dVal;
        if (cVal && cEl) cEl.value = cVal;
        if (eVal && eEl) eEl.value = eVal;
      }
    } catch {
      // silent fallback keeps launcher functional
    }
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape' && isOpen) {
      isOpen = false;
      render();
      (shadow.getElementById('rota-launch') as HTMLElement | null)?.focus();
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.__ROTA_WIDGET_UNMOUNT__ = () => {
    window.removeEventListener('keydown', onKeyDown);
    host.remove();
  };

  render();
  void fetchBootstrap();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount, { once: true });
} else {
  mount();
}
