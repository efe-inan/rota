export function buildWidgetCss(accent: string, position: 'bottom-right' | 'bottom-left', dark: boolean): string {
  const side = position === 'bottom-left' ? 'left:20px;right:auto;' : 'right:20px;left:auto;';
  const panelAlign = position === 'bottom-left' ? 'left:0;' : 'right:0;';
  const bg = dark ? '#18181b' : '#ffffff';
  const bgSoft = dark ? '#27272a' : '#f4f3ef';
  const ink = dark ? '#fafafa' : '#111113';
  const inkMuted = dark ? '#a1a1aa' : '#52525b';
  const border = dark ? '#3f3f46' : '#e4e4e7';
  const inputBg = dark ? '#09090b' : '#ffffff';

  return `:host{all:initial;position:fixed;bottom:20px;${side}z-index:2147483640;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.45;color:${ink};-webkit-font-smoothing:antialiased}
*{box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif}
.wrap{position:relative;display:flex;flex-direction:column;align-items:${position === 'bottom-left' ? 'flex-start' : 'flex-end'}}
.launcher{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border:1px solid rgba(255,255,255,.15);border-radius:9999px;background:${accent};color:#ffffff;font-size:13px;font-weight:600;cursor:pointer;box-shadow:0 8px 24px rgba(17,17,19,.18);transition:transform .12s ease,opacity .12s ease}
.launcher:hover{transform:translateY(-1px);opacity:.95}
.launcher:focus-visible,.close:focus-visible,.tab:focus-visible,.submit:focus-visible,.field:focus-visible{outline:2px solid ${accent};outline-offset:2px}
.panel{position:absolute;bottom:54px;${panelAlign}width:348px;max-width:calc(100vw - 32px);max-height:min(520px,calc(100vh - 100px));display:flex;flex-direction:column;overflow:hidden;border:1px solid ${border};border-radius:14px;background:${bg};color:${ink};box-shadow:0 20px 50px rgba(17,17,19,.22)}
.panel[hidden]{display:none}
.head{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 10px;border-bottom:1px solid ${border};background:${bg}}
.title{margin:0;font-size:14px;font-weight:700;color:${ink}}
.close{border:0;background:transparent;color:${inkMuted};width:28px;height:28px;border-radius:6px;cursor:pointer;font-size:18px;line-height:1;display:flex;align-items:center;justify-content:center}
.close:hover{background:${bgSoft};color:${ink}}
.tabs{display:flex;gap:16px;padding:0 16px;border-bottom:1px solid ${border};background:${bg}}
.tab{border:0;border-bottom:2px solid transparent;background:transparent;color:${inkMuted};padding:10px 2px 8px;font-size:12px;font-weight:600;cursor:pointer}
.tab.active{color:${ink};border-bottom-color:${accent}}
.body{padding:14px 16px;overflow-y:auto;flex:1;background:${bg}}
.list{display:flex;flex-direction:column;gap:10px;margin:0;padding:0;list-style:none}
.item{border:1px solid ${border};border-radius:10px;padding:10px 12px;background:${bgSoft}}
.item-meta{display:flex;align-items:center;gap:6px;margin-bottom:4px}
.badge{display:inline-block;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;background:${accent};color:#ffffff}
.ver{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:10px;color:${inkMuted}}
.item-title{margin:0;font-size:13px;font-weight:600;color:${ink}}
.empty{margin:24px 0;text-align:center;font-size:12px;color:${inkMuted}}
.form{display:flex;flex-direction:column;gap:10px}
.label{display:block;margin-bottom:4px;font-size:11px;font-weight:600;color:${inkMuted}}
.field{width:100%;border:1px solid ${border};border-radius:8px;background:${inputBg};color:${ink};padding:8px 10px;font-size:13px;line-height:1.4}
textarea.field{min-height:76px;resize:vertical}
.submit{width:100%;border:0;border-radius:8px;background:${accent};color:#ffffff;padding:10px 12px;font-size:13px;font-weight:600;cursor:pointer}
.submit:disabled{opacity:.6;cursor:not-allowed}
.msg{margin:0;padding:8px 10px;border-radius:8px;font-size:12px}
.msg.ok{background:#ecfdf5;color:#047857;border:1px solid #a7f3d0}
.msg.err{background:#fef2f2;color:#b91c1c;border:1px solid #fecaca}
.foot{padding:8px 16px;border-top:1px solid ${border};background:${bgSoft};text-align:center;font-size:11px;color:${inkMuted}}
.foot a{color:${inkMuted};text-decoration:none;font-weight:500}`;
}
