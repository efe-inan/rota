"use strict";(()=>{var I={en:{launcher:"Feedback",titleFallback:"Product Updates",changelogTab:"Updates",feedbackTab:"Feedback",emptyChangelog:"No releases published yet.",titleLabel:"Title",titlePlaceholder:"What should we improve?",descLabel:"Details",descPlaceholder:"Share context or steps to reproduce...",categoryLabel:"Category",catFeature:"Feature",catBug:"Bug",catImprovement:"Improvement",emailLabel:"Email (optional)",emailPlaceholder:"you@company.com",submit:"Send feedback",submitting:"Sending...",success:"Thanks! Your feedback was received.",error:"Could not send feedback. Please try again.",close:"Close",poweredBy:"Powered by Rota",labelNew:"New",labelImproved:"Improved",labelFixed:"Fixed"},tr:{launcher:"Geri Bildirim",titleFallback:"\xDCr\xFCn G\xFCncellemeleri",changelogTab:"Yenilikler",feedbackTab:"Geri Bildirim",emptyChangelog:"Hen\xFCz yay\u0131nlanm\u0131\u015F s\xFCr\xFCm yok.",titleLabel:"Ba\u015Fl\u0131k",titlePlaceholder:"Neyi geli\u015Ftirmeliyiz?",descLabel:"Detaylar",descPlaceholder:"Ba\u011Flam\u0131 veya ad\u0131mlar\u0131 payla\u015F...",categoryLabel:"Kategori",catFeature:"\xD6zellik",catBug:"Hata",catImprovement:"\u0130yile\u015Ftirme",emailLabel:"E-posta (opsiyonel)",emailPlaceholder:"sen@sirket.com",submit:"G\xF6nder",submitting:"G\xF6nderiliyor...",success:"Te\u015Fekk\xFCrler! Geri bildirimin iletildi.",error:"G\xF6nderilemedi. L\xFCtfen tekrar dene.",close:"Kapat",poweredBy:"Rota ile g\xFC\xE7lendirildi",labelNew:"Yeni",labelImproved:"\u0130yile\u015Ftirildi",labelFixed:"D\xFCzeltildi"}};function _(t){return t==="tr"?"tr":t==="en"?"en":typeof navigator<"u"&&navigator.language.toLowerCase().startsWith("tr")?"tr":"en"}function P(t,l,a){let v=l==="bottom-left"?"left:20px;right:auto;":"right:20px;left:auto;",k=l==="bottom-left"?"left:0;":"right:0;",g=a?"#18181b":"#ffffff",f=a?"#27272a":"#f4f3ef",r=a?"#fafafa":"#111113",s=a?"#a1a1aa":"#52525b",d=a?"#3f3f46":"#e4e4e7";return`:host{all:initial;position:fixed;bottom:20px;${v}z-index:2147483640;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.45;color:${r};-webkit-font-smoothing:antialiased}
*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
.wrap{position:relative;display:flex;flex-direction:column;align-items:${l==="bottom-left"?"flex-start":"flex-end"}}
.launcher{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border:1px solid rgba(255,255,255,.15);border-radius:9999px;background:${t};color:#ffffff;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 8px 24px rgba(17,17,19,.18);transition:transform .12s ease,opacity .12s ease}
.launcher:hover{transform:translateY(-1px);opacity:.95}
.launcher:focus-visible,.close:focus-visible,.tab:focus-visible,.submit:focus-visible,.field:focus-visible{outline:2px solid ${t};outline-offset:2px}
.panel{position:absolute;bottom:54px;${k}width:348px;max-width:calc(100vw - 32px);max-height:min(520px,calc(100vh - 100px));display:flex;flex-direction:column;overflow:hidden;border:1px solid ${d};border-radius:14px;background:${g};color:${r};box-shadow:0 20px 50px rgba(17,17,19,.22)}
.panel[hidden]{display:none}
.head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px;border-bottom:1px solid ${d};background:${g}}
.title{margin:0;font-size:14px;font-weight:700;color:${r}}
.close{border:0;background:transparent;color:${s};width:28px;height:28px;border-radius:6px;cursor:pointer;font-size:18px;line-height:1;display:flex;align-items:center;justify-content:center}
.close:hover{background:${f};color:${r}}
.tabs{display:flex;gap:16px;padding:0 16px;border-bottom:1px solid ${d};background:${g}}
.tab{border:0;border-bottom:2px solid transparent;background:transparent;color:${s};padding:10px 2px 8px;font-size:12px;font-weight:600;cursor:pointer}
.tab.active{color:${r};border-bottom-color:${t}}
.body{padding:14px 16px;overflow-y:auto;flex:1;background:${g}}
.list{display:flex;flex-direction:column;gap:10px;margin:0;padding:0;list-style:none}
.item{border:1px solid ${d};border-radius:10px;padding:10px 12px;background:${f}}
.item-meta{display:flex;align-items:center;gap:6px;margin-bottom:4px}
.badge{display:inline-block;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;background:${t};color:#ffffff}
.ver{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;color:${s}}
.item-title{margin:0;font-size:13px;font-weight:600;color:${r}}
.empty{margin:24px 0;text-align:center;font-size:12px;color:${s}}
.form{display:flex;flex-direction:column;gap:10px}
.label{display:block;margin-bottom:4px;font-size:11px;font-weight:600;color:${s}}
.field{width:100%;border:1px solid ${d};border-radius:8px;background:${a?"#09090b":"#ffffff"};color:${r};padding:8px 10px;font-size:13px;line-height:1.4}
textarea.field{min-height:76px;resize:vertical}
.submit{width:100%;border:0;border-radius:8px;background:${t};color:#ffffff;padding:10px 12px;font-size:13px;font-weight:600;cursor:pointer}
.submit:disabled{opacity:.6;cursor:not-allowed}
.msg{margin:0;padding:8px 10px;border-radius:8px;font-size:12px}
.msg.ok{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}
.msg.err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}
.foot{padding:8px 16px;border-top:1px solid ${d};background:${f};text-align:center;font-size:11px;color:${s}}
.foot a{color:${s};text-decoration:none;font-weight:500}`}function o(t){return t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}var N=typeof document<"u"&&document.currentScript instanceof HTMLScriptElement?document.currentScript:null;function U(){if(N)return N;if(document.currentScript instanceof HTMLScriptElement)return document.currentScript;let t=document.querySelectorAll("script[data-project-key]");return t[t.length-1]??null}function W(t,l){return t&&/^#[0-9a-fA-F]{6}$/.test(t)?t:l}function H(){let t=U(),l=t?.getAttribute("data-project-key");if(!l)return;typeof window.__ROTA_WIDGET_UNMOUNT__=="function"&&window.__ROTA_WIDGET_UNMOUNT__();let a=t?.getAttribute("data-api-base")||"";if(!a&&t?.src)try{a=new URL(t.src).origin}catch{a=window.location.origin}a||(a=window.location.origin);let v=t?.getAttribute("data-lang"),k=t?.getAttribute("data-position"),g=t?.getAttribute("data-accent"),f=t?.getAttribute("data-theme"),r=_(v),s=k==="bottom-left"?"bottom-left":"bottom-right",d=W(g,"#1d4ed8"),T=f==="dark"||f==="auto"&&window.matchMedia?.("(prefers-color-scheme: dark)").matches,x=document.createElement("div");x.id="rota-widget-root",x.setAttribute("data-rota-widget","true");let c=x.attachShadow({mode:"open"});document.body.appendChild(x);let p=!1,b="feedback",w="",E=[],C=!1,y=null,F=document.createElement("style"),B=document.createElement("div");B.className="wrap",c.append(F,B);function M(){F.textContent=P(d,s,T)}function m(){let e=I[r];M();let u=n=>n==="improved"?e.labelImproved:n==="fixed"?e.labelFixed:e.labelNew,i=E.length===0?`<p class="empty">${o(e.emptyChangelog)}</p>`:`<ul class="list">${E.map(n=>`<li class="item"><div class="item-meta"><span class="badge">${o(u(n.label))}</span>${n.version?`<span class="ver">${o(n.version)}</span>`:""}</div><p class="item-title">${o(n.title)}</p></li>`).join("")}</ul>`,R=`<form class="form" id="rota-fb-form">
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
      <div id="rota-msg">${y?`<p class="msg ${y.kind}">${o(y.text)}</p>`:""}</div>
      <button type="submit" class="submit" id="rota-submit">${o(e.submit)}</button>
    </form>`;B.innerHTML=`<div class="panel" role="dialog" aria-label="${o(w||e.titleFallback)}" ${p?"":"hidden"}>
      <div class="head">
        <p class="title">${o(w||e.titleFallback)}</p>
        <button type="button" class="close" id="rota-close" aria-label="${o(e.close)}">&times;</button>
      </div>
      <div class="tabs" role="tablist">
        <button type="button" role="tab" aria-selected="${b==="feedback"}" class="tab ${b==="feedback"?"active":""}" data-tab="feedback">${o(e.feedbackTab)}</button>
        <button type="button" role="tab" aria-selected="${b==="changelog"}" class="tab ${b==="changelog"?"active":""}" data-tab="changelog">${o(e.changelogTab)}</button>
      </div>
      <div class="body">${b==="feedback"?R:i}</div>
      <div class="foot"><a href="${o(a)}" target="_blank" rel="noopener noreferrer">${o(e.poweredBy)}</a></div>
    </div>
    <button type="button" class="launcher" id="rota-launch" aria-expanded="${p}">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      <span>${o(e.launcher)}</span>
    </button>`;let j=c.getElementById("rota-launch"),D=c.getElementById("rota-close");j?.addEventListener("click",()=>{p=!p,p&&!C&&z(),m(),p&&c.getElementById("rota-t")?.focus()}),D?.addEventListener("click",()=>{p=!1,m(),c.getElementById("rota-launch")?.focus()}),c.querySelectorAll("[data-tab]").forEach(n=>{n.addEventListener("click",()=>{b=n.getAttribute("data-tab")==="changelog"?"changelog":"feedback",m()})});let S=c.getElementById("rota-fb-form");S?.addEventListener("submit",async n=>{n.preventDefault();let h=c.getElementById("rota-submit"),$=c.getElementById("rota-msg"),L=new FormData(S);h&&(h.disabled=!0,h.textContent=e.submitting);try{if(!(await fetch(`${a}/api/v1/widget/feedback`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({projectKey:l,title:String(L.get("title")||"").trim(),description:String(L.get("description")||"").trim(),category:String(L.get("category")||"feature"),authorEmail:String(L.get("email")||"").trim()||void 0})})).ok)throw new Error("Request failed");S.reset(),y={kind:"ok",text:e.success},$&&($.innerHTML=`<p class="msg ok">${o(e.success)}</p>`)}catch{y={kind:"err",text:e.error},$&&($.innerHTML=`<p class="msg err">${o(e.error)}</p>`)}finally{h&&(h.disabled=!1,h.textContent=e.submit)}})}async function z(){try{let e=await fetch(`${a}/api/v1/widget/bootstrap?projectKey=${encodeURIComponent(l)}`);if(!e.ok)return;let u=await e.json();if(C=!0,u.project){w=u.project.name;let i=u.project.widget_config;!v&&i?.defaultLang&&(r=_(i.defaultLang)),!k&&i?.position&&(s=i.position),!g&&i?.accentColor&&(d=W(i.accentColor,d)),!f&&i?.theme&&(T=i.theme==="dark"||i.theme==="auto"&&window.matchMedia?.("(prefers-color-scheme: dark)").matches)}if(Array.isArray(u.changelog)&&(E=u.changelog),p&&b==="feedback"){let i=c.querySelector(".title");i&&(i.textContent=w||I[r].titleFallback),M()}else m()}catch{}}function A(e){e.key==="Escape"&&p&&(p=!1,m())}window.addEventListener("keydown",A),window.__ROTA_WIDGET_UNMOUNT__=()=>{window.removeEventListener("keydown",A),x.remove()},m(),z()}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",H,{once:!0}):H();})();
