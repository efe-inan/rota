"use strict";(()=>{var M={en:{launcher:"Feedback",titleFallback:"Product Updates",changelogTab:"Updates",feedbackTab:"Feedback",emptyChangelog:"No releases published yet.",titleLabel:"Title",titlePlaceholder:"What should we improve?",descLabel:"Details",descPlaceholder:"Share context or steps to reproduce...",categoryLabel:"Category",catFeature:"Feature",catBug:"Bug",catImprovement:"Improvement",catIntegration:"Integration",emailLabel:"Email (optional)",emailPlaceholder:"you@company.com",submit:"Send feedback",submitting:"Sending...",success:"Thanks! Your feedback was received.",error:"Could not send feedback. Please try again.",close:"Close",poweredBy:"Powered by Rota",labelNew:"New",labelImproved:"Improved",labelFixed:"Fixed"},tr:{launcher:"Geri Bildirim",titleFallback:"\xDCr\xFCn G\xFCncellemeleri",changelogTab:"Yenilikler",feedbackTab:"Geri Bildirim",emptyChangelog:"Hen\xFCz yay\u0131nlanm\u0131\u015F s\xFCr\xFCm yok.",titleLabel:"Ba\u015Fl\u0131k",titlePlaceholder:"Neyi geli\u015Ftirmeliyiz?",descLabel:"Detaylar",descPlaceholder:"Ba\u011Flam\u0131 veya ad\u0131mlar\u0131 payla\u015F...",categoryLabel:"Kategori",catFeature:"\xD6zellik",catBug:"Hata",catImprovement:"\u0130yile\u015Ftirme",catIntegration:"Entegrasyon",emailLabel:"E-posta (opsiyonel)",emailPlaceholder:"sen@sirket.com",submit:"G\xF6nder",submitting:"G\xF6nderiliyor...",success:"Te\u015Fekk\xFCrler! Geri bildirimin iletildi.",error:"G\xF6nderilemedi. L\xFCtfen tekrar dene.",close:"Kapat",poweredBy:"Rota ile g\xFC\xE7lendirildi",labelNew:"Yeni",labelImproved:"\u0130yile\u015Ftirildi",labelFixed:"D\xFCzeltildi"}};function C(o){return o==="tr"?"tr":o==="en"?"en":typeof navigator<"u"&&navigator.language.toLowerCase().startsWith("tr")?"tr":"en"}function N(o,s,i){let v=s==="bottom-left"?"left:20px;right:auto;":"right:20px;left:auto;",k=s==="bottom-left"?"left:0;":"right:0;",p=i?"#18181b":"#ffffff",f=i?"#27272a":"#f4f3ef",r=i?"#fafafa":"#111113",d=i?"#a1a1aa":"#52525b",c=i?"#3f3f46":"#e4e4e7";return`:host{all:initial;position:fixed;bottom:20px;${v}z-index:2147483640;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.45;color:${r};-webkit-font-smoothing:antialiased}
*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
.wrap{position:relative;display:flex;flex-direction:column;align-items:${s==="bottom-left"?"flex-start":"flex-end"}}
.launcher{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border:1px solid rgba(255,255,255,.15);border-radius:9999px;background:${o};color:#ffffff;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 8px 24px rgba(17,17,19,.18);transition:transform .12s ease,opacity .12s ease}
.launcher:hover{transform:translateY(-1px);opacity:.95}
.launcher:focus-visible,.close:focus-visible,.tab:focus-visible,.submit:focus-visible,.field:focus-visible{outline:2px solid ${o};outline-offset:2px}
.panel{position:absolute;bottom:54px;${k}width:348px;max-width:calc(100vw - 32px);max-height:min(520px,calc(100vh - 100px));display:flex;flex-direction:column;overflow:hidden;border:1px solid ${c};border-radius:14px;background:${p};color:${r};box-shadow:0 20px 50px rgba(17,17,19,.22)}
.panel[hidden]{display:none}
.head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px;border-bottom:1px solid ${c};background:${p}}
.title{margin:0;font-size:14px;font-weight:700;color:${r}}
.close{border:0;background:transparent;color:${d};width:28px;height:28px;border-radius:6px;cursor:pointer;font-size:18px;line-height:1;display:flex;align-items:center;justify-content:center}
.close:hover{background:${f};color:${r}}
.tabs{display:flex;gap:16px;padding:0 16px;border-bottom:1px solid ${c};background:${p}}
.tab{border:0;border-bottom:2px solid transparent;background:transparent;color:${d};padding:10px 2px 8px;font-size:12px;font-weight:600;cursor:pointer}
.tab.active{color:${r};border-bottom-color:${o}}
.body{padding:14px 16px;overflow-y:auto;flex:1;background:${p}}
.list{display:flex;flex-direction:column;gap:10px;margin:0;padding:0;list-style:none}
.item{border:1px solid ${c};border-radius:10px;padding:10px 12px;background:${f}}
.item-meta{display:flex;align-items:center;gap:6px;margin-bottom:4px}
.badge{display:inline-block;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;background:${o};color:#ffffff}
.ver{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;color:${d}}
.item-title{margin:0;font-size:13px;font-weight:600;color:${r}}
.empty{margin:24px 0;text-align:center;font-size:12px;color:${d}}
.form{display:flex;flex-direction:column;gap:10px}
.label{display:block;margin-bottom:4px;font-size:11px;font-weight:600;color:${d}}
.field{width:100%;border:1px solid ${c};border-radius:8px;background:${i?"#09090b":"#ffffff"};color:${r};padding:8px 10px;font-size:13px;line-height:1.4}
textarea.field{min-height:76px;resize:vertical}
.submit{width:100%;border:0;border-radius:8px;background:${o};color:#ffffff;padding:10px 12px;font-size:13px;font-weight:600;cursor:pointer}
.submit:disabled{opacity:.6;cursor:not-allowed}
.msg{margin:0;padding:8px 10px;border-radius:8px;font-size:12px}
.msg.ok{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}
.msg.err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}
.foot{padding:8px 16px;border-top:1px solid ${c};background:${f};text-align:center;font-size:11px;color:${d}}
.foot a{color:${d};text-decoration:none;font-weight:500}`}function t(o){return o.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}var W=typeof document<"u"&&document.currentScript instanceof HTMLScriptElement?document.currentScript:null;function U(){if(W)return W;if(document.currentScript instanceof HTMLScriptElement)return document.currentScript;let o=document.querySelectorAll("script[data-project-key]");return o[o.length-1]??null}function R(o,s){return o&&/^#[0-9a-fA-F]{6}$/.test(o)?o:s}function j(){let o=U(),s=o?.getAttribute("data-project-key");if(!s)return;typeof window.__ROTA_WIDGET_UNMOUNT__=="function"&&window.__ROTA_WIDGET_UNMOUNT__();let i=o?.getAttribute("data-api-base")||"";if(!i&&o?.src)try{i=new URL(o.src).origin}catch{i=window.location.origin}i||(i=window.location.origin);let v=o?.getAttribute("data-lang"),k=o?.getAttribute("data-position"),p=o?.getAttribute("data-accent"),f=o?.getAttribute("data-theme"),r=C(v),d=k==="bottom-left"?"bottom-left":"bottom-right",c=R(p,"#1d4ed8"),T=f==="dark"||f==="auto"&&window.matchMedia?.("(prefers-color-scheme: dark)").matches,x=document.createElement("div");x.id="rota-widget-root",x.setAttribute("data-rota-widget","true");let n=x.attachShadow({mode:"open"});document.body.appendChild(x);let g=!1,b="feedback",w="",I=[],A=!1,y=null,F=document.createElement("style"),B=document.createElement("div");B.className="wrap",n.append(F,B);function z(){F.textContent=N(c,d,T)}function m(){let e=M[r];z();let u=l=>l==="improved"?e.labelImproved:l==="fixed"?e.labelFixed:e.labelNew,S=I.length===0?`<p class="empty">${t(e.emptyChangelog)}</p>`:`<ul class="list">${I.map(l=>`<li class="item"><div class="item-meta"><span class="badge">${t(u(l.label))}</span>${l.version?`<span class="ver">${t(l.version)}</span>`:""}</div><p class="item-title">${t(l.title)}</p></li>`).join("")}</ul>`,a=`<form class="form" id="rota-fb-form">
      <div><label class="label" for="rota-t">${t(e.titleLabel)}</label>
      <input id="rota-t" class="field" name="title" required minlength="3" maxlength="160" placeholder="${t(e.titlePlaceholder)}" /></div>
      <div><label class="label" for="rota-d">${t(e.descLabel)}</label>
      <textarea id="rota-d" class="field" name="description" maxlength="4000" placeholder="${t(e.descPlaceholder)}"></textarea></div>
      <div><label class="label" for="rota-c">${t(e.categoryLabel)}</label>
      <select id="rota-c" class="field" name="category">
        <option value="feature">${t(e.catFeature)}</option>
        <option value="bug">${t(e.catBug)}</option>
        <option value="improvement">${t(e.catImprovement)}</option>
        <option value="integration">${t(e.catIntegration)}</option>
      </select></div>
      <div><label class="label" for="rota-e">${t(e.emailLabel)}</label>
      <input id="rota-e" class="field" name="email" type="email" maxlength="160" placeholder="${t(e.emailPlaceholder)}" /></div>
      <div id="rota-msg" role="status" aria-live="polite">${y?`<p class="msg ${y.kind}">${t(y.text)}</p>`:""}</div>
      <button type="submit" class="submit" id="rota-submit">${t(e.submit)}</button>
    </form>`;B.innerHTML=`<div class="panel" role="dialog" aria-label="${t(w||e.titleFallback)}" ${g?"":"hidden"}>
      <div class="head">
        <p class="title">${t(w||e.titleFallback)}</p>
        <button type="button" class="close" id="rota-close" aria-label="${t(e.close)}">&times;</button>
      </div>
      <div class="tabs" role="tablist">
        <button type="button" role="tab" aria-selected="${b==="feedback"}" class="tab ${b==="feedback"?"active":""}" data-tab="feedback">${t(e.feedbackTab)}</button>
        <button type="button" role="tab" aria-selected="${b==="changelog"}" class="tab ${b==="changelog"?"active":""}" data-tab="changelog">${t(e.changelogTab)}</button>
      </div>
      <div class="body">${b==="feedback"?a:S}</div>
      <div class="foot"><a href="${t(i)}" target="_blank" rel="noopener noreferrer">${t(e.poweredBy)}</a></div>
    </div>
    <button type="button" class="launcher" id="rota-launch" aria-expanded="${g}">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      <span>${t(e.launcher)}</span>
    </button>`;let $=n.getElementById("rota-launch"),D=n.getElementById("rota-close");$?.addEventListener("click",()=>{g=!g,g&&!A&&H(),m(),g&&n.getElementById("rota-t")?.focus()}),D?.addEventListener("click",()=>{g=!1,m(),n.getElementById("rota-launch")?.focus()}),n.querySelectorAll("[data-tab]").forEach(l=>{l.addEventListener("click",()=>{b=l.getAttribute("data-tab")==="changelog"?"changelog":"feedback",m()})});let _=n.getElementById("rota-fb-form");_?.addEventListener("submit",async l=>{l.preventDefault();let h=n.getElementById("rota-submit"),E=n.getElementById("rota-msg"),L=new FormData(_);h&&(h.disabled=!0,h.textContent=e.submitting);try{if(!(await fetch(`${i}/api/v1/widget/feedback`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({projectKey:s,title:String(L.get("title")||"").trim(),description:String(L.get("description")||"").trim(),category:String(L.get("category")||"feature"),authorEmail:String(L.get("email")||"").trim()||void 0})})).ok)throw new Error("Request failed");_.reset(),y={kind:"ok",text:e.success},E&&(E.innerHTML=`<p class="msg ok">${t(e.success)}</p>`)}catch{y={kind:"err",text:e.error},E&&(E.innerHTML=`<p class="msg err">${t(e.error)}</p>`)}finally{h&&(h.disabled=!1,h.textContent=e.submit)}})}async function H(){try{let e=await fetch(`${i}/api/v1/widget/bootstrap?projectKey=${encodeURIComponent(s)}`);if(!e.ok)return;let u=await e.json();A=!0;let S=r;if(u.project){w=u.project.name;let a=u.project.widget_config;!v&&a?.defaultLang&&(r=C(a.defaultLang)),!k&&a?.position&&(d=a.position),!p&&a?.accentColor&&(c=R(a.accentColor,c)),!f&&a?.theme&&(T=a.theme==="dark"||a.theme==="auto"&&window.matchMedia?.("(prefers-color-scheme: dark)").matches)}if(Array.isArray(u.changelog)&&(I=u.changelog),g&&b==="feedback"&&S===r){let a=n.querySelector(".title");a&&(a.textContent=w||M[r].titleFallback),z()}else{let a=n.getElementById("rota-t")?.value??"",$=n.getElementById("rota-d")?.value??"";m(),a&&(n.getElementById("rota-t").value=a),$&&(n.getElementById("rota-d").value=$)}}catch{}}function P(e){e.key==="Escape"&&g&&(g=!1,m(),n.getElementById("rota-launch")?.focus())}window.addEventListener("keydown",P),window.__ROTA_WIDGET_UNMOUNT__=()=>{window.removeEventListener("keydown",P),x.remove()},m(),H()}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",j,{once:!0}):j();})();
