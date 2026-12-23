"use strict";(()=>{var C={en:{launcher:"Feedback",titleFallback:"Product Updates",changelogTab:"Updates",feedbackTab:"Feedback",emptyChangelog:"No releases published yet.",titleLabel:"Title",titlePlaceholder:"What should we improve?",descLabel:"Details",descPlaceholder:"Share context or steps to reproduce...",categoryLabel:"Category",catFeature:"Feature",catBug:"Bug",catImprovement:"Improvement",catIntegration:"Integration",emailLabel:"Email (optional)",emailPlaceholder:"you@company.com",submit:"Send feedback",submitting:"Sending...",success:"Thanks! Your feedback was received.",error:"Could not send feedback. Please try again.",close:"Close",poweredBy:"Powered by Rota",labelNew:"New",labelImproved:"Improved",labelFixed:"Fixed"},tr:{launcher:"Geri Bildirim",titleFallback:"\xDCr\xFCn G\xFCncellemeleri",changelogTab:"Yenilikler",feedbackTab:"Geri Bildirim",emptyChangelog:"Hen\xFCz yay\u0131nlanm\u0131\u015F s\xFCr\xFCm yok.",titleLabel:"Ba\u015Fl\u0131k",titlePlaceholder:"Neyi geli\u015Ftirmeliyiz?",descLabel:"Detaylar",descPlaceholder:"Ba\u011Flam\u0131 veya ad\u0131mlar\u0131 payla\u015F...",categoryLabel:"Kategori",catFeature:"\xD6zellik",catBug:"Hata",catImprovement:"\u0130yile\u015Ftirme",catIntegration:"Entegrasyon",emailLabel:"E-posta (opsiyonel)",emailPlaceholder:"sen@sirket.com",submit:"G\xF6nder",submitting:"G\xF6nderiliyor...",success:"Te\u015Fekk\xFCrler! Geri bildirimin iletildi.",error:"G\xF6nderilemedi. L\xFCtfen tekrar dene.",close:"Kapat",poweredBy:"Rota ile g\xFC\xE7lendirildi",labelNew:"Yeni",labelImproved:"\u0130yile\u015Ftirildi",labelFixed:"D\xFCzeltildi"}};function H(o){return o==="tr"?"tr":o==="en"?"en":typeof navigator<"u"&&navigator.language.toLowerCase().startsWith("tr")?"tr":"en"}function W(o,s,n){let $=s==="bottom-left"?"left:20px;right:auto;":"right:20px;left:auto;",E=s==="bottom-left"?"left:0;":"right:0;",f=n?"#18181b":"#ffffff",b=n?"#27272a":"#f4f3ef",r=n?"#fafafa":"#111113",c=n?"#a1a1aa":"#52525b",d=n?"#3f3f46":"#e4e4e7";return`:host{all:initial;position:fixed;bottom:20px;${$}z-index:2147483640;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.45;color:${r};-webkit-font-smoothing:antialiased}
*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
.wrap{position:relative;display:flex;flex-direction:column;align-items:${s==="bottom-left"?"flex-start":"flex-end"}}
.launcher{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border:1px solid rgba(255,255,255,.15);border-radius:9999px;background:${o};color:#ffffff;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 8px 24px rgba(17,17,19,.18);transition:transform .12s ease,opacity .12s ease}
.launcher:hover{transform:translateY(-1px);opacity:.95}
.launcher:focus-visible,.close:focus-visible,.tab:focus-visible,.submit:focus-visible,.field:focus-visible{outline:2px solid ${o};outline-offset:2px}
.panel{position:absolute;bottom:54px;${E}width:348px;max-width:calc(100vw - 32px);max-height:min(520px,calc(100vh - 100px));display:flex;flex-direction:column;overflow:hidden;border:1px solid ${d};border-radius:14px;background:${f};color:${r};box-shadow:0 20px 50px rgba(17,17,19,.22)}
.panel[hidden]{display:none}
.head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px;border-bottom:1px solid ${d};background:${f}}
.title{margin:0;font-size:14px;font-weight:700;color:${r}}
.close{border:0;background:transparent;color:${c};width:28px;height:28px;border-radius:6px;cursor:pointer;font-size:18px;line-height:1;display:flex;align-items:center;justify-content:center}
.close:hover{background:${b};color:${r}}
.tabs{display:flex;gap:16px;padding:0 16px;border-bottom:1px solid ${d};background:${f}}
.tab{border:0;border-bottom:2px solid transparent;background:transparent;color:${c};padding:10px 2px 8px;font-size:12px;font-weight:600;cursor:pointer}
.tab.active{color:${r};border-bottom-color:${o}}
.body{padding:14px 16px;overflow-y:auto;flex:1;background:${f}}
.list{display:flex;flex-direction:column;gap:10px;margin:0;padding:0;list-style:none}
.item{border:1px solid ${d};border-radius:10px;padding:10px 12px;background:${b}}
.item-meta{display:flex;align-items:center;gap:6px;margin-bottom:4px}
.badge{display:inline-block;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;background:${o};color:#ffffff}
.ver{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;color:${c}}
.item-title{margin:0;font-size:13px;font-weight:600;color:${r}}
.empty{margin:24px 0;text-align:center;font-size:12px;color:${c}}
.form{display:flex;flex-direction:column;gap:10px}
.label{display:block;margin-bottom:4px;font-size:11px;font-weight:600;color:${c}}
.field{width:100%;border:1px solid ${d};border-radius:8px;background:${n?"#09090b":"#ffffff"};color:${r};padding:8px 10px;font-size:13px;line-height:1.4}
textarea.field{min-height:76px;resize:vertical}
.submit{width:100%;border:0;border-radius:8px;background:${o};color:#ffffff;padding:10px 12px;font-size:13px;font-weight:600;cursor:pointer}
.submit:disabled{opacity:.6;cursor:not-allowed}
.msg{margin:0;padding:8px 10px;border-radius:8px;font-size:12px}
.msg.ok{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}
.msg.err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}
.foot{padding:8px 16px;border-top:1px solid ${d};background:${b};text-align:center;font-size:11px;color:${c}}
.foot a{color:${c};text-decoration:none;font-weight:500}`}function t(o){return o.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}var R=typeof document<"u"&&document.currentScript instanceof HTMLScriptElement?document.currentScript:null;function U(){if(R)return R;if(document.currentScript instanceof HTMLScriptElement)return document.currentScript;let o=document.querySelectorAll("script[data-project-key]");return o[o.length-1]??null}function j(o,s){return o&&/^#[0-9a-fA-F]{6}$/.test(o)?o:s}function D(){let o=U(),s=o?.getAttribute("data-project-key");if(!s)return;typeof window.__ROTA_WIDGET_UNMOUNT__=="function"&&window.__ROTA_WIDGET_UNMOUNT__();let n=o?.getAttribute("data-api-base")||"";if(n&&!/^https?:\/\//i.test(n)&&(n=""),!n&&o?.src)try{let e=new URL(o.src);n=/^https?:$/i.test(e.protocol)?e.origin:window.location.origin}catch{n=window.location.origin}n||(n=window.location.origin);let $=o?.getAttribute("data-lang"),E=o?.getAttribute("data-position"),f=o?.getAttribute("data-accent"),b=o?.getAttribute("data-theme"),r=H($),c=E==="bottom-left"?"bottom-left":"bottom-right",d=j(f,"#1d4ed8"),B=b==="dark"||b==="auto"&&window.matchMedia?.("(prefers-color-scheme: dark)").matches,k=document.createElement("div");k.id="rota-widget-root",k.setAttribute("data-rota-widget","true");let a=k.attachShadow({mode:"open"});document.body.appendChild(k);let g=!1,m="feedback",L="",S=[],A=!1,u=null,F=document.createElement("style"),M=document.createElement("div");M.className="wrap",a.append(F,M);function z(){F.textContent=W(d,c,B)}function v(){let e=C[r];z();let h=l=>l==="improved"?e.labelImproved:l==="fixed"?e.labelFixed:e.labelNew,_=S.length===0?`<p class="empty">${t(e.emptyChangelog)}</p>`:`<ul class="list">${S.map(l=>`<li class="item"><div class="item-meta"><span class="badge">${t(h(l.label))}</span>${l.version?`<span class="ver">${t(l.version)}</span>`:""}</div><p class="item-title">${t(l.title)}</p></li>`).join("")}</ul>`,i=`<form class="form" id="rota-fb-form">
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
      <div id="rota-msg" role="status" aria-live="polite">${u?`<p class="msg ${u.kind}">${t(u.text)}</p>`:""}</div>
      <button type="submit" class="submit" id="rota-submit">${t(e.submit)}</button>
    </form>`;M.innerHTML=`<div class="panel" role="dialog" aria-label="${t(L||e.titleFallback)}" ${g?"":"hidden"}>
      <div class="head">
        <p class="title">${t(L||e.titleFallback)}</p>
        <button type="button" class="close" id="rota-close" aria-label="${t(e.close)}">&times;</button>
      </div>
      <div class="tabs" role="tablist">
        <button type="button" role="tab" aria-selected="${m==="feedback"}" class="tab ${m==="feedback"?"active":""}" data-tab="feedback">${t(e.feedbackTab)}</button>
        <button type="button" role="tab" aria-selected="${m==="changelog"}" class="tab ${m==="changelog"?"active":""}" data-tab="changelog">${t(e.changelogTab)}</button>
      </div>
      <div class="body">${m==="feedback"?i:_}</div>
      <div class="foot"><a href="${t(n)}" target="_blank" rel="noopener noreferrer">${t(e.poweredBy)}</a></div>
    </div>
    <button type="button" class="launcher" id="rota-launch" aria-expanded="${g}">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
      <span>${t(e.launcher)}</span>
    </button>`;let T=a.getElementById("rota-launch"),I=a.getElementById("rota-close");T?.addEventListener("click",()=>{g=!g,u=null,g&&!A&&P(),v(),g&&a.getElementById("rota-t")?.focus()}),I?.addEventListener("click",()=>{g=!1,u=null,v(),a.getElementById("rota-launch")?.focus()}),a.querySelectorAll("[data-tab]").forEach(l=>{l.addEventListener("click",()=>{m=l.getAttribute("data-tab")==="changelog"?"changelog":"feedback",u=null,v()})});let w=a.getElementById("rota-fb-form");w?.addEventListener("submit",async l=>{l.preventDefault();let p=a.getElementById("rota-submit"),x=a.getElementById("rota-msg"),y=new FormData(w);p&&(p.disabled=!0,p.textContent=e.submitting);try{if(!(await fetch(`${n}/api/v1/widget/feedback`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({projectKey:s,title:String(y.get("title")||"").trim(),description:String(y.get("description")||"").trim(),category:String(y.get("category")||"feature"),authorEmail:String(y.get("email")||"").trim()||void 0})})).ok)throw new Error("Request failed");w.reset(),u={kind:"ok",text:e.success},x&&(x.innerHTML=`<p class="msg ok">${t(e.success)}</p>`)}catch{u={kind:"err",text:e.error},x&&(x.innerHTML=`<p class="msg err">${t(e.error)}</p>`)}finally{p&&(p.disabled=!1,p.textContent=e.submit)}})}async function P(){try{let e=await fetch(`${n}/api/v1/widget/bootstrap?projectKey=${encodeURIComponent(s)}`);if(!e.ok)return;let h=await e.json();A=!0;let _=r;if(h.project){L=h.project.name;let i=h.project.widget_config;!$&&i?.defaultLang&&(r=H(i.defaultLang)),!E&&i?.position&&(c=i.position),!f&&i?.accentColor&&(d=j(i.accentColor,d)),!b&&i?.theme&&(B=i.theme==="dark"||i.theme==="auto"&&window.matchMedia?.("(prefers-color-scheme: dark)").matches)}if(Array.isArray(h.changelog)&&(S=h.changelog),g&&m==="feedback"&&_===r){let i=a.querySelector(".title");i&&(i.textContent=L||C[r].titleFallback),z()}else{let i=a.getElementById("rota-t")?.value??"",T=a.getElementById("rota-d")?.value??"",I=a.getElementById("rota-c")?.value??"",w=a.getElementById("rota-e")?.value??"";v();let l=a.getElementById("rota-t"),p=a.getElementById("rota-d"),x=a.getElementById("rota-c"),y=a.getElementById("rota-e");i&&l&&(l.value=i),T&&p&&(p.value=T),I&&x&&(x.value=I),w&&y&&(y.value=w)}}catch{}}function N(e){e.key==="Escape"&&g&&(g=!1,v(),a.getElementById("rota-launch")?.focus())}window.addEventListener("keydown",N),window.__ROTA_WIDGET_UNMOUNT__=()=>{window.removeEventListener("keydown",N),k.remove()},v(),P()}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",D,{once:!0}):D();})();
