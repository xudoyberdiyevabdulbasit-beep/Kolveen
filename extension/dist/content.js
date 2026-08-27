(()=>{var vn=Object.defineProperty;var ve=(t,e,n)=>()=>{if(n)throw n[0];try{return t&&(e=t(t=0)),e}catch(o){throw n=[o],o}};var bn=(t,e)=>{for(var n in e)vn(t,n,{get:e[n],enumerable:!0})};function Kt(t){return globalThis.chrome?.storage?.[t]??null}async function we(t,e){let n=Kt(t);return n?(await n.get(e))?.[e]:Ht[t].get(e)}async function xe(t,e,n){let o=Kt(t);if(!o){Ht[t].set(e,n);return}await o.set({[e]:n})}async function Ce(t,e){let n=Kt(t);if(!n){Ht[t].delete(e);return}await n.remove(e)}function Se(t){let e=globalThis.chrome?.storage?.onChanged;if(!e)return()=>{};let n=(o,r)=>t(o,r);return e.addListener(n),()=>e.removeListener(n)}var Ht,M,zt,C,q=ve(()=>{Ht={local:new Map,sync:new Map};M={get:(t,e)=>we("local",t).then(n=>n===void 0?e:n),set:(t,e)=>xe("local",t,e),remove:t=>Ce("local",t)},zt={get:(t,e)=>we("sync",t).then(n=>n===void 0?e:n),set:(t,e)=>xe("sync",t,e),remove:t=>Ce("sync",t)},C={settings:"kolveen:settings",workspaces:"kolveen:workspaces",workspaceCategories:"kolveen:workspace-categories",usage:"kolveen:usage",bookmarks:t=>`kolveen:bookmarks:${t}`,transcript:t=>`kolveen:transcript:${t}`}});var Ee={};bn(Ee,{DEFAULT_MENU:()=>at,DEFAULT_REMAINING:()=>yt,DEFAULT_SETTINGS:()=>Yt,FUNCTIONS:()=>$,__clearCache:()=>En,getSettings:()=>xt,mergeSettings:()=>it,normaliseDisplacement:()=>wt,onSettingsChange:()=>Cn,primeCache:()=>Gt,updateSettings:()=>Jt});function gt(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)}function it(t,e){if(!gt(e))return vt(t);let n=vt(t);for(let[o,r]of Object.entries(e))o in n&&(gt(n[o])&&gt(r)?n[o]=it(n[o],r):r!==void 0&&(n[o]=Array.isArray(r)?[...r]:r));return n}function vt(t){if(Array.isArray(t))return t.map(vt);if(gt(t)){let e={};for(let[n,o]of Object.entries(t))e[n]=vt(o);return e}return t}function wt(t){let e=Object.keys($),n=[],o=[],r=new Set;for(let s of t?.menu??[])e.includes(s)&&!r.has(s)&&(n.push(s),r.add(s));for(let s of t?.remaining??[])e.includes(s)&&!r.has(s)&&(o.push(s),r.add(s));for(let s of e)r.has(s)||(at.includes(s)?n:o).push(s);let i=o.indexOf("settings");return i!==-1&&(o.splice(i,1),n.includes("settings")||n.push("settings")),{menu:n,remaining:o}}async function xt({fresh:t=!1}={}){if(j&&!t)return j;let e=await zt.get(C.settings,null),n=it(Yt,e);return n.displacement=wt(n.displacement),j=n,j}async function Jt(t){let e=await xt(),n=it(e,t);n.displacement=wt(n.displacement),j=n,await zt.set(C.settings,n);for(let o of bt)o(n);return n}function Cn(t){return bt.add(t),()=>bt.delete(t)}function Gt(t){j=t?Sn(t):null;for(let e of bt)e(j)}function Sn(t){let e=it(Yt,t);return e.displacement=wt(e.displacement),e}function En(){j=null}var $,at,yt,Yt,j,bt,X=ve(()=>{q();$={nav:{id:"nav",label:"\u2190 \u2192",title:"Back / Forward"},search:{id:"search",label:"Search",title:"Search the transcript"},jump:{id:"jump",label:"Jump",title:"Jump to a time"},bookmarks:{id:"bookmarks",label:"Bookmarks",title:"Saved moments"},addBookmark:{id:"addBookmark",label:"Add Bookmark",title:"Save this moment"},settings:{id:"settings",label:"Settings",title:"Kolveen settings",fixed:!0},lastWatched:{id:"lastWatched",label:"Last Watched",title:"Furthest point reached"},perfectSearch:{id:"perfectSearch",label:"Perfect Search",title:"Strict search (Premium)",premium:!0},quickHistory:{id:"quickHistory",label:"Quick History",title:"YouTube watch history (Premium)",premium:!0},repeatVideo:{id:"repeatVideo",label:"Repeat",title:"Repeat this video (Premium)",premium:!0}},at=["nav","search","jump","bookmarks","addBookmark","settings"],yt=["lastWatched","perfectSearch","quickHistory","repeatVideo"],Yt={functionalities:{perfectSearch:!1,jumpUnitOverrides:{d:null,h:null,m:null,s:null},instaBookmark:!1},behaviour:{pauseAfterBookmark:!0,pauseAfterSearch:!1,pauseAfterJump:!0},repeat:{enabled:!1,mode:"infinite",count:1},appearance:{theme:"system"},displacement:{menu:[...at],remaining:[...yt]}};j=null,bt=new Set});var yn=["#movie_player",".html5-video-player"];function Wt(){for(let t of yn){let e=document.querySelector(t);if(e)return e}return null}function _t(t=Wt()){return t?.querySelector("video.html5-main-video")??t?.querySelector("video")??null}function wn(t){if(!t)return!1;let e=t.classList;return e.contains("ytp-hide-controls")?!1:!e.contains("ytp-autohide")}var pt=class{constructor(e){this.playerEl=e,this.videoEl=_t(e),this.listeners={controls:new Set,time:new Set,ended:new Set},this.repeat={enabled:!1,mode:"infinite",count:1,done:0},this.disposers=[],this.#e(),this.#n()}get currentTime(){return Number(this.videoEl?.currentTime)||0}get duration(){let e=Number(this.videoEl?.duration);return Number.isFinite(e)&&e>0?e:0}get paused(){return!!this.videoEl?.paused}get controlsVisible(){return wn(this.playerEl)}seek(e,{pause:n=!1}={}){if(!this.videoEl)return;let o=Math.max(0,Math.min(e,this.duration||e));this.videoEl.currentTime=o,n?this.videoEl.pause():this.videoEl.paused&&this.videoEl.play?.().catch(()=>{})}pause(){this.videoEl?.pause()}play(){this.videoEl?.play?.().catch(()=>{})}setRepeat({enabled:e,mode:n,count:o}){this.repeat={enabled:!!e,mode:n??"infinite",count:Number(o)||1,done:0},this.videoEl&&(this.videoEl.loop=this.repeat.enabled&&this.repeat.mode==="infinite")}onControlsChange(e){return this.listeners.controls.add(e),()=>this.listeners.controls.delete(e)}onTimeUpdate(e){return this.listeners.time.add(e),()=>this.listeners.time.delete(e)}#e(){let e=this.controlsVisible,n=()=>{let i=this.controlsVisible;if(i!==e){e=i;for(let s of this.listeners.controls)s(i)}},o=new MutationObserver(n);o.observe(this.playerEl,{attributes:!0,attributeFilter:["class"]}),this.disposers.push(()=>o.disconnect());let r=()=>{for(let i of this.listeners.controls)i(this.controlsVisible)};document.addEventListener("fullscreenchange",r),window.addEventListener("resize",r),this.disposers.push(()=>{document.removeEventListener("fullscreenchange",r),window.removeEventListener("resize",r)})}#n(){if(!this.videoEl)return;let e=()=>{for(let o of this.listeners.time)o(this.currentTime)},n=()=>{!this.repeat.enabled||this.repeat.mode!=="count"||this.repeat.done>=this.repeat.count||(this.repeat.done+=1,this.seek(0),this.play())};this.videoEl.addEventListener("timeupdate",e),this.videoEl.addEventListener("ended",n),this.disposers.push(()=>{this.videoEl.removeEventListener("timeupdate",e),this.videoEl.removeEventListener("ended",n)})}destroy(){for(let e of this.disposers)e();this.disposers.length=0;for(let e of Object.values(this.listeners))e.clear();this.videoEl&&(this.videoEl.loop=!1)}};var be=`
:host {
  all: initial;
}

.k-layer {
  --k-scale: 1;
  --k-radius: calc(10px * var(--k-scale));
  --k-gap: calc(6px * var(--k-scale));
  --k-font: calc(13px * var(--k-scale));
  --k-font-sm: calc(11px * var(--k-scale));
  --k-btn: calc(30px * var(--k-scale));

  --k-bg: rgba(18, 18, 20, 0.92);
  --k-bg-solid: #17171a;
  --k-bg-raised: rgba(255, 255, 255, 0.07);
  --k-bg-hover: rgba(255, 255, 255, 0.14);
  --k-border: rgba(255, 255, 255, 0.14);
  --k-text: #f1f1f1;
  --k-text-dim: #a8a8ad;
  --k-accent: #ff5c39;
  --k-accent-text: #ffffff;
  --k-match: #ffd76a;
  --k-good: #38c172;
  --k-bad: #e3524a;
  --k-shadow: 0 calc(8px * var(--k-scale)) calc(28px * var(--k-scale)) rgba(0, 0, 0, 0.55);

  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2147483000;
  font-family: "YouTube Sans", Roboto, system-ui, -apple-system, sans-serif;
  font-size: var(--k-font);
  color: var(--k-text);
  line-height: 1.45;
  -webkit-font-smoothing: antialiased;
}

.k-layer[data-theme="light"] {
  --k-bg: rgba(252, 252, 253, 0.95);
  --k-bg-solid: #ffffff;
  --k-bg-raised: rgba(0, 0, 0, 0.05);
  --k-bg-hover: rgba(0, 0, 0, 0.1);
  --k-border: rgba(0, 0, 0, 0.14);
  --k-text: #16161a;
  --k-text-dim: #61616b;
  --k-match: #8a5a00;
  --k-shadow: 0 calc(8px * var(--k-scale)) calc(28px * var(--k-scale)) rgba(0, 0, 0, 0.25);
}

.k-layer * { box-sizing: border-box; }

/* \u2500\u2500 The bar: menu + K button, pinned to the player's top right \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-bar {
  position: absolute;
  top: calc(12px * var(--k-scale));
  right: calc(12px * var(--k-scale));
  display: flex;
  align-items: center;
  gap: var(--k-gap);
  pointer-events: auto;
  opacity: 0;
  transform: translateY(calc(-6px * var(--k-scale)));
  transition: opacity 160ms ease, transform 160ms ease;
}

.k-bar.is-visible {
  opacity: 1;
  transform: none;
}

.k-bar:not(.is-visible) { pointer-events: none; }

/* The menu slides out of the K button. The K button sits at the right end, so
   the strip grows leftwards while the animation still emanates from K. */
.k-menu {
  display: flex;
  align-items: center;
  gap: var(--k-gap);
  padding: calc(4px * var(--k-scale));
  border-radius: var(--k-radius);
  background: var(--k-bg);
  border: 1px solid var(--k-border);
  box-shadow: var(--k-shadow);
  backdrop-filter: blur(calc(10px * var(--k-scale)));
  transform-origin: right center;
  transform: scaleX(0.2) translateX(calc(12px * var(--k-scale)));
  opacity: 0;
  pointer-events: none;
  transition: transform 180ms cubic-bezier(0.22, 1, 0.36, 1), opacity 140ms ease;
}

.k-menu.is-open {
  transform: none;
  opacity: 1;
  pointer-events: auto;
}

.k-menu.is-open > * { animation: k-fade-in 200ms ease both; }

@keyframes k-fade-in { from { opacity: 0; } to { opacity: 1; } }

/* \u2500\u2500 Buttons \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--k-text);
  font: inherit;
  font-size: var(--k-font);
  height: var(--k-btn);
  padding: 0 calc(10px * var(--k-scale));
  border-radius: calc(var(--k-radius) - calc(3px * var(--k-scale)));
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: calc(5px * var(--k-scale));
  cursor: pointer;
  white-space: nowrap;
  transition: background 120ms ease, color 120ms ease, opacity 120ms ease;
}

.k-btn:hover:not(:disabled) { background: var(--k-bg-hover); }
.k-btn:focus-visible { outline: 2px solid var(--k-accent); outline-offset: 1px; }
.k-btn:disabled { opacity: 0.38; cursor: default; }

.k-btn.is-primary {
  background: var(--k-accent);
  color: var(--k-accent-text);
  font-weight: 600;
}
.k-btn.is-primary:hover:not(:disabled) { filter: brightness(1.08); background: var(--k-accent); }

.k-btn.is-ghost { background: var(--k-bg-raised); }
.k-btn.is-danger { color: var(--k-bad); }
.k-btn.is-icon { width: var(--k-btn); padding: 0; }
.k-btn.is-active { background: var(--k-accent); color: var(--k-accent-text); }

/* The K button itself. */
.k-logo {
  width: var(--k-btn);
  height: var(--k-btn);
  padding: 0;
  border-radius: 50%;
  background: var(--k-bg);
  border: 1px solid var(--k-border);
  box-shadow: var(--k-shadow);
  backdrop-filter: blur(calc(10px * var(--k-scale)));
  font-weight: 800;
  font-size: calc(15px * var(--k-scale));
  letter-spacing: 0;
  color: var(--k-text);
}
.k-logo:hover { background: var(--k-bg-hover); }
.k-logo.is-open { background: var(--k-accent); color: var(--k-accent-text); border-color: transparent; }

.k-nav-group { display: inline-flex; gap: calc(2px * var(--k-scale)); }

/* \u2500\u2500 Panels \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-panels {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.k-panel {
  position: absolute;
  top: calc(52px * var(--k-scale));
  right: calc(12px * var(--k-scale));
  width: min(calc(400px * var(--k-scale)), calc(100% - calc(24px * var(--k-scale))));
  max-height: calc(100% - calc(76px * var(--k-scale)));
  display: flex;
  flex-direction: column;
  background: var(--k-bg);
  border: 1px solid var(--k-border);
  border-radius: var(--k-radius);
  box-shadow: var(--k-shadow);
  backdrop-filter: blur(calc(14px * var(--k-scale)));
  pointer-events: auto;
  overflow: hidden;
  animation: k-panel-in 160ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.k-panel.is-wide { width: min(calc(520px * var(--k-scale)), calc(100% - calc(24px * var(--k-scale)))); }

@keyframes k-panel-in {
  from { opacity: 0; transform: translateY(calc(-8px * var(--k-scale))) scale(0.98); }
  to { opacity: 1; transform: none; }
}

/* Modal dialogs (workspace creation, confirmations) are centred in the player. */
.k-modal-scrim {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: rgba(0, 0, 0, 0.55);
  pointer-events: auto;
  animation: k-fade-in 140ms ease both;
  padding: calc(16px * var(--k-scale));
}

.k-modal {
  width: min(calc(420px * var(--k-scale)), 100%);
  max-height: 100%;
  display: flex;
  flex-direction: column;
  background: var(--k-bg-solid);
  border: 1px solid var(--k-border);
  border-radius: calc(var(--k-radius) + calc(4px * var(--k-scale)));
  box-shadow: var(--k-shadow);
  overflow: hidden;
  animation: k-panel-in 180ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

.k-head {
  display: flex;
  align-items: center;
  gap: var(--k-gap);
  padding: calc(10px * var(--k-scale)) calc(12px * var(--k-scale));
  border-bottom: 1px solid var(--k-border);
  flex: 0 0 auto;
}

.k-head h2 {
  margin: 0;
  font-size: var(--k-font);
  font-weight: 600;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.k-body {
  padding: calc(12px * var(--k-scale));
  overflow-y: auto;
  overscroll-behavior: contain;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(10px * var(--k-scale));
}

.k-body.is-flush { padding: 0; gap: 0; }

.k-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: var(--k-gap);
  padding: calc(10px * var(--k-scale)) calc(12px * var(--k-scale));
  border-top: 1px solid var(--k-border);
  flex: 0 0 auto;
}

.k-foot.is-split { justify-content: space-between; }

/* \u2500\u2500 Form controls \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-field { display: flex; flex-direction: column; gap: calc(4px * var(--k-scale)); }

.k-label {
  font-size: var(--k-font-sm);
  color: var(--k-text-dim);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  font-weight: 600;
}

.k-input, .k-textarea {
  appearance: none;
  width: 100%;
  font: inherit;
  font-size: var(--k-font);
  color: var(--k-text);
  background: var(--k-bg-raised);
  border: 1px solid var(--k-border);
  border-radius: calc(var(--k-radius) - calc(4px * var(--k-scale)));
  padding: calc(7px * var(--k-scale)) calc(9px * var(--k-scale));
}
.k-input::placeholder, .k-textarea::placeholder { color: var(--k-text-dim); }
.k-input:focus, .k-textarea:focus { outline: none; border-color: var(--k-accent); }

/* The note field grows to four lines, then scrolls. */
.k-textarea {
  resize: none;
  line-height: 1.5;
  max-height: calc(1.5em * 4 + calc(16px * var(--k-scale)));
  overflow-y: auto;
}

.k-row { display: flex; align-items: center; gap: var(--k-gap); }
.k-row.is-wrap { flex-wrap: wrap; }
.k-spacer { flex: 1; }

.k-note { font-size: var(--k-font-sm); color: var(--k-text-dim); }
.k-note.is-bad { color: var(--k-bad); }
.k-note.is-good { color: var(--k-good); }

/* \u2500\u2500 Video identity block \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-video { display: flex; flex-direction: column; gap: calc(8px * var(--k-scale)); }

.k-thumb {
  width: 100%;
  aspect-ratio: 16 / 9;
  /* Capped so a tall modal still fits inside a short player. */
  max-height: calc(150px * var(--k-scale));
  object-fit: cover;
  border-radius: calc(var(--k-radius) - calc(2px * var(--k-scale)));
  background: var(--k-bg-raised);
  display: block;
}

.k-title {
  font-weight: 600;
  font-size: var(--k-font);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* \u2500\u2500 Chip lists (categories) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-chips {
  display: flex;
  flex-wrap: wrap;
  gap: calc(5px * var(--k-scale));
  max-height: calc(112px * var(--k-scale));
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: calc(2px * var(--k-scale));
}

.k-chip {
  appearance: none;
  font: inherit;
  font-size: var(--k-font-sm);
  padding: calc(4px * var(--k-scale)) calc(9px * var(--k-scale));
  border-radius: 999px;
  border: 1px solid var(--k-border);
  background: var(--k-bg-raised);
  color: var(--k-text);
  cursor: pointer;
  white-space: nowrap;
}
.k-chip:hover { background: var(--k-bg-hover); }
.k-chip.is-selected { background: var(--k-accent); color: var(--k-accent-text); border-color: transparent; }
.k-chip.is-muted { color: var(--k-text-dim); font-style: italic; }

/* \u2500\u2500 Lists (search results, bookmarks, workspaces) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-list { display: flex; flex-direction: column; }

.k-item {
  display: flex;
  gap: calc(9px * var(--k-scale));
  padding: calc(9px * var(--k-scale)) calc(12px * var(--k-scale));
  border-bottom: 1px solid var(--k-border);
  cursor: pointer;
  text-align: left;
  background: transparent;
  border-left: 0; border-right: 0; border-top: 0;
  font: inherit;
  color: inherit;
  width: 100%;
}
.k-item:hover { background: var(--k-bg-raised); }
.k-item:last-child { border-bottom: none; }

.k-item-num {
  flex: 0 0 auto;
  min-width: calc(26px * var(--k-scale));
  font-variant-numeric: tabular-nums;
  font-size: var(--k-font-sm);
  color: var(--k-text-dim);
  padding-top: calc(2px * var(--k-scale));
}

.k-item-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: calc(3px * var(--k-scale)); }
.k-item-meta {
  display: flex;
  flex-wrap: wrap;
  gap: calc(8px * var(--k-scale));
  font-size: var(--k-font-sm);
  color: var(--k-text-dim);
  font-variant-numeric: tabular-nums;
}
.k-item-text { overflow-wrap: anywhere; }
.k-item-actions { flex: 0 0 auto; display: flex; align-items: flex-start; gap: calc(2px * var(--k-scale)); }

.k-match { color: var(--k-match); font-weight: 700; }

.k-time { font-variant-numeric: tabular-nums; }

.k-empty {
  padding: calc(24px * var(--k-scale)) calc(16px * var(--k-scale));
  text-align: center;
  color: var(--k-text-dim);
  font-size: var(--k-font-sm);
}

/* \u2500\u2500 Expandable rows \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-expand {
  display: flex;
  flex-direction: column;
  border-bottom: 1px solid var(--k-border);
}
.k-expand:last-child { border-bottom: none; }

.k-expand-head {
  display: flex;
  align-items: center;
  gap: var(--k-gap);
  padding: calc(9px * var(--k-scale)) calc(12px * var(--k-scale));
}
.k-expand-head:hover { background: var(--k-bg-raised); }

.k-expand-open {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--k-text-dim);
  cursor: pointer;
  font-size: var(--k-font);
  width: calc(22px * var(--k-scale));
  height: calc(22px * var(--k-scale));
  border-radius: 50%;
  display: grid;
  place-items: center;
  transition: transform 140ms ease;
}
.k-expand-open:hover { background: var(--k-bg-hover); color: var(--k-text); }
.k-expand.is-open .k-expand-open { transform: rotate(180deg); }

.k-expand-body {
  padding: 0 calc(12px * var(--k-scale)) calc(12px * var(--k-scale));
  display: flex;
  flex-direction: column;
  gap: calc(7px * var(--k-scale));
  font-size: var(--k-font-sm);
}

.k-kv { display: flex; gap: calc(8px * var(--k-scale)); align-items: baseline; }
.k-kv dt { color: var(--k-text-dim); flex: 0 0 calc(112px * var(--k-scale)); }
.k-kv dd { margin: 0; flex: 1; min-width: 0; overflow-wrap: anywhere; }

/* \u2500\u2500 Progress \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-progress {
  height: calc(8px * var(--k-scale));
  border-radius: 999px;
  background: var(--k-bg-raised);
  overflow: hidden;
  border: 1px solid var(--k-border);
}
.k-progress > i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, var(--k-good), #7ad9a1);
}

.k-chapter-bar { display: flex; gap: calc(2px * var(--k-scale)); flex-wrap: wrap; }
.k-chapter-pip {
  width: calc(14px * var(--k-scale));
  height: calc(6px * var(--k-scale));
  border-radius: 999px;
  background: var(--k-bad);
}
.k-chapter-pip.is-done { background: var(--k-good); }

/* \u2500\u2500 Jump \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-jump-row { display: flex; align-items: center; gap: var(--k-gap); }
.k-jump-units { display: flex; gap: calc(4px * var(--k-scale)); flex: 1; min-width: 0; }
.k-jump-unit { flex: 1; min-width: calc(44px * var(--k-scale)); }
.k-jump-unit .k-input { text-align: center; font-variant-numeric: tabular-nums; }
.k-dir { font-size: calc(15px * var(--k-scale)); }

/* \u2500\u2500 Toggles \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-toggle-row {
  display: flex;
  align-items: center;
  gap: calc(10px * var(--k-scale));
  padding: calc(8px * var(--k-scale)) 0;
}
.k-toggle-row .k-toggle-text { flex: 1; min-width: 0; }
.k-toggle-row .k-toggle-text strong { display: block; font-weight: 600; }

.k-switch {
  appearance: none;
  flex: 0 0 auto;
  width: calc(38px * var(--k-scale));
  height: calc(21px * var(--k-scale));
  border-radius: 999px;
  background: var(--k-bg-hover);
  border: 1px solid var(--k-border);
  position: relative;
  cursor: pointer;
  transition: background 140ms ease;
}
.k-switch::after {
  content: "";
  position: absolute;
  top: calc(2px * var(--k-scale));
  left: calc(2px * var(--k-scale));
  width: calc(15px * var(--k-scale));
  height: calc(15px * var(--k-scale));
  border-radius: 50%;
  background: var(--k-text);
  transition: transform 140ms ease;
}
.k-switch[aria-checked="true"] { background: var(--k-accent); border-color: transparent; }
.k-switch[aria-checked="true"]::after { transform: translateX(calc(17px * var(--k-scale))); background: #fff; }
.k-switch:disabled { opacity: 0.4; cursor: default; }

.k-badge {
  font-size: calc(9px * var(--k-scale));
  text-transform: uppercase;
  letter-spacing: 0.08em;
  font-weight: 700;
  padding: calc(2px * var(--k-scale)) calc(6px * var(--k-scale));
  border-radius: 999px;
  background: var(--k-accent);
  color: var(--k-accent-text);
}

/* \u2500\u2500 Unit pills (Jump measurements: green on, grey off) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-unit-pill {
  appearance: none;
  font: inherit;
  font-weight: 700;
  width: calc(34px * var(--k-scale));
  height: calc(30px * var(--k-scale));
  border-radius: calc(var(--k-radius) - calc(4px * var(--k-scale)));
  border: 1px solid var(--k-border);
  background: var(--k-bg-raised);
  color: var(--k-text-dim);
  cursor: pointer;
}
.k-unit-pill.is-on { background: var(--k-good); color: #06240f; border-color: transparent; }

/* \u2500\u2500 Displacement drag and drop \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-dropzone {
  display: flex;
  flex-wrap: wrap;
  gap: calc(5px * var(--k-scale));
  min-height: calc(46px * var(--k-scale));
  padding: calc(7px * var(--k-scale));
  border: 1px dashed var(--k-border);
  border-radius: calc(var(--k-radius) - calc(2px * var(--k-scale)));
  background: var(--k-bg-raised);
  align-content: flex-start;
}
.k-dropzone.is-over { border-color: var(--k-accent); background: var(--k-bg-hover); }

.k-drag {
  display: inline-flex;
  align-items: center;
  gap: calc(5px * var(--k-scale));
  padding: calc(5px * var(--k-scale)) calc(9px * var(--k-scale));
  border-radius: 999px;
  border: 1px solid var(--k-border);
  background: var(--k-bg-solid);
  font-size: var(--k-font-sm);
  cursor: grab;
  user-select: none;
}
.k-drag.is-dragging { opacity: 0.4; }
.k-drag.is-fixed { cursor: grab; }
.k-drag .k-pin { color: var(--k-text-dim); font-size: calc(9px * var(--k-scale)); }

/* \u2500\u2500 Misc \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.k-scroll { overflow-y: auto; overscroll-behavior: contain; min-height: 0; }
.k-divider { height: 1px; background: var(--k-border); margin: calc(2px * var(--k-scale)) 0; }
.k-section { display: flex; flex-direction: column; gap: calc(7px * var(--k-scale)); }
.k-section > h3 {
  margin: 0;
  font-size: var(--k-font-sm);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--k-text-dim);
  font-weight: 700;
}

.k-menu-list { display: flex; flex-direction: column; }
.k-menu-list .k-btn { justify-content: flex-start; width: 100%; height: auto; padding: calc(9px * var(--k-scale)) calc(12px * var(--k-scale)); border-radius: 0; }

.k-inline-count {
  font-size: var(--k-font-sm);
  color: var(--k-text-dim);
  font-variant-numeric: tabular-nums;
}
`;function a(t,e={},...n){let[o,...r]=t.split("."),i=document.createElement(o||"div");r.length&&(i.className=r.join(" "));let{text:s,attrs:c,on:d,style:k,dataset:f}=e;if(s!=null&&(i.textContent=String(s)),c)for(let[g,m]of Object.entries(c))m===!1||m===null||m===void 0||i.setAttribute(g,m===!0?"":String(m));if(f)for(let[g,m]of Object.entries(f))i.dataset[g]=String(m);if(k&&Object.assign(i.style,k),d)for(let[g,m]of Object.entries(d))i.addEventListener(g,m);for(let g of n.flat(1/0))g==null||g===!1||i.append(g instanceof Node?g:document.createTextNode(String(g)));return i}function x(t){for(;t.firstChild;)t.firstChild.remove();return t}function P(t){t&&requestAnimationFrame(()=>t.focus?.({preventScroll:!0}))}function ut(t){let e=n=>{n.key!=="Escape"&&n.stopPropagation()};for(let n of["keydown","keyup","keypress"])t.addEventListener(n,e);return t}var ye=560,xn=1.8,mt=class{constructor(e){this.playerEl=e,this.container=a("div.kolveen-host"),Object.assign(this.container.style,{position:"absolute",inset:"0",pointerEvents:"none",zIndex:"60"}),this.shadow=this.container.attachShadow({mode:"open"});let n=document.createElement("style");n.textContent=be,this.shadow.append(n),this.layer=a("div.k-layer"),this.bar=a("div.k-bar"),this.panels=a("div.k-panels"),this.layer.append(this.bar,this.panels),this.shadow.append(this.layer),getComputedStyle(e).position==="static"&&(e.style.position="relative"),e.append(this.container),this.#n(),this.#t()}setTheme(e){this.themePreference=e??"system",this.#e()}#e(){let e=this.themePreference??"system",n=e==="system"?this.mediaQuery?.matches?"dark":"light":e;this.layer.dataset.theme=n}#n(){this.mediaQuery=window.matchMedia?.("(prefers-color-scheme: dark)")??null,this.themePreference="system",this.#e(),this.mediaQuery?.addEventListener?.("change",()=>this.#e())}#t(){let e=()=>{let n=this.playerEl.clientHeight||ye,o=Math.min(xn,Math.max(1,n/ye));this.layer.style.setProperty("--k-scale",o.toFixed(3))};e(),this.resizeObserver=new ResizeObserver(e),this.resizeObserver.observe(this.playerEl)}setBarVisible(e){this.bar.classList.toggle("is-visible",!!e)}destroy(){this.resizeObserver?.disconnect(),this.container.remove()}};function A({title:t,wide:e=!1,onClose:n,body:o,foot:r,flush:i=!1}){let s=a("div.k-body");i&&s.classList.add("is-flush"),o&&s.append(...[o].flat().filter(Boolean));let c=a("div.k-head",{},a("h2",{text:t}),a("button.k-btn.is-icon",{text:"\u2715",attrs:{"aria-label":"Close"},on:{click:n}})),d=a("div.k-panel");return e&&d.classList.add("is-wide"),d.append(c,s),r&&d.append(a("div.k-foot",{},...[r].flat().filter(Boolean))),{root:d,body:s,head:c}}function T({title:t,body:e,foot:n,onClose:o,splitFoot:r=!1}){let i=a("div.k-body");e&&i.append(...[e].flat().filter(Boolean));let s=a("div.k-modal",{attrs:{role:"dialog","aria-modal":"true"}});if(s.append(a("div.k-head",{},a("h2",{text:t}),a("button.k-btn.is-icon",{text:"\u2715",attrs:{"aria-label":"Close"},on:{click:()=>o?.()}})),i),n){let d=a("div.k-foot",{},...[n].flat().filter(Boolean));r&&d.classList.add("is-split"),s.append(d)}let c=a("div.k-modal-scrim",{on:{click:d=>{d.target===c&&o?.()}}},s);return ut(c),c.addEventListener("keydown",d=>{d.key==="Escape"&&(d.stopPropagation(),o?.())}),{root:c,body:i,dialog:s}}function p(t,{variant:e="",onClick:n,disabled:o=!1,title:r}={}){let i=e.split(" ").filter(Boolean).map(s=>`is-${s}`);return a(["button","k-btn",...i].join("."),{text:t,attrs:{disabled:o||void 0,title:r??void 0,type:"button"},on:n?{click:n}:void 0})}function ht({title:t="Are you sure?",message:e,confirmLabel:n="Delete",onConfirm:o,onCancel:r}){let{root:i}=T({title:t,body:a("p.k-note",{text:e}),onClose:r,foot:[p("Cancel",{variant:"ghost",onClick:r}),p(n,{variant:"primary",onClick:o})]});return i}function L(t,e){return a("label.k-field",{},a("span.k-label",{text:t}),e)}function I({placeholder:t="",value:e="",onInput:n,onEnter:o,type:r="text"}={}){let i=a("input.k-input",{attrs:{type:r,placeholder:t,spellcheck:"false"},on:{input:s=>n?.(s.target.value,s),keydown:s=>{s.key==="Enter"&&o?.(s.target.value,s)}}});return i.value=e,ut(i),i}function ft({placeholder:t="Add a note\u2026",value:e="",maxLines:n=4}={}){let o=a("textarea.k-textarea",{attrs:{placeholder:t,rows:"1"}});o.value=e,ut(o);let r=()=>{o.style.height="auto";let i=Number.parseFloat(getComputedStyle(o).lineHeight)||18,s=o.offsetHeight-o.clientHeight+Number.parseFloat(getComputedStyle(o).paddingTop)+Number.parseFloat(getComputedStyle(o).paddingBottom),c=i*n+s;o.style.height=`${Math.min(o.scrollHeight,c)}px`};return o.addEventListener("input",r),requestAnimationFrame(r),o}function qt({checked:t=!1,disabled:e=!1,onChange:n,label:o}={}){let r=a("button.k-switch",{attrs:{type:"button",role:"switch","aria-checked":String(!!t),"aria-label":o??"Toggle",disabled:e||void 0},on:{click:()=>{let i=r.getAttribute("aria-checked")!=="true";r.setAttribute("aria-checked",String(i)),n?.(i)}}});return r}function Q({title:t,description:e,checked:n,disabled:o,premium:r,onChange:i}){let s=a("div.k-toggle-text",{},a("strong",{},t,r?a("span.k-badge",{text:"Premium"}):null),e?a("span.k-note",{text:e}):null),c=qt({checked:n,disabled:o,onChange:i,label:t});return a("div.k-toggle-row",{},s,c)}function kt({head:t,detail:e,onOpen:n}){let o=a("div.k-expand"),r=a("div.k-expand-body"),i=!1,s=!1,c=a("button.k-expand-open",{text:"\u2304",attrs:{type:"button","aria-label":"Show details","aria-expanded":"false"},on:{click:k=>{k.stopPropagation(),i=!i,o.classList.toggle("is-open",i),c.setAttribute("aria-expanded",String(i)),i&&!s&&(s=!0,r.append(...[e()].flat().filter(Boolean)),n?.()),r.style.display=i?"":"none"}}});r.style.display="none";let d=a("div.k-expand-head",{},...[t].flat().filter(Boolean),c);return o.append(d,r),{root:o,head:d}}function R(t){let e=a("dl.k-section");for(let[n,o]of t)o==null||o===""||e.append(a("div.k-kv",{},a("dt",{text:n}),a("dd",{},o)));return e}function U(t){return a("div.k-empty",{text:t})}X();var Tn={d:86400,h:3600,m:60,s:1},st=["d","h","m","s"];function D(t,e=2){let n=10**e;return Math.round(t*n)/n}function Te(t,{decimals:e=0,showHours:n="auto"}={}){if(!Number.isFinite(t))return"--:--";let o=t<0,r=Math.abs(t);r=D(r,e);let i=Math.floor(r/86400),s=Math.floor(r%86400/3600),c=Math.floor(r%3600/60),d=Math.floor(r%60),k=r-Math.floor(r),f=[],g=n===!0||n==="auto"&&(i>0||s>0);i>0?f.push(String(i),String(s).padStart(2,"0")):g&&f.push(String(s)),f.push(String(c).padStart(g||i>0?2:1,"0")),f.push(String(d).padStart(2,"0"));let m=f.join(":");return e>0&&(m+="."+String(Math.round(k*10**e)).padStart(e,"0")),(o?"-":"")+m}function E(t){return Te(t,{decimals:2})}function V(t){return Te(t,{decimals:0})}function Ct(t){let e=Number.isFinite(t)?t:0;return e>=86400?["d","h","m","s"]:e>=3600?["h","m","s"]:e>=60?["m","s"]:["s"]}function Me(t){let e=0,n=!1;for(let o of st){let r=t?.[o];if(r==null||String(r).trim()==="")continue;let i=Number.parseFloat(String(r).trim());if(!Number.isFinite(i)||i<0)return null;e+=i*Tn[o],n=!0}return n?D(e,2):null}function Ae(t,e){if(!Number.isFinite(t))return 0;let n=Number.isFinite(e)&&e>0?e:1/0;return D(Math.min(Math.max(t,0),n),2)}var St=class{constructor(e,n){this.ctx=e,this.host=n,this.open=!1,this.strip=a("div.k-menu"),this.logo=a("button.k-logo",{text:"K",attrs:{type:"button","aria-label":"Kolveen",title:"Kolveen"},on:{click:()=>e.onLogoClick()}}),n.bar.append(this.strip,this.logo)}setOpen(e){this.open=!!e,this.strip.classList.toggle("is-open",this.open),this.logo.classList.toggle("is-open",this.open),this.open&&this.rebuild()}rebuild(){let{ctx:e}=this;x(this.strip);for(let n of e.settings.displacement.menu){let o=this.#e(n);o&&this.strip.append(o)}}#e(e){let n=this.ctx;switch(e){case"nav":return this.#n();case"search":return p("Search",{onClick:()=>n.openNamedPanel("search")});case"jump":return p("Jump",{onClick:()=>n.openNamedPanel("jump")});case"bookmarks":{let o=n.workspace?.bookmarkCount?`Bookmarks (${n.workspace.bookmarkCount})`:"Bookmarks";return p(o,{onClick:()=>n.openNamedPanel("bookmarks")})}case"addBookmark":return p("Add Bookmark",{onClick:()=>n.addBookmarkFlow()});case"settings":return p("Settings",{onClick:()=>n.openNamedPanel("settings")});case"lastWatched":{let o=n.workspace?.lastWatched??0;return p(`Last Watched: ${E(o)}`,{disabled:o<=0,onClick:()=>n.goToLastWatched()})}case"perfectSearch":{let o=a("div.k-row"),r=qt({checked:n.settings.functionalities.perfectSearch,label:"Perfect Search",onChange:async i=>{if(i&&!await n.requirePremium("Perfect Search")){r.setAttribute("aria-checked","false");return}await n.updateSettings({functionalities:{perfectSearch:i}}),n.refreshSearchMode?.()}});return o.append(a("span",{text:"Perfect Search"}),r),o}case"quickHistory":return p("Quick History",{onClick:()=>n.openQuickHistory()});case"repeatVideo":{let o=n.settings.repeat,r=o.enabled&&o.mode==="count"?`${o.count} times`:"Number",i=a("div.k-row"),s=p(r,{variant:"ghost",onClick:()=>n.openRepeatDialog()});return o.enabled&&s.classList.add("is-active"),i.append(a("span",{text:"Repeat"}),s),i}default:return $[e]?p($[e].label,{}):null}}#n(){let e=this.ctx;return this.backButton=p("\u2190",{variant:"icon",title:"Back to the previous position",disabled:!e.history.canGoBack,onClick:()=>e.goBack()}),this.forwardButton=p("\u2192",{variant:"icon",title:"Forward again",disabled:!e.history.canGoForward,onClick:()=>e.goForward()}),a("div.k-nav-group",{},this.backButton,this.forwardButton)}refreshNav(){this.backButton&&(this.backButton.disabled=!this.ctx.history.canGoBack),this.forwardButton&&(this.forwardButton.disabled=!this.ctx.history.canGoForward)}};var Mn="kolveen-cs",An="kolveen-page",Ie=!1,In=0,Qt=null,Et=null,Tt=new Map;function Nn(t){if(t.source!==window)return;let e=t.data;if(!e||e.source!==An)return;if(e.type==="BRIDGE_READY"){Et?.();return}if(e.type!=="VIDEO_DATA")return;let n=Tt.get(e.requestId);n&&(Tt.delete(e.requestId),clearInterval(n.retry),clearTimeout(n.timer),e.error?n.reject(new Error(e.error)):n.resolve(e.payload))}function Xt(){if(Ie)return Qt;Ie=!0,Qt=new Promise(e=>{Et=e}),window.addEventListener("message",Nn);let t=document.createElement("script");return t.src=chrome.runtime.getURL("page-bridge.js"),t.async=!1,t.addEventListener("load",()=>{Et?.(),t.remove()}),t.addEventListener("error",()=>Et?.()),(document.head||document.documentElement).append(t),Qt}async function Mt({timeout:t=2500}={}){let e=Xt();await Promise.race([e,new Promise(o=>setTimeout(o,t/2))]);let n=`k${++In}`;return new Promise((o,r)=>{let i=()=>window.postMessage({source:Mn,type:"GET_VIDEO_DATA",requestId:n},"*"),s=setInterval(i,150),c=setTimeout(()=>{Tt.delete(n),clearInterval(s),r(new Error("Kolveen: page bridge did not answer"))},t);Tt.set(n,{resolve:o,reject:r,timer:c,retry:s}),i()})}q();var H={none:"none",pending:"pending",ready:"ready",error:"error"},Pn={"&amp;":"&","&lt;":"<","&gt;":">","&quot;":'"',"&#39;":"'","&apos;":"'","&nbsp;":" "};function Ln(t){return String(t).replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp);/g,e=>Pn[e]??e).replace(/&#(\d+);/g,(e,n)=>String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi,(e,n)=>String.fromCodePoint(Number.parseInt(n,16)))}function Ne(t){return Ln(t).replace(/\s+/g," ").trim()}function Pe(t){let n=(typeof t=="string"?JSON.parse(t):t)?.events??[],o=[];for(let r of n){if(!Array.isArray(r.segs))continue;let i=Ne(r.segs.map(d=>d.utf8??"").join(""));if(!i)continue;let s=(r.tStartMs??0)/1e3,c=(r.dDurationMs??0)/1e3;o.push({start:s,end:s+c,text:i})}return Be(o)}function Le(t){let e=[],n=/<text\b([^>]*)>([\s\S]*?)<\/text>/g,o;for(;(o=n.exec(t))!==null;){let r=o[1],i=Number.parseFloat(/\bstart="([^"]+)"/.exec(r)?.[1]??"NaN"),s=Number.parseFloat(/\bdur="([^"]+)"/.exec(r)?.[1]??"0"),c=Ne(o[2].replace(/<[^>]+>/g,""));!Number.isFinite(i)||!c||(e.push({start:i,end:i+(Number.isFinite(s)?s:0)}),e.at(-1).text=c)}return Be(e)}function Be(t){let e=t.slice().sort((n,o)=>n.start-o.start);for(let n=0;n<e.length-1;n+=1)e[n].end>e[n+1].start&&(e[n].end=e[n+1].start),e[n].end<e[n].start&&(e[n].end=e[n].start);return e}function Bn(t,e){if(!Array.isArray(t)||t.length===0)return null;let n=Number(e)||0,o=0,r=t.length-1,i=-1;for(;o<=r;){let s=o+r>>1;t[s].start<=n?(i=s,o=s+1):r=s-1}return i===-1?t[0]:t[i]}function De(t,e){return Bn(t,e)?.text??""}async function Zt(t){return t?await M.get(C.transcript(t),null)??null:null}async function Oe(t,{cues:e,lang:n,source:o}){let r={videoId:t,status:H.ready,lang:n??null,source:o??null,cues:e,cueCount:e.length,fetchedAt:new Date().toISOString(),error:null};return await M.set(C.transcript(t),r),r}async function At(t,e){let n={videoId:t,status:H.error,lang:null,source:null,cues:[],cueCount:0,fetchedAt:new Date().toISOString(),error:String(e??"Transcript unavailable")};return await M.set(C.transcript(t),n),n}async function Re(t){let e=await Zt(t);return e?e.status??H.none:H.none}function Dn(t,e=[]){let n=[...e,(navigator.language||"en").slice(0,2),"en"].filter(Boolean).map(o=>o.slice(0,2).toLowerCase());return t.filter(o=>o?.baseUrl).map(o=>{let r=(o.languageCode||"").slice(0,2).toLowerCase(),i=n.indexOf(r);return{track:o,manual:o.kind!=="asr"?0:1,langRank:i===-1?n.length:i}}).sort((o,r)=>o.langRank-r.langRank||o.manual-r.manual).map(o=>o.track)}function On(t,e){let n=new URL(t,"https://www.youtube.com");return e?n.searchParams.set("fmt",e):n.searchParams.delete("fmt"),n.toString()}async function Rn(t){for(let e of["json3",null])try{let n=await fetch(On(t.baseUrl,e),{credentials:"include"});if(!n.ok)continue;let o=await n.text();if(!o.trim())continue;let r=e==="json3"?Pe(o):Le(o);if(r.length>0)return r}catch{}return null}async function Fn(t){let e=await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(t)}`,{credentials:"include"});if(!e.ok)return[];let n=await e.text(),o=/ytInitialPlayerResponse\s*=\s*(\{.+?\})\s*;\s*(?:var|const|let|<\/script>)/s.exec(n)??/ytInitialPlayerResponse\s*=\s*(\{.+?\});/s.exec(n);if(!o)return[];try{return JSON.parse(o[1])?.captions?.playerCaptionsTracklistRenderer?.captionTracks??[]}catch{return[]}}async function lt(t,{tracks:e=null}={}){try{let n=e;if((!n||n.length===0)&&(n=(await Mt().catch(()=>null))?.captionTracks??[]),n.length===0&&(n=await Fn(t).catch(()=>[])),n.length===0)return At(t,"This video has no captions available.");for(let o of Dn(n)){let r=await Rn(o);if(r)return Oe(t,{cues:r,lang:o.languageCode??null,source:o.kind==="asr"?"auto-generated":"captions"})}return At(t,"YouTube refused the caption download. Try Redownload transcript.")}catch(n){return At(t,n?.message??"Transcript download failed.")}}var te=50,It=class{constructor(){this.back=[],this.forward=[]}recordDeparture(e){let n=D(Math.max(0,Number(e)||0));if(this.back.at(-1)!==void 0&&Math.abs(this.back.at(-1)-n)<.01){this.forward.length=0;return}this.back.push(n),this.back.length>te&&this.back.shift(),this.forward.length=0}goBack(e){return this.back.length===0?null:(this.forward.push(D(Math.max(0,Number(e)||0))),this.forward.length>te&&this.forward.shift(),this.back.pop())}goForward(e){return this.forward.length===0?null:(this.back.push(D(Math.max(0,Number(e)||0))),this.back.length>te&&this.back.shift(),this.forward.pop())}get canGoBack(){return this.back.length>0}get canGoForward(){return this.forward.length>0}clear(){this.back.length=0,this.forward.length=0}};X();function Fe(t,e){if(!Array.isArray(t)||t.length===0)return[];let n=t.map(r=>({title:String(r.title??"").trim(),start:Number(r.start)||0})).filter(r=>Number.isFinite(r.start)).sort((r,i)=>r.start-i.start),o=Number.isFinite(e)&&e>0?e:n.at(-1).start;return n.map((r,i)=>({index:i+1,title:r.title,start:r.start,end:i+1<n.length?n[i+1].start:o}))}function K(t,e){if(!Array.isArray(t)||t.length===0)return null;let n=Number(e)||0;for(let o=t.length-1;o>=0;o-=1)if(n>=t[o].start)return t[o];return t[0]}function Ue(t,e){if(!Array.isArray(t)||t.length===0)return null;let n=K(t,e);return Math.max(0,t.length-n.index)}function Nt(t){return t?t.title?`Chapter ${t.index} \u2014 ${t.title}`:`Chapter ${t.index}`:null}q();var Z={id:null,name:"Unspecified",builtin:!0};function Un(t){return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`}async function ct(){return await M.get(C.workspaces,null)??{}}async function ee(t){await M.set(C.workspaces,t)}async function ne(t){return t?(await ct())[t]??null:null}async function Ve(){let t=await ct();return Object.values(t).sort((e,n)=>(n.lastVisit?.at??"").localeCompare(e.lastVisit?.at??""))}async function $e({videoId:t,purpose:e="",categoryId:n=null,video:o={}}){let r=await ct(),i=new Date().toISOString(),s={videoId:t,purpose:e.trim(),categoryId:n??null,title:o.title??"",channel:o.channel??"",thumbnail:o.thumbnail??Pt(t),duration:o.duration??0,chapters:o.chapters??[],transcript:{status:"pending",cueCount:0,lang:null,fetchedAt:null,error:null},lastVisit:{at:i,time:0},lastWatched:0,bookmarkCount:0,createdAt:i};return r[t]=s,await ee(r),s}async function O(t,e){let n=await ct(),o=n[t];if(!o)return null;let r={...o,...e};return e.transcript&&(r.transcript={...o.transcript,...e.transcript}),e.lastVisit&&(r.lastVisit={...o.lastVisit,...e.lastVisit}),n[t]=r,await ee(n),r}async function je(t){let e=await ct();delete e[t],await ee(e),await M.remove(C.transcript(t)),await M.remove(C.bookmarks(t))}async function oe(t,e){let n=await ne(t);if(!n)return null;let o=D(Math.max(0,e));return O(t,{lastVisit:{at:new Date().toISOString(),time:o},lastWatched:Math.max(n.lastWatched??0,o)})}function Pt(t){return`https://i.ytimg.com/vi/${t}/hqdefault.jpg`}async function W({includeUnspecified:t=!1}={}){let n=(await M.get(C.workspaceCategories,null)??[]).slice().sort((o,r)=>o.name.localeCompare(r.name));return t?[Z,...n]:n}async function Lt(t){let e=String(t??"").trim();if(!e)return null;let n=await M.get(C.workspaceCategories,null)??[],o=n.find(i=>i.name.toLowerCase()===e.toLowerCase());if(o)return o;let r={id:Un("wcat"),name:e,createdAt:new Date().toISOString()};return n.push(r),await M.set(C.workspaceCategories,n),r}function z(t,e){return e==null?Z.name:t.find(n=>n.id===e)?.name??Z.name}function Bt(t){let e=t?.duration??0,n=Math.min(t?.lastWatched??0,e||1/0),o=Number.isFinite(n)?n:0,r=e>0?Math.max(0,e-o):0,i=e>0?Math.min(100,o/e*100):0;return{completed:o,remaining:r,percent:i,duration:e}}function We(t){let e=t?.chapters??[],n=t?.lastWatched??0,o=[],r=[];for(let i of e)(n>=i.end?o:r).push(i);return{completed:o,remaining:r,total:e.length}}q();var re={id:null,name:"Unspecified",builtin:!0};function Vn(t){return{videoId:t,categories:[],items:[],seq:0}}function _e(t){return`${t}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,8)}`}async function Y(t){return await M.get(C.bookmarks(t),null)??Vn(t)}async function Dt(t,e){await M.set(C.bookmarks(t),e)}async function ae(t,{categoryId:e="all"}={}){let o=(await Y(t)).items.slice().sort((r,i)=>r.time-i.time);return e==="all"?o:o.filter(r=>(r.categoryId??null)===(e??null))}async function tt(t){return(await Y(t)).items.length}function Ot({time:t,duration:e,chapters:n=[],cues:o=[]}){let r=D(Math.max(0,Number(t)||0)),i=K(n,r);return{time:r,chapterIndex:i?.index??null,chapterName:i?.title??null,remainingTime:Number.isFinite(e)&&e>0?D(Math.max(0,e-r)):null,remainingChapters:Ue(n,r),subtitle:De(o,r)}}async function ie(t,{name:e="",categoryId:n=null,note:o="",moment:r}){let i=await Y(t);i.seq=(i.seq??0)+1;let s=String(e??"").trim(),c={id:_e("bm"),videoId:t,name:s||`Bookmark ${i.seq}`,categoryId:n??null,note:String(o??"").trim(),...r,createdAt:new Date().toISOString()};return i.items.push(c),await Dt(t,i),c}async function qe(t,e,n){let o=await Y(t),r=o.items.find(i=>i.id===e);return r?(Object.assign(r,n),await Dt(t,o),r):null}async function He(t,e){let n=await Y(t);return n.items=n.items.filter(o=>o.id!==e),await Dt(t,n),n.items.length}async function et(t,{includeUnspecified:e=!1}={}){let o=(await Y(t)).categories.slice().sort((r,i)=>r.name.localeCompare(i.name));return e?[re,...o]:o}async function Rt(t,e){let n=String(e??"").trim();if(!n)return null;let o=await Y(t),r=o.categories.find(s=>s.name.toLowerCase()===n.toLowerCase());if(r)return r;let i={id:_e("bcat"),name:n,createdAt:new Date().toISOString()};return o.categories.push(i),await Dt(t,o),i}function nt(t,e){return e==null?re.name:t.find(n=>n.id===e)?.name??re.name}q();var $n="kolveen:plan",jn="premium",Wn={free:{bookmarksPerDay:10,searchesPerDay:20,videosPerMonth:4,maxVideoSeconds:10800},premium:{bookmarksPerDay:1/0,searchesPerDay:1/0,videosPerMonth:1/0,maxVideoSeconds:1/0}};async function Ke(){let t=await M.get($n,null);return t==="free"||t==="premium"?t:jn}async function J(){return await Ke()==="premium"}async function _n(){return Wn[await Ke()]}function qn(t=new Date){return t.toISOString().slice(0,10)}function Hn(t=new Date){return t.toISOString().slice(0,7)}async function ze(t=new Date){let e=await M.get(C.usage,null)??{},n=qn(t),o=Hn(t);return{day:(e.day===n,n),bookmarks:e.day===n?e.bookmarks??0:0,searches:e.day===n?e.searches??0:0,month:(e.month===o,o),videos:e.month===o?e.videos??0:0}}async function se(t,e=new Date){let n=await ze(e);return n[t]=(n[t]??0)+1,await M.set(C.usage,n),n}async function dt(t,e={}){let n=await _n(),o=await ze();switch(t){case"bookmark":return o.bookmarks>=n.bookmarksPerDay?{allowed:!1,reason:`Free plan allows ${n.bookmarksPerDay} bookmarks per day. Resets tomorrow.`}:{allowed:!0};case"search":return o.searches>=n.searchesPerDay?{allowed:!1,reason:`Free plan allows ${n.searchesPerDay} searches per day. Resets tomorrow.`}:{allowed:!0};case"workspace":{if(o.videos>=n.videosPerMonth)return{allowed:!1,reason:`Free plan allows ${n.videosPerMonth} videos per month.`};let r=e.duration??0;return Number.isFinite(r)&&r>=n.maxVideoSeconds?{allowed:!1,reason:"Free plan only supports videos shorter than 3 hours."}:{allowed:!0}}case"premiumFeature":return await J()?{allowed:!0}:{allowed:!1,reason:"This is a Premium feature."};default:return{allowed:!0}}}var le=()=>se("bookmarks"),Ye=()=>se("searches"),Je=()=>se("videos");function Ge(t,{video:e}){return new Promise(n=>{let o="",r=I({placeholder:"e.g. Learning C++, Researching Spider-Man",onInput:d=>{o=d},onEnter:()=>c({purpose:o})}),i=a("img.k-thumb",{attrs:{src:e.thumbnail,alt:""}});i.addEventListener("error",()=>{i.style.display="none"});let{root:s}=T({title:"Do you want to add a Workspace?",onClose:()=>c(null),body:[a("div.k-video",{},i,a("div.k-title",{text:e.title})),L("Purpose (optional)",r),a("p.k-note",{text:"The purpose is just for you \u2014 it helps you remember why this video mattered."})],foot:[p("Cancel",{variant:"ghost",onClick:()=>c(null)}),p("Add",{variant:"primary",onClick:()=>c({purpose:o})})]});function c(d){t.closeModal(s),n(d)}t.openModal(s),P(r)})}function Ft(t,{heading:e="Choose a category"}={}){return new Promise(n=>{let o=a("div.k-chips"),r=a("div.k-row"),i=!1;async function s(){let f=await W();if(o.replaceChildren(),f.length===0){o.append(a("span.k-note",{text:"No categories yet. Add one above, or cancel to leave this workspace in Unspecified."}));return}for(let g of f)o.append(a("button.k-chip",{text:g.name,attrs:{type:"button"},on:{click:()=>k(g.id)}}))}function c(){if(r.replaceChildren(),!i){r.append(p("+ Add Category",{variant:"ghost",onClick:()=>{i=!0,c()}}));return}let f=I({placeholder:"Category name",onEnter:m=>g(m)});r.append(f,p("Add",{variant:"primary",onClick:()=>g(f.value)}),p("\u2715",{variant:"icon ghost",onClick:()=>{i=!1,c()}})),P(f);async function g(m){let w=await Lt(m);i=!1,c(),await s(),w&&k(w.id)}}let{root:d}=T({title:e,onClose:()=>k(null),body:[r,a("div.k-divider"),o],foot:[p("Cancel",{variant:"ghost",onClick:()=>k(null)})]});function k(f){t.closeModal(d),n(f??null)}c(),s(),t.openModal(d)})}function Ut(t,{title:e,message:n}){let{root:o}=T({title:e,onClose:()=>t.closeModal(o),body:[a("p.k-note",{text:n}),U("Premium removes every limit.")],foot:[p("OK",{variant:"primary",onClick:()=>t.closeModal(o)})]});t.openModal(o)}function ce(t,e){return new Promise(n=>{let o=a("div.k-chips"),r=a("div.k-row"),i=!1;async function s(){let f=await et(e);if(o.replaceChildren(),f.length===0){o.append(a("span.k-note",{text:"No categories for this video yet."}));return}for(let g of f)o.append(a("button.k-chip",{text:g.name,attrs:{type:"button"},on:{click:()=>k(g.id)}}))}function c(){if(r.replaceChildren(),!i){r.append(p("+ Add Category",{variant:"ghost",onClick:()=>{i=!0,c()}}));return}let f=I({placeholder:"Category name",onEnter:m=>g(m)});r.append(f,p("Add",{variant:"primary",onClick:()=>g(f.value)}),p("\u2715",{variant:"icon ghost",onClick:()=>{i=!1,c()}})),P(f);async function g(m){let w=await Rt(e,m);i=!1,c(),await s(),w&&k(w.id)}}let{root:d}=T({title:"Bookmark category",onClose:()=>k(null),body:[r,a("div.k-divider"),o],foot:[p("Cancel",{variant:"ghost",onClick:()=>k(null)})]});function k(f){t.closeModal(d),n(f??null)}c(),s(),t.openModal(d)})}function Qe(t,{time:e}){return new Promise(n=>{let o=Ot({time:e,duration:t.video.duration,chapters:t.video.chapters,cues:t.transcript?.cues??[]}),r=null,i=[],s=!1,c=I({placeholder:`Bookmark ${(t.bookmarkSeq??0)+1}`}),d=p("Unspecified",{variant:"ghost",onClick:async()=>{r=await ce(t,t.videoId),i=await et(t.videoId),d.textContent=nt(i,r)}}),k=a("div.k-field"),f=p("+ Add Note",{variant:"ghost",onClick:()=>{if(s)return;s=!0,f.remove();let y=ft({placeholder:"What is happening here?"});k.append(a("span.k-label",{text:"Note"}),y),k.dataset.hasNote="true",P(y)}});k.append(f);let g=R([["Timestamp",a("span.k-time",{text:E(o.time)})],["Chapter",Nt(t.video.chapters?.find(y=>y.index===o.chapterIndex))??"No chapters"],["Time remaining",o.remainingTime===null?null:a("span.k-time",{text:V(o.remainingTime)})],["Chapters remaining",o.remainingChapters===null?null:String(o.remainingChapters)],["Subtitle",o.subtitle||Kn(t)]]),{root:m}=T({title:"Add Bookmark",onClose:()=>b(null),body:[L("Name (optional)",c),L("Category",a("div.k-row",{},d,a("span.k-note",{text:"Categories are per video."}))),k,a("div.k-divider"),g],foot:[p("Cancel",{variant:"ghost",onClick:()=>b(null)}),p("Add Bookmark",{variant:"primary",onClick:()=>w()})]});function w(){let y=k.querySelector("textarea");b({name:c.value,categoryId:r,note:y?.value??"",moment:o})}function b(y){t.closeModal(m),n(y)}t.openModal(m),P(c)})}function Kn(t){let e=t.transcript?.status;return e==="ready"?"No caption at this moment.":e==="pending"?"Transcript still downloading\u2026":e==="error"?"Transcript unavailable \u2014 try Redownload in Settings.":"No transcript on this device yet."}function Xe(t){let e="all",n=[],o=a("div.k-chips"),r=a("div.k-list"),i=a("span.k-inline-count"),s=A({title:"Bookmarks",onClose:()=>t.closePanel(),flush:!0,body:[]});s.head.insertBefore(i,s.head.lastChild);let c=a("div",{style:{padding:"10px 12px",borderBottom:"1px solid var(--k-border)"}},o);s.body.append(c,r);async function d(){n=await et(t.videoId);let u=await ae(t.videoId,{categoryId:e==="all"?"all":e}),l=await ae(t.videoId);i.textContent=`${l.length}`,k(),f(u)}function k(){x(o),o.append(a("button.k-chip",{text:"+ Add Category",attrs:{type:"button"},on:{click:w}}));for(let u of[{id:"all",name:"All Categories"},{id:null,name:"Unspecified",builtin:!0},...n]){let l=a("button.k-chip",{text:u.name,attrs:{type:"button"},on:{click:()=>{e=u.id,d()}}});u.builtin&&l.classList.add("is-muted"),e===u.id&&l.classList.add("is-selected"),o.append(l)}}function f(u){if(x(r),u.length===0){r.append(U(e==="all"?"No bookmarks yet. Press Add Bookmark to save this moment.":"No bookmarks in this category."));return}for(let l of u)r.append(g(l))}function g(u){let l=u.chapterName?`${u.chapterName}`:u.chapterIndex?`Chapter ${u.chapterIndex}`:null,h=a("div.k-item-main",{},a("strong",{text:u.name}),a("div.k-item-meta",{},a("span.k-time",{text:E(u.time)}),l?a("span",{text:l}):null),u.subtitle?a("div.k-item-text.k-note",{text:u.subtitle}):null);h.style.cursor="pointer",h.addEventListener("click",()=>t.navigateTo(u.time,{pause:t.settings.behaviour.pauseAfterBookmark}));let v=a("div.k-item-actions",{},p("Edit",{variant:"ghost",onClick:()=>b(u)}),p("Delete",{variant:"ghost danger",onClick:()=>y(u)}));return kt({head:[h,v],detail:()=>[m(u)]}).root}function m(u){return R([["Exact timestamp",a("span.k-time",{text:E(u.time)})],["Chapter",Nt({index:u.chapterIndex,title:u.chapterName})??"No chapters"],["Category",nt(n,u.categoryId)],["Time remaining",u.remainingTime===null||u.remainingTime===void 0?null:a("span.k-time",{text:V(u.remainingTime)})],["Chapters remaining",u.remainingChapters===null||u.remainingChapters===void 0?null:String(u.remainingChapters)],["Subtitle",u.subtitle||"\u2014"],["Note",u.note||"\u2014"],["Created",new Date(u.createdAt).toLocaleString()]])}async function w(){let u=I({placeholder:"Category name",onEnter:v=>h(v)}),{root:l}=T({title:"Add bookmark category",onClose:()=>t.closeModal(l),body:[L("Name",u)],foot:[p("Cancel",{variant:"ghost",onClick:()=>t.closeModal(l)}),p("Add",{variant:"primary",onClick:()=>h(u.value)})]});t.openModal(l),P(u);async function h(v){await Rt(t.videoId,v),t.closeModal(l),d()}}function b(u){let l=u.categoryId??null,h=I({value:u.name}),v=ft({value:u.note??""}),S=p(nt(n,l),{variant:"ghost",onClick:async()=>{l=await ce(t,t.videoId),n=await et(t.videoId),S.textContent=nt(n,l)}}),{root:B}=T({title:"Edit bookmark",onClose:()=>t.closeModal(B),body:[L("Name",h),L("Category",S),L("Note",v),a("p.k-note",{text:`Saved at ${E(u.time)} \u2014 the moment itself cannot be edited.`})],foot:[p("Cancel",{variant:"ghost",onClick:()=>t.closeModal(B)}),p("Save",{variant:"primary",onClick:_})]});t.openModal(B),P(h);async function _(){await qe(t.videoId,u.id,{name:h.value.trim()||u.name,note:v.value.trim(),categoryId:l}),t.closeModal(B),d()}}function y(u){let l=ht({title:"Delete bookmark",message:`Are you sure you want to delete "${u.name}"?`,onCancel:()=>t.closeModal(l),onConfirm:async()=>{let h=await He(t.videoId,u.id);await t.setBookmarkCount(h),t.closeModal(l),d()}});t.openModal(l)}return d(),{root:s.root,refresh:d}}var ot={normal:"normal",perfect:"perfect"},en=/[\p{L}\p{N}]/u;function Ze(t){let e=String(t??""),n="",o=[];for(let r=0;r<e.length;r+=1){let i=e[r];en.test(i)&&(n+=i.toLowerCase(),o.push(r))}return{text:n,map:o}}function tn(t){return t!==void 0&&en.test(t)}function zn(t,e,n=ot.normal){let o=String(t??""),r=[];if(n===ot.perfect){let d=String(e??"");if(!d)return r;let k=0;for(;;){let f=o.indexOf(d,k);if(f===-1)break;let g=f>0?o[f-1]:void 0,m=f+d.length<o.length?o[f+d.length]:void 0;!tn(g)&&!tn(m)&&r.push([f,f+d.length]),k=f+1}return r}let i=Ze(o),s=Ze(e).text;if(!s)return r;let c=0;for(;;){let d=i.text.indexOf(s,c);if(d===-1)break;let k=i.map[d],f=i.map[d+s.length-1]+1;r.push([k,f]),c=d+1}return Yn(r)}function Yn(t){if(t.length<2)return t;let e=t.slice().sort((o,r)=>o[0]-r[0]),n=[e[0]];for(let[o,r]of e.slice(1)){let i=n.at(-1);o<=i[1]?i[1]=Math.max(i[1],r):n.push([o,r])}return n}function nn(t,e,{mode:n=ot.normal,chapters:o=[],limit:r=300}={}){let i=String(e??"");if(!i.trim()||!Array.isArray(t)||t.length===0)return{results:[],total:0,truncated:!1,query:i};let s=[],c=0;for(let d of t){let k=zn(d.text,i,n);k.length!==0&&(c+=1,s.length<r&&s.push({number:c,start:d.start,end:d.end,text:d.text,ranges:k,chapter:K(o,d.start)}))}return{results:s,total:c,truncated:c>s.length,query:i}}function on(t,e){let n=String(t??"");if(!e?.length)return[{text:n,match:!1}];let o=[],r=0;for(let[i,s]of e)i>r&&o.push({text:n.slice(r,i),match:!1}),o.push({text:n.slice(i,s),match:!0}),r=s;return r<n.length&&o.push({text:n.slice(r),match:!1}),o.filter(i=>i.text.length>0)}var Jn=120,rn=40;function sn(t){let e=null,n={results:[],total:0},o=0,r=!1,i=!1,s=a("span.k-inline-count"),c=a("div.k-list"),d=a("div",{style:{padding:"0"}}),k=I({placeholder:t.settings.functionalities.perfectSearch?"Perfect Search \u2014 exact match":"Search the transcript\u2026",onInput:l=>m(l)}),f=A({title:"Search",wide:!0,onClose:()=>t.closePanel(),flush:!0});f.head.insertBefore(s,f.head.lastChild);let g=a("div",{style:{padding:"10px 12px",borderBottom:"1px solid var(--k-border)"}},k,an(t));f.body.append(g,c,d);function m(l){clearTimeout(e),e=setTimeout(()=>w(l),Jn)}async function w(l){if(!l.trim()){s.textContent="",x(c),x(d);return}if(!r){let v=await dt("search");if(!v.allowed){i=!0,s.textContent="",x(c),c.append(U(v.reason));return}r=!0,await Ye()}if(i)return;let h=t.transcript?.cues??[];if(h.length===0){x(c),c.append(U(Gn(t))),s.textContent="";return}if(n=nn(h,l,{mode:t.settings.functionalities.perfectSearch?ot.perfect:ot.normal,chapters:t.video.chapters??[],limit:2e3}),s.textContent=n.total===1?"1 result":`${n.total} results`,o=0,x(c),x(d),n.total===0){c.append(U("No matches in this transcript."));return}b()}function b(){let l=n.results.slice(o,o+rn);for(let h of l)c.append(y(h));o+=l.length,x(d),o<n.results.length?(d.append(p(`Show ${Math.min(rn,n.results.length-o)} more`,{variant:"ghost",onClick:b})),d.style.padding="8px 12px"):n.truncated&&d.append(a("div.k-empty",{text:"Narrow the search to see the remaining matches."}))}function y(l){let h=a("div.k-item-text");for(let S of on(l.text,l.ranges))h.append(S.match?a("span.k-match",{text:S.text}):document.createTextNode(S.text));return a("button.k-item",{attrs:{type:"button"},on:{click:()=>t.navigateTo(l.start,{pause:t.settings.behaviour.pauseAfterSearch})}},a("span.k-item-num",{text:String(l.number)}),a("div.k-item-main",{},h,a("div.k-item-meta",{},a("span.k-time",{text:E(l.start)}),l.chapter?.title?a("span",{text:l.chapter.title}):null)))}function u(){k.placeholder=t.settings.functionalities.perfectSearch?"Perfect Search \u2014 exact match":"Search the transcript\u2026",x(g),g.append(k,an(t)),k.value.trim()&&w(k.value)}return setTimeout(()=>k.focus({preventScroll:!0}),30),{root:f.root,refreshMode:u,focus:()=>k.focus()}}function an(t){let e=t.settings.functionalities.perfectSearch;return a("div.k-note",{text:e?"Case, spaces and punctuation all matter, and partial words are not matched.":"Case, spaces and punctuation are ignored; partial words match.",style:{marginTop:"6px"}})}function Gn(t){let e=t.transcript?.status;return e==="pending"?"The transcript is still downloading. Search will work in a moment.":e==="error"?`Transcript unavailable: ${t.transcript.error??"unknown error"}. Try Settings \u2192 Redownload transcript.`:"No transcript on this device for this video yet. Try Settings \u2192 Redownload transcript."}var de=["absolute","forward","fromEnd","backward"],G={absolute:{emoji:"\u2B06\uFE0F",label:"Jump to this exact time"},forward:{emoji:"\u27A1\uFE0F",label:"Skip forward by this much"},fromEnd:{emoji:"\u2B07\uFE0F",label:"This much before the end of the video"},backward:{emoji:"\u2B05\uFE0F",label:"Skip backward by this much"}};function ln(t){let e=de.indexOf(t);return de[(e+1)%de.length]}function cn({direction:t,amount:e,current:n=0,duration:o=0}){if(!Number.isFinite(e)||e<0)return null;let r;switch(t){case"forward":r=n+e;break;case"backward":r=n-e;break;case"fromEnd":r=o-e;break;default:r=e;break}return Ae(r,o)}function dn(t,e={}){let n=Ct(t);return st.filter(o=>{let r=e?.[o];return r===!0?!0:r===!1?!1:n.includes(o)})}function pn(t){let e="absolute",n={d:"",h:"",m:"",s:""},o=a("div.k-jump-units"),r=a("div.k-note"),i=p(G[e].emoji,{variant:"ghost icon",title:G[e].label,onClick:()=>{e=ln(e),i.textContent=G[e].emoji,i.title=G[e].label,k()}});i.classList.add("k-dir");let s=p("Jump",{variant:"primary",onClick:f});function c(){x(o);let m=dn(t.video.duration,t.settings.functionalities.jumpUnitOverrides);for(let w of m){let b=I({placeholder:w,value:n[w],onInput:y=>{n[w]=y,k()},onEnter:f});o.append(a("div.k-jump-unit",{},b))}m.length===0&&o.append(a("span.k-note",{text:"All time units are hidden \u2014 enable one in Settings \u2192 Functionalities."})),k()}function d(){let m=Me(n);return m===null?null:cn({direction:e,amount:m,current:t.player.currentTime,duration:t.video.duration})}function k(){let m=d();if(m===null){r.textContent=G[e].label,r.classList.remove("is-good"),s.disabled=!0;return}s.disabled=!1;let w=t.video.duration>0&&m>=t.video.duration-.001,b=m<=.001,y=w?" (end of video)":b?" (start of video)":"";r.textContent=`${G[e].label} \u2192 ${E(m)}${y}`,r.classList.add("is-good")}function f(){let m=d();m!==null&&t.navigateTo(m,{pause:t.settings.behaviour.pauseAfterJump})}let g=A({title:"Jump",onClose:()=>t.closePanel(),body:[a("div.k-jump-row",{},i,o,s),r,a("div.k-divider"),a("div.k-note",{text:"Values need not stay in range: 123 in the minutes box means 2h 3m, and decimals are kept."}),a("div.k-note",{},a("span.k-time",{text:`Now ${E(t.player.currentTime)}`}),t.video.duration?` of ${E(t.video.duration)}`:"")]});return c(),{root:g.root,refreshUnits:c}}function un(t){let e="all",n=[],o=[],r=a("div.k-chips"),i=a("div.k-list"),s=A({title:"Other Workspaces",wide:!0,onClose:()=>t.closePanel(),flush:!0,foot:[p("+ Add Category",{variant:"ghost",onClick:u}),p("Cancel",{variant:"ghost",onClick:()=>t.closePanel()})]}),c=a("div",{style:{padding:"10px 12px",borderBottom:"1px solid var(--k-border)"}},r);s.body.append(c,i);async function d(){n=await W(),o=(await Ve()).filter(h=>h.videoId!==t.videoId),k(),f()}function k(){x(r);let l=[{id:"all",name:"All Categories"},Z,...n];for(let h of l){let v=a("button.k-chip",{text:h.name,attrs:{type:"button"},on:{click:()=>{e=h.id,f(),k()}}});h.builtin&&v.classList.add("is-muted"),e===h.id&&v.classList.add("is-selected"),r.append(v)}}function f(){x(i);let l=e==="all"?o:o.filter(h=>(h.categoryId??null)===(e??null));if(l.length===0){i.append(U(o.length===0?"This is your only workspace so far.":"No workspaces in this category."));return}for(let h of l)i.append(g(h))}function g(l){let h=a("div.k-item-main",{},a("strong",{text:l.purpose||"(no purpose)"}),a("div.k-note",{text:l.title||l.videoId}));h.style.cursor="pointer",h.addEventListener("click",()=>w(l));let v=a("div.k-item-actions",{},p("Edit",{variant:"ghost",onClick:()=>b(l)}),p("Delete",{variant:"ghost danger",onClick:()=>y(l)}));return kt({head:[h,v],detail:()=>[m(l)]}).root}function m(l){let h=Bt(l),v=We(l),S=a("div.k-progress",{},a("i",{style:{width:`${h.percent.toFixed(1)}%`}})),B=a("div.k-chapter-bar");for(let N of l.chapters??[]){let ge=a("span.k-chapter-pip",{attrs:{title:N.title}});v.completed.includes(N)&&ge.classList.add("is-done"),B.append(ge)}let _=a("img.k-thumb",{attrs:{src:l.thumbnail,alt:""}});_.addEventListener("error",()=>{_.style.display="none"});let rt=a("span",{text:"checking\u2026"});Re(l.videoId).then(N=>{rt.textContent={ready:"On this device",pending:"Downloading\u2026",error:"Error",none:"Not on this device"}[N]??N});let jt=p("Redownload transcript",{variant:"ghost",onClick:async()=>{jt.disabled=!0,rt.textContent="Downloading\u2026";let N=await lt(l.videoId);await O(l.videoId,{transcript:{status:N.status,cueCount:N.cueCount,lang:N.lang,fetchedAt:N.fetchedAt,error:N.error}}),rt.textContent=N.status==="ready"?`On this device \u2014 ${N.cueCount} captions`:`Error \u2014 ${N.error}`,jt.disabled=!1}}),ke=a("span",{text:String(l.bookmarkCount??0)});return tt(l.videoId).then(N=>{ke.textContent=String(N)}),a("div.k-section",{},_,R([["Category",z(n,l.categoryId)],["Purpose",l.purpose||"\u2014"],["Video",l.title||l.videoId],["Bookmarks",ke],["Transcript",rt],["Last entered",l.lastVisit?.at?new Date(l.lastVisit.at).toLocaleString():"\u2014"],["Left at",a("span.k-time",{text:E(l.lastVisit?.time??0)})],["Completed",`${V(h.completed)} \xB7 ${h.percent.toFixed(0)}%`],["Remaining",V(h.remaining)],["Progress",S],["Chapters",v.total===0?"No chapters":`${v.completed.length} done, ${v.remaining.length} left`],["",v.total===0?null:B]]),a("div.k-row",{},jt))}function w(l){let h=a("img.k-thumb",{attrs:{src:l.thumbnail,alt:""}});h.addEventListener("error",()=>{h.style.display="none"});let{root:v}=T({title:l.purpose||"Open workspace",onClose:()=>t.closeModal(v),body:[a("div.k-video",{},h,a("div.k-title",{text:l.title||l.videoId})),l.lastVisit?.time?a("p.k-note",{},"You left this video at ",a("span.k-time",{text:E(l.lastVisit.time)}),"."):null],foot:[p("Cancel",{variant:"ghost",onClick:()=>t.closeModal(v)}),p("Go to Video",{variant:"primary",onClick:()=>t.goToWorkspace(l)})]});t.openModal(v)}function b(l){let h=l.categoryId??null,v=I({value:l.purpose??"",placeholder:"Purpose"}),S=p(z(n,h),{variant:"ghost",onClick:async()=>{h=await Ft(t,{heading:"Move to category"}),n=await W(),S.textContent=z(n,h)}}),{root:B}=T({title:"Edit workspace",onClose:()=>t.closeModal(B),body:[L("Purpose name",v),L("Category",a("div.k-row",{},S,p("Clear",{variant:"ghost",onClick:()=>{h=null,S.textContent=Z.name}}))),a("p.k-note",{text:"Clearing the category moves this workspace to Unspecified."})],foot:[p("Cancel",{variant:"ghost",onClick:()=>t.closeModal(B)}),p("Save",{variant:"primary",onClick:_})]});t.openModal(B),P(v);async function _(){await O(l.videoId,{purpose:v.value.trim(),categoryId:h}),t.closeModal(B),d()}}function y(l){let h=ht({title:"Delete workspace",message:"Are you sure you want to delete this workspace? Its bookmarks and its locally stored transcript will be removed too.",onCancel:()=>t.closeModal(h),onConfirm:async()=>{await je(l.videoId),t.closeModal(h),d()}});t.openModal(h)}async function u(){let l=I({placeholder:"Category name",onEnter:S=>v(S)}),{root:h}=T({title:"Add workspace category",onClose:()=>t.closeModal(h),body:[L("Name",l)],foot:[p("Cancel",{variant:"ghost",onClick:()=>t.closeModal(h)}),p("Add",{variant:"primary",onClick:()=>v(l.value)})]});t.openModal(h),P(l);async function v(S){await Lt(S),t.closeModal(h),d()}}return d(),{root:s.root,refresh:d}}var Qn={d:"d",h:"h",m:"m",s:"s"};function mn(t){let e=A({title:"Functionalities",onClose:()=>t.closePanel()}),n=a("div.k-row.is-wrap"),o=e.body;r();async function r(){let s=await J();x(o),o.append(a("div.k-section",{},a("h3",{text:"Search"}),Q({title:"Perfect Search",description:s?"Match the transcript exactly: case, spaces, punctuation and whole words.":"Premium only. Normal search stays forgiving about case, spaces and punctuation.",checked:t.settings.functionalities.perfectSearch&&s,disabled:!s,premium:!0,onChange:c=>t.updateSettings({functionalities:{perfectSearch:c}})}),Q({title:"Pause after a search jump",description:"Off by default \u2014 search results keep the video playing.",checked:t.settings.behaviour.pauseAfterSearch,onChange:c=>t.updateSettings({behaviour:{pauseAfterSearch:c}})})),a("div.k-divider"),a("div.k-section",{},a("h3",{text:"Jump time measurements"}),a("div.k-note",{text:"Green units appear in Jump. By default Kolveen picks them from the video's length; tap to pin one on or off."}),n,Q({title:"Pause after Jump",description:"On by default.",checked:t.settings.behaviour.pauseAfterJump,onChange:c=>t.updateSettings({behaviour:{pauseAfterJump:c}})})),a("div.k-divider"),a("div.k-section",{},a("h3",{text:"Bookmarks"}),Q({title:"Insta Bookmark",description:"Add Bookmark saves the current moment immediately \u2014 no name, no note, no category. It lands in Unspecified.",checked:t.settings.functionalities.instaBookmark,onChange:c=>t.updateSettings({functionalities:{instaBookmark:c}})}),Q({title:"Pause after opening a bookmark",description:"On by default \u2014 you usually want to look at the moment you saved.",checked:t.settings.behaviour.pauseAfterBookmark,onChange:c=>t.updateSettings({behaviour:{pauseAfterBookmark:c}})}))),i()}function i(){x(n);let s=Ct(t.video.duration),c=t.settings.functionalities.jumpUnitOverrides??{};for(let d of st){let k=c[d],f=k===!0?!0:k===!1?!1:s.includes(d),g=a("button.k-unit-pill",{text:Qn[d],attrs:{type:"button",title:f?`${d} is shown in Jump`:`${d} is hidden`},on:{click:async()=>{await t.updateSettings({functionalities:{jumpUnitOverrides:{[d]:!f}}}),i(),t.refreshJumpUnits?.()}}});f&&g.classList.add("is-on"),n.append(g)}n.append(p("Reset to automatic",{variant:"ghost",onClick:async()=>{await t.updateSettings({functionalities:{jumpUnitOverrides:{d:null,h:null,m:null,s:null}}}),i(),t.refreshJumpUnits?.()}}))}return{root:e.root}}function hn(t){let e=A({title:"Remaining Functions",onClose:()=>t.closePanel()}),n=t.workspace?.lastWatched??0,o=K(t.video.chapters,n);return e.body.append(a("div.k-section",{},a("h3",{text:"Last Watched"}),R([["Furthest point",a("span.k-time",{text:E(n)})],["Chapter",o?.title??null]]),a("div.k-row",{},p("Go to Last Watched",{variant:"primary",disabled:n<=0,onClick:()=>t.goToLastWatched()})),a("div.k-note",{text:"This is the furthest you have reached, not where you are now \u2014 jumping backwards does not lower it."})),a("div.k-divider"),Xn(t),a("div.k-divider"),Zn(t)),{root:e.root}}function Xn(t){let e=a("div.k-section"),n=p("Number",{variant:"ghost",onClick:()=>pe(t,o)});function o(){e.replaceChildren();let r=t.settings.repeat,i=r.enabled?r.mode==="infinite"?"Infinite loop":`${r.count} times`:"Off";n.textContent=r.enabled&&r.mode==="count"?`${r.count} times`:"Number",e.append(a("h3",{},"Repeat Video",a("span.k-badge",{text:"Premium"})),R([["Currently",i]]),a("div.k-row",{},p(r.enabled?"Turn off":"Turn on",{variant:r.enabled?"ghost":"primary",onClick:async()=>{await t.requirePremium("Repeat Video")&&(await t.updateSettings({repeat:{enabled:!r.enabled}}),t.applyRepeat(),o())}}),n,p("Infinite Loop",{variant:"ghost",onClick:async()=>{await t.requirePremium("Repeat Video")&&(await t.updateSettings({repeat:{enabled:!0,mode:"infinite"}}),t.applyRepeat(),o())}})))}return o(),e}function pe(t,e){let n=I({type:"text",placeholder:"How many times?",value:t.settings.repeat.mode==="count"?String(t.settings.repeat.count):"",onEnter:()=>r()}),{root:o}=T({title:"Repeat this video",onClose:()=>t.closeModal(o),body:[L("Number of repeats",n)],foot:[p("Infinite Loop",{variant:"ghost",onClick:i}),p("Add",{variant:"primary",onClick:r})],splitFoot:!0});t.openModal(o),P(n);async function r(){if(!await t.requirePremium("Repeat Video")){t.closeModal(o);return}let s=Math.max(1,Math.floor(Number.parseFloat(n.value)||0));!Number.isFinite(s)||s<1||(await t.updateSettings({repeat:{enabled:!0,mode:"count",count:s}}),t.applyRepeat(),t.closeModal(o),e?.())}async function i(){if(!await t.requirePremium("Repeat Video")){t.closeModal(o);return}await t.updateSettings({repeat:{enabled:!0,mode:"infinite"}}),t.applyRepeat(),t.closeModal(o),e?.()}}function Zn(t){let e=a("div.k-note",{text:"Opens Google's own YouTube History controls in a new tab, where watch history can be paused or resumed."}),n=p("Quick History",{variant:"primary",onClick:()=>t.openQuickHistory()});return J().then(o=>{n.disabled=!o}),a("div.k-section",{},a("h3",{},"Quick History",a("span.k-badge",{text:"Premium"})),a("div.k-row",{},n),e)}X();function fn(t){let e=A({title:"Displacement",wide:!0,onClose:()=>t.closePanel()}),n=[...t.settings.displacement.menu],o=[...t.settings.displacement.remaining],r=null,i=a("div.k-dropzone",{dataset:{zone:"menu"}}),s=a("div.k-dropzone",{dataset:{zone:"remaining"}});e.body.append(a("div.k-section",{},a("h3",{text:"Menu Viewer"}),a("div.k-note",{text:"This is your Kolveen menu, left to right. The K button always sits at the right-hand end."}),i),a("div.k-divider"),a("div.k-section",{},a("h3",{text:"Remaining Functions"}),a("div.k-note",{text:"Out of the menu, but still available here in Settings."}),s),a("div.k-row",{},p("Reset to defaults",{variant:"ghost",onClick:async()=>{n=[...at],o=[...yt],await g()}})));function c(m,w){let b=$[m];if(!b)return null;let y=a("div.k-drag",{attrs:{draggable:"true",title:b.title},dataset:{id:m,zone:w}},a("span",{text:b.label}),b.premium?a("span.k-badge",{text:"Premium"}):null,b.fixed?a("span.k-pin",{text:"pinned"}):null);return y.addEventListener("dragstart",u=>{r={id:m,from:w},y.classList.add("is-dragging"),u.dataTransfer.effectAllowed="move",u.dataTransfer.setData("text/plain",m)}),y.addEventListener("dragend",()=>{y.classList.remove("is-dragging"),r=null;for(let u of[i,s])u.classList.remove("is-over")}),y}function d(){x(i);for(let m of n)i.append(c(m,"menu"));x(s),o.length===0&&s.append(a("span.k-note",{text:"Everything is in the menu."}));for(let m of o)s.append(c(m,"remaining"))}function k(m,w,b){let y=[...m.querySelectorAll(".k-drag:not(.is-dragging)")];for(let u=0;u<y.length;u+=1){let l=y[u].getBoundingClientRect();if(b>=l.top&&b<=l.bottom&&w<l.left+l.width/2||b<l.top)return u}return y.length}function f(m,w){m.addEventListener("dragover",b=>{r&&(w==="remaining"&&$[r.id]?.fixed||(b.preventDefault(),b.dataTransfer.dropEffect="move",m.classList.add("is-over")))}),m.addEventListener("dragleave",b=>{b.target===m&&m.classList.remove("is-over")}),m.addEventListener("drop",async b=>{if(!r||w==="remaining"&&$[r.id]?.fixed)return;b.preventDefault(),m.classList.remove("is-over");let{id:y,from:u}=r,l=w==="menu"?n:o,h=u==="menu"?n:o,v=k(m,b.clientX,b.clientY),S=h.indexOf(y);S!==-1&&h.splice(S,1);let B=h===l&&S!==-1&&S<v?v-1:v;l.splice(Math.max(0,Math.min(B,l.length)),0,y),r=null,await g()})}async function g(){await t.updateSettings({displacement:{menu:n,remaining:o}}),n=[...t.settings.displacement.menu],o=[...t.settings.displacement.remaining],d(),t.rebuildMenu()}return f(i,"menu"),f(s,"remaining"),d(),{root:e.root}}var to=[["light","Light","Always light, even over a dark player."],["dark","Dark","Always dark \u2014 closest to YouTube's player chrome."],["system","System","Follow your operating system."]];function kn(t){let e=A({title:"Appearance",onClose:()=>t.closePanel()}),n=a("div.k-section");function o(){x(n);let r=t.settings.appearance.theme;for(let[i,s,c]of to){let d=a("button.k-chip",{text:s,attrs:{type:"button",title:c},on:{click:async()=>{await t.updateSettings({appearance:{theme:i}}),t.applyTheme(),o()}}});r===i&&d.classList.add("is-selected"),n.append(a("div.k-row",{},d,a("span.k-note",{text:c})))}}return o(),e.body.append(a("div.k-section",{},a("h3",{text:"Theme"}),n),a("div.k-note",{text:"Applies to every Kolveen surface: the menu, popups, dropdowns, Search, Jump, Bookmarks, Workspaces and Settings."})),{root:e.root}}function gn(t){let e=A({title:"Settings",onClose:()=>t.closePanel(),flush:!0}),n=a("div.k-menu-list"),o=[["Other Workspaces","Open, edit and delete your other workspaces",()=>t.openPanelNode(un(t))],["Functionalities","Perfect Search, Jump units, Insta Bookmark",()=>t.openPanelNode(mn(t))],["Remaining Functions","Last Watched, Repeat Video, Quick History",()=>t.openPanelNode(hn(t))],["Displacement","Choose which functions appear in the menu, and in what order",()=>t.openPanelNode(fn(t))],["Appearance","Light, dark or system",()=>t.openPanelNode(kn(t))]];for(let[r,i,s]of o){let c=p("",{onClick:s});c.append(a("div",{style:{textAlign:"left"}},a("strong",{text:r}),a("div.k-note",{text:i}))),n.append(c)}return e.body.append(n,a("div.k-divider"),eo(t)),{root:e.root}}function eo(t){let e=t.workspace;if(!e)return a("div.k-empty",{text:"No workspace for this video."});let n=Bt(e),o=t.transcript?.status??"none",r={ready:`Ready \u2014 ${t.transcript?.cueCount??0} captions${t.transcript?.lang?` (${t.transcript.lang})`:""}`,pending:"Downloading\u2026",error:`Error \u2014 ${t.transcript?.error??"unavailable"}`,none:"Not on this device"}[o],i=p("Redownload transcript",{variant:"ghost",onClick:async()=>{i.disabled=!0,i.textContent="Downloading\u2026",await t.redownloadTranscript(),i.disabled=!1,i.textContent="Redownload transcript",s.textContent=t.transcript?.status==="ready"?`Ready \u2014 ${t.transcript.cueCount} captions`:`Error \u2014 ${t.transcript?.error??"unavailable"}`}}),s=a("span",{text:r});return a("div.k-section",{style:{padding:"12px"}},a("h3",{text:"This workspace"}),R([["Purpose",e.purpose||"\u2014"],["Category",t.workspaceCategoryName??"Unspecified"],["Bookmarks",String(e.bookmarkCount??0)],["Transcript",s],["Progress",`${V(n.completed)} of ${V(n.duration)} \xB7 ${n.percent.toFixed(0)}%`]]),a("div.k-row",{},i))}var no=5e3,oo="https://myactivity.google.com/product/youtube",Vt=class{constructor({videoId:e,playerEl:n}){this.videoId=e,this.playerEl=n,this.player=new pt(n),this.host=new mt(n),this.menu=new St(this,this.host),this.history=new It,this.workspace=null,this.transcript=null,this.settings=null,this.video={title:"",channel:"",duration:0,thumbnail:Pt(e),chapters:[]},this.panelStack=[],this.modals=[],this.menuOpen=!1,this.ready=!1,this.destroyed=!1,this.disposers=[],this.lastSavedAt=0}async start(){this.settings=await xt(),this.host.setTheme(this.settings.appearance.theme),this.#a(),this.#i(),this.#t(),await this.#e(),this.workspace=await ne(this.videoId),this.workspace&&await this.#n(),this.applyRepeat(),this.ready=!0,this.#t()}destroy(){this.destroyed=!0;for(let e of this.disposers)e();this.disposers.length=0,this.player.destroy(),this.host.destroy()}async#e(){let e=null;try{e=await Mt()}catch{e=null}let n=e?.duration||this.player.duration;this.video={title:e?.title||document.title.replace(/ - YouTube$/,""),channel:e?.channel??"",duration:n,thumbnail:e?.thumbnail||Pt(this.videoId),chapters:Fe(e?.chapters??[],n),captionTracks:e?.captionTracks??[],isLive:!!e?.isLive}}async#n(){this.transcript=await Zt(this.videoId);let e=await tt(this.videoId),n=await W();this.workspaceCategoryName=z(n,this.workspace.categoryId);let o={bookmarkCount:e};this.video.duration&&this.video.duration!==this.workspace.duration&&(o.duration=this.video.duration),this.video.title&&this.video.title!==this.workspace.title&&(o.title=this.video.title),this.video.chapters.length&&(o.chapters=this.video.chapters),this.workspace=await O(this.videoId,o),this.workspace.transcript?.status===H.pending&&!this.transcript&&this.#o()}get engaged(){return this.panelStack.length>0||this.modals.length>0}#t(){this.host.setBarVisible(this.player.controlsVisible||this.engaged)}#a(){this.disposers.push(this.player.onControlsChange(()=>this.#t()));let e=o=>{this.playerEl.contains(o.target)||this.closeEverything()};document.addEventListener("pointerdown",e,!0),this.disposers.push(()=>document.removeEventListener("pointerdown",e,!0));let n=o=>{o.key==="Escape"&&(this.modals.length?this.closeModal(this.modals.at(-1)):this.panelStack.length?this.closePanel():this.menuOpen&&this.setMenuOpen(!1))};document.addEventListener("keydown",n),this.disposers.push(()=>document.removeEventListener("keydown",n))}#i(){this.disposers.push(this.player.onTimeUpdate(e=>{if(!this.workspace)return;let n=Date.now();n-this.lastSavedAt<no||(this.lastSavedAt=n,oe(this.videoId,e).then(o=>{o&&(this.workspace=o)}))}))}async onLogoClick(){if(this.ready){if(!this.workspace){await this.createWorkspaceFlow();return}this.setMenuOpen(!this.menuOpen)}}setMenuOpen(e){this.menuOpen=!!e,this.menu.setOpen(this.menuOpen),this.menuOpen||this.closePanel({all:!0}),this.#t()}rebuildMenu(){this.menuOpen&&this.menu.rebuild()}openNamedPanel(e){let n={search:()=>sn(this),jump:()=>pn(this),bookmarks:()=>Xe(this),settings:()=>gn(this)}[e];if(!n)return;this.closePanel({all:!0});let o=n();this.currentPanelName=e,e==="search"&&(this.searchView=o),e==="jump"&&(this.jumpView=o),this.openPanelNode(o)}openPanelNode(e){let n=this.panelStack.at(-1);n&&n.root.remove(),this.panelStack.push(e),this.host.panels.append(e.root),this.#t()}closePanel({all:e=!1}={}){if(this.panelStack.pop()?.root.remove(),e){for(let o of this.panelStack)o.root.remove();this.panelStack.length=0}else{let o=this.panelStack.at(-1);o&&this.host.panels.append(o.root)}this.#t()}openModal(e){this.modals.push(e),this.host.panels.append(e),this.#t()}closeModal(e){e?.remove(),this.modals=this.modals.filter(n=>n!==e),this.#t()}closeEverything(){for(let e of this.modals)e.remove();this.modals=[],this.closePanel({all:!0}),this.setMenuOpen(!1)}navigateTo(e,{pause:n=!1,recordHistory:o=!0}={}){o&&this.history.recordDeparture(this.player.currentTime),this.player.seek(e,{pause:n}),this.menu.refreshNav(),this.workspace&&oe(this.videoId,e).then(r=>{r&&(this.workspace=r)})}goBack(){let e=this.history.goBack(this.player.currentTime);e!==null&&(this.player.seek(e,{pause:!1}),this.menu.refreshNav())}goForward(){let e=this.history.goForward(this.player.currentTime);e!==null&&(this.player.seek(e,{pause:!1}),this.menu.refreshNav())}goToLastWatched(){let e=this.workspace?.lastWatched??0;e<=0||this.navigateTo(e,{pause:this.settings.behaviour.pauseAfterJump})}goToWorkspace(e){window.location.href=`https://www.youtube.com/watch?v=${encodeURIComponent(e.videoId)}`}openQuickHistory(){chrome.runtime.sendMessage({type:"KOLVEEN_OPEN_TAB",url:oo})}async createWorkspaceFlow(){let e=await dt("workspace",{duration:this.video.duration});if(!e.allowed){Ut(this,{title:"Not available on the Free plan",message:e.reason});return}let n=await Ge(this,{video:this.video});if(!n)return;this.workspace=await $e({videoId:this.videoId,purpose:n.purpose,categoryId:null,video:this.video}),await Je(),this.#o();let o=await Ft(this);this.workspace=await O(this.videoId,{categoryId:o});let r=await W();this.workspaceCategoryName=z(r,o),this.setMenuOpen(!0)}#o(){O(this.videoId,{transcript:{status:H.pending,error:null}}),lt(this.videoId,{tracks:this.video.captionTracks}).then(async e=>{this.destroyed||(this.transcript=e,this.workspace=await O(this.videoId,{transcript:{status:e.status,cueCount:e.cueCount,lang:e.lang,fetchedAt:e.fetchedAt,error:e.error}}))})}async redownloadTranscript(){let e=await lt(this.videoId,{tracks:this.video.captionTracks});return this.transcript=e,this.workspace=await O(this.videoId,{transcript:{status:e.status,cueCount:e.cueCount,lang:e.lang,fetchedAt:e.fetchedAt,error:e.error}}),e}async addBookmarkFlow(){if(!this.workspace)return;let e=await dt("bookmark");if(!e.allowed){Ut(this,{title:"Bookmark limit reached",message:e.reason});return}let n=this.player.currentTime;if(this.settings.functionalities.instaBookmark){let r=Ot({time:n,duration:this.video.duration,chapters:this.video.chapters,cues:this.transcript?.cues??[]});await ie(this.videoId,{name:"",categoryId:null,note:"",moment:r}),await le(),await this.#r(),this.#s(n);return}this.bookmarkSeq=await tt(this.videoId);let o=await Qe(this,{time:n});o&&(await ie(this.videoId,o),await le(),await this.#r())}#s(e){let{root:n}=T({title:"Bookmark saved",onClose:()=>this.closeModal(n),body:[a("p.k-note",{},"Saved at ",a("span.k-time",{text:E(e)})," in Unspecified.")],foot:[p("OK",{variant:"primary",onClick:()=>this.closeModal(n)})]});this.openModal(n),setTimeout(()=>this.closeModal(n),1600)}async#r(){let e=await tt(this.videoId);this.workspace=await O(this.videoId,{bookmarkCount:e}),this.rebuildMenu()}async setBookmarkCount(e){this.workspace=await O(this.videoId,{bookmarkCount:e}),this.rebuildMenu()}async updateSettings(e){return this.settings=await Jt(e),this.settings}applyTheme(){this.host.setTheme(this.settings.appearance.theme)}applyRepeat(){this.player.setRepeat(this.settings.repeat)}refreshJumpUnits(){this.jumpView?.refreshUnits?.()}refreshSearchMode(){this.searchView?.refreshMode?.(),this.rebuildMenu()}openRepeatDialog(){pe(this,()=>this.rebuildMenu())}async requirePremium(e){return await J()?!0:(Ut(this,{title:`${e} is Premium`,message:`${e} is part of Kolveen Premium ($4.99/month).`}),!1)}};function ue(t){let e;try{e=new URL(t)}catch{return null}if(!/(^|\.)youtube\.com$/.test(e.hostname)||e.pathname.startsWith("/shorts/")||e.pathname!=="/watch")return null;let n=e.searchParams.get("v");return n&&/^[\w-]{6,20}$/.test(n)?n:null}q();X();var F=null,fe=null,me=!1;function ro({timeout:t=2e4}={}){return new Promise(e=>{let n=Date.now(),o=()=>{let r=Wt(),i=_t(r);if(r&&i&&Number.isFinite(i.duration)&&i.duration>0){e({playerEl:r,videoEl:i});return}if(Date.now()-n>t){e(r&&i?{playerEl:r,videoEl:i}:null);return}setTimeout(o,250)};o()})}function he(){F?.destroy(),F=null,fe=null}async function $t(){let t=ue(window.location.href);if(!t){he();return}if(!(t===fe&&F)&&!me){me=!0,he();try{let e=await ro();if(!e||ue(window.location.href)!==t)return;F=new Vt({videoId:t,playerEl:e.playerEl}),fe=t,await F.start()}catch(e){console.warn("[Kolveen] failed to start on this video:",e),he()}finally{me=!1}}}function ao(){Xt(),document.addEventListener("yt-navigate-finish",()=>$t()),window.addEventListener("popstate",()=>$t());let t=window.location.href;setInterval(()=>{window.location.href!==t&&(t=window.location.href,$t())},700),Se((e,n)=>{n!=="sync"||!e[C.settings]||(Gt(e[C.settings].newValue),F&&(F.settings=null,Promise.resolve().then(()=>(X(),Ee)).then(async({getSettings:o})=>{F&&(F.settings=await o({fresh:!0}),F.applyTheme(),F.rebuildMenu())})))}),$t()}ao();})();
