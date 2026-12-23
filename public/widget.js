"use strict";(()=>{var z={en:{launcher:"Feedback",titleFallback:"Product Updates",changelogTab:"Updates",feedbackTab:"Feedback",emptyChangelog:"No releases published yet.",titleLabel:"Title",titlePlaceholder:"What should we improve?",descLabel:"Details",descPlaceholder:"Share context or steps to reproduce...",categoryLabel:"Category",catFeature:"Feature",catBug:"Bug",catImprovement:"Improvement",emailLabel:"Email (optional)",emailPlaceholder:"you@company.com",submit:"Send feedback",submitting:"Sending...",success:"Thanks! Your feedback was received.",error:"Could not send feedback. Please try again.",close:"Close",poweredBy:"Powered by Rota",labelNew:"New",labelImproved:"Improved",labelFixed:"Fixed"},tr:{launcher:"Geri Bildirim",titleFallback:"\xDCr\xFCn G\xFCncellemeleri",changelogTab:"Yenilikler",feedbackTab:"Geri Bildirim",emptyChangelog:"Hen\xFCz yay\u0131nlanm\u0131\u015F s\xFCr\xFCm yok.",titleLabel:"Ba\u015Fl\u0131k",titlePlaceholder:"Neyi geli\u015Ftirmeliyiz?",descLabel:"Detaylar",descPlaceholder:"Ba\u011Flam\u0131 veya ad\u0131mlar\u0131 payla\u015F...",categoryLabel:"Kategori",catFeature:"\xD6zellik",catBug:"Hata",catImprovement:"\u0130yile\u015Ftirme",emailLabel:"E-posta (opsiyonel)",emailPlaceholder:"sen@sirket.com",submit:"G\xF6nder",submitting:"G\xF6nderiliyor...",success:"Te\u015Fekk\xFCrler! Geri bildirimin iletildi.",error:"G\xF6nderilemedi. L\xFCtfen tekrar dene.",close:"Kapat",poweredBy:"Rota ile g\xFC\xE7lendirildi",labelNew:"Yeni",labelImproved:"\u0130yile\u015Ftirildi",labelFixed:"D\xFCzeltildi"}};function _(t){return t==="tr"?"tr":t==="en"?"en":typeof navigator<"u"&&navigator.language.toLowerCase().startsWith("tr")?"tr":"en"}function A(t,r,a){let y=r==="bottom-left"?"left:20px;right:auto;":"right:20px;left:auto;",v=r==="bottom-left"?"left:0;":"right:0;",g=a?"#18181b":"#ffffff",b=a?"#27272a":"#f4f3ef",l=a?"#fafafa":"#111113",s=a?"#a1a1aa":"#52525b",d=a?"#3f3f46":"#e4e4e7";return`:host{all:initial;position:fixed;bottom:20px;${y}z-index:2147483640;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.45;color:${l};-webkit-font-smoothing:antialiased}
*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
.wrap{position:relative;display:flex;flex-direction:column;align-items:${r==="bottom-left"?"flex-start":"flex-end"}}
.launcher{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border:1px solid rgba(255,255,255,.15);border-radius:9999px;background:${t};color:#ffffff;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 8px 24px rgba(17,17,19,.18);transition:transform .12s ease,opacity .12s ease}
.launcher:hover{transform:translateY(-1px);opacity:.95}
.launcher:focus-visible,.close:focus-visible,.tab:focus-visible,.submit:focus-visible,.field:focus-visible{outline:2px solid ${t};outline-offset:2px}
.panel{position:absolute;bottom:54px;${v}width:348px;max-width:calc(100vw - 32px);max-height:min(520px,calc(100vh - 100px));display:flex;flex-direction:column;overflow:hidden;border:1px solid ${d};border-radius:14px;background:${g};color:${l};box-shadow:0 20px 50px rgba(17,17,19,.22)}
.panel[hidden]{display:none}
.head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px;border-bottom:1px solid ${d};background:${g}}
.title{margin:0;font-size:14px;font-weight:700;color:${l}}
.close{border:0;background:transparent;color:${s};width:28px;height:28px;border-radius:6px;cursor:pointer;font-size:18px;line-height:1;display:flex;align-items:center;justify-content:center}
.close:hover{background:${b};color:${l}}
.tabs{display:flex;gap:16px;padding:0 16px;border-bottom:1px solid ${d};background:${g}}
.tab{border:0;border-bottom:2px solid transparent;background:transparent;color:${s};padding:10px 2px 8px;font-size:12px;font-weight:600;cursor:pointer}
.tab.active{color:${l};border-bottom-color:${t}}
.body{padding:14px 16px;overflow-y:auto;flex:1;background:${g}}
.list{display:flex;flex-direction:column;gap:10px;margin:0;padding:0;list-style:none}
.item{border:1px solid ${d};border-radius:10px;padding:10px 12px;background:${b}}
.item-meta{display:flex;align-items:center;gap:6px;margin-bottom:4px}
.badge{display:inline-block;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;background:${t};color:#ffffff}
.ver{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;color:${s}}
.item-title{margin:0;font-size:13px;font-weight:600;color:${l}}
.empty{margin:24px 0;text-align:center;font-size:12px;color:${s}}
.form{display:flex;flex-direction:column;gap:10px}
.label{display:block;margin-bottom:4px;font-size:11px;font-weight:600;color:${s}}
.field{width:100%;border:1px solid ${d};border-radius:8px;background:${a?"#09090b":"#ffffff"};color:${l};padding:8px 10px;font-size:13px;line-height:1.4}
textarea.field{min-height:76px;resize:vertical}
.submit{width:100%;border:0;border-radius:8px;background:${t};color:#ffffff;padding:10px 12px;font-size:13px;font-weight:600;cursor:pointer}
.submit:disabled{opacity:.6;cursor:not-allowed}
.msg{margin:0;padding:8px 10px;border-radius:8px;font-size:12px}
.msg.ok{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}
.msg.err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}
.foot{padding:8px 16px;border-top:1px solid ${d};background:${b};text-align:center;font-size:11px;color:${s}}
.foot a{color:${s};text-decoration:none;font-weight:500}`}function o(t){return t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}function D(){if(document.currentScript instanceof HTMLScriptElement)return document.currentScript;let t=document.querySelectorAll("script[data-project-key]");return t[t.length-1]??null}function M(t,r){return t&&/^#[0-9a-fA-F]{6}$/.test(t)?t:r}function P(){let t=D(),r=t?.getAttribute("data-project-key");if(!r)return;typeof window.__ROTA_WIDGET_UNMOUNT__=="function"&&window.__ROTA_WIDGET_UNMOUNT__();let a=t?.getAttribute("data-api-base")||"";if(!a&&t?.src)try{a=new URL(t.src).origin}catch{a=window.location.origin}a||(a=window.location.origin);let y=t?.getAttribute("data-lang"),v=t?.getAttribute("data-position"),g=t?.getAttribute("data-accent"),b=t?.getAttribute("data-theme"),l=_(y),s=v==="bottom-left"?"bottom-left":"bottom-right",d=M(g,"#1d4ed8"),k=b==="dark"||b==="auto"&&window.matchMedia?.("(prefers-color-scheme: dark)").matches,x=document.createElement("div");x.id="rota-widget-root",x.setAttribute("data-rota-widget","true");let c=x.attachShadow({mode:"open"});document.body.appendChild(x);let p=!1,m="feedback",L="",T=[],I=!1,S=document.createElement("style"),E=document.createElement("div");E.className="wrap",c.append(S,E);function W(){S.textContent=A(d,s,k)}function u(){let e=z[l];W();let f=i=>i==="improved"?e.labelImproved:i==="fixed"?e.labelFixed:e.labelNew,n=T.length===0?`<p class="empty">${o(e.emptyChangelog)}</p>`:`<ul class="list">${T.map(i=>`<li class="item"><div class="item-meta"><span class="badge">${o(f(i.label))}</span>${i.version?`<span class="ver">${o(i.version)}</span>`:""}</div><p class="item-title">${o(i.title)}</p></li>`).join("")}</ul>`,N=`<form class="form" id="rota-fb-form">
      <div><label class="label" for="rota-t">${o(e.titleLabel)}</label>
      <input id="rota-t" class="field" name="title" required minlength="3" maxlength="160" placeholder="${o(e.titlePlaceholder)}" /></div>
      <div><label class="label" for="rota-d">${o(e.descLabel)}</label>
      <textarea id="rota-d" class="field" name="description" maxlength="4000" placeholder="${o(e.descPlaceholder)}"></textarea></div>
      <div><label class="label" for="rota-c">${o(e.categoryLabel)}</label>
      <select id="rota-c" class="field" name="category">
        <option value="feature">${o(e.catFeature)}</option>
        <option value="bug">${o(e.catBug)}</option>
        <option value="improvement">${o(e.catImprovement)}</option>
      </select></div>
      <div><label class="label" for="rota-e">${o(e.emailLabel)}</label>
      <input id="rota-e" class="field" name="email" type="email" maxlength="160" placeholder="${o(e.emailPlaceholder)}" /></div>
      <div id="rota-msg"></div>
      <button type="submit" class="submit" id="rota-submit">${o(e.submit)}</button>
    </form>`;E.innerHTML=`<div class="panel" role="dialog" aria-label="${o(L||e.titleFallback)}" ${p?"":"hidden"}>
      <div class="head">
        <p class="title">${o(L||e.titleFallback)}</p>
        <button type="button" class="close" id="rota-close" aria-label="${o(e.close)}">&times;</button>
      </div>
      <div class="tabs" role="tablist">
        <button type="button" role="tab" aria-selected="${m==="feedback"}" class="tab ${m==="feedback"?"active":""}" data-tab="feedback">${o(e.feedbackTab)}</button>
        <button type="button" role="tab" aria-selected="${m==="changelog"}" class="tab ${m==="changelog"?"active":""}" data-tab="changelog">${o(e.changelogTab)}</button>
      </div>
      <div class="body">${m==="feedback"?N:n}</div>
      <div class="foot"><a href="${o(a)}" target="_blank" rel="noopener noreferrer">${o(e.poweredBy)}</a></div>
    </div>
    <button type="button" class="launcher" id="rota-launch" aria-expanded="${p}">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      <span>${o(e.launcher)}</span>
    </button>`;let H=c.getElementById("rota-launch"),j=c.getElementById("rota-close");H?.addEventListener("click",()=>{p=!p,p&&!I&&C(),u(),p&&c.getElementById("rota-t")?.focus()}),j?.addEventListener("click",()=>{p=!1,u(),c.getElementById("rota-launch")?.focus()}),c.querySelectorAll("[data-tab]").forEach(i=>{i.addEventListener("click",()=>{m=i.getAttribute("data-tab")==="changelog"?"changelog":"feedback",u()})});let B=c.getElementById("rota-fb-form");B?.addEventListener("submit",async i=>{i.preventDefault();let h=c.getElementById("rota-submit"),w=c.getElementById("rota-msg"),$=new FormData(B);h&&(h.disabled=!0,h.textContent=e.submitting);try{if(!(await fetch(`${a}/api/v1/widget/feedback`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({projectKey:r,title:String($.get("title")||"").trim(),description:String($.get("description")||"").trim(),category:String($.get("category")||"feature"),authorEmail:String($.get("email")||"").trim()||void 0})})).ok)throw new Error("Request failed");B.reset(),w&&(w.innerHTML=`<p class="msg ok">${o(e.success)}</p>`)}catch{w&&(w.innerHTML=`<p class="msg err">${o(e.error)}</p>`)}finally{h&&(h.disabled=!1,h.textContent=e.submit)}})}async function C(){try{let e=await fetch(`${a}/api/v1/widget/bootstrap?projectKey=${encodeURIComponent(r)}`);if(!e.ok)return;let f=await e.json();if(I=!0,f.project){L=f.project.name;let n=f.project.widget_config;!y&&n?.defaultLang&&(l=_(n.defaultLang)),!v&&n?.position&&(s=n.position),!g&&n?.accentColor&&(d=M(n.accentColor,d)),!b&&n?.theme&&(k=n.theme==="dark"||n.theme==="auto"&&window.matchMedia?.("(prefers-color-scheme: dark)").matches)}Array.isArray(f.changelog)&&(T=f.changelog),u()}catch{}}function F(e){e.key==="Escape"&&p&&(p=!1,u())}window.addEventListener("keydown",F),window.__ROTA_WIDGET_UNMOUNT__=()=>{window.removeEventListener("keydown",F),x.remove()},u(),C()}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",P,{once:!0}):P();})();
