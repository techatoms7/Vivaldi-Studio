// Vivaldi Studio Windhawk Edition 0.2.1 | No network requests or remote dependencies
(()=>{
"use strict"
if(window!==window.top||window.__vivaldiStudio)return
window.__vivaldiStudio=true
function grid(n,width,c){
  const fit=Math.max(1,Math.floor((width+c.gap)/(c.min+c.gap)))
  const cols=c.rows?Math.ceil(n/c.rows):fit
  return Math.max(1,Math.min(fit,cols,n))
}
function stacks(tabs){
  const data=t=>{
    try{
      let d=t.vivExtData||t.extData||{}
      return (typeof d==='string'?JSON.parse(d):d)||{}
    }catch{return {}}
  }
  const current=tabs.find(t=>t.active)
  if(!current)return []
  const ws=data(current).workspaceId??null
  const groups=new Map()
  for(const t of tabs){
    const d=data(t)
    if((d.workspaceId??null)!==ws || !d.group || t.windowId!==current.windowId)continue
    if(!groups.has(d.group))groups.set(d.group,{id:d.group,tabs:[]})
    const g=groups.get(d.group)
    g.tabs.push(t)
    if(typeof d.groupTitle==='string'&&d.groupTitle.trim())g.title=d.groupTitle
    if(/^#[0-9a-f]{6}$/i.test(d.groupColor))g.color=d.groupColor
  }
  return [...groups.values()].filter(g=>g.tabs.length>1)
}
function preference(c){
  const material=c.enabled?['Original','Acrylic','Mica','Mica Alt'].indexOf(c.material):0
  return 'VS1:'+Math.max(0,material)+':'+Number(!!c.customFrame)
}
async function sendPreference(handle,c){
  const file=await handle.getFile()
  if(file.name!=='backdrop.txt'||file.size!==7||!/^VS1:[0-3]:[01]$/.test(await file.text()))
    throw Error('Choose the backdrop.txt created by Studio.ps1.')
  const stream=await handle.createWritable()
  try{await stream.write(preference(c));await stream.close()}
  catch(e){try{await stream.abort()}catch{}throw e}
}
const schema={
  "Layout":[
    ["enabled","Enable Studio",true],
    ["layout","Browser layout","Classic",["Classic","Zen","Compact"]],
    ["controls","Compact window buttons",false],
    ["round","Page corners",12,0,26],
    ["inset","Page inset",6,0,18]
  ],
  "Windhawk · Windows 11":[
    ["material","Windows backdrop","Acrylic",["Original","Acrylic","Mica","Mica Alt"]],
    ["customFrame","Try custom frame (experimental)",false],
    ["clearFrame","Clear theme backing (experimental)",false]
  ],
  "Glass & motion":[
    ["glass","Theme glass",true],
    ["opacity","Theme tint %",45,10,100],
    ["blur","Background blur",18,0,36],
    ["speed","Motion in ms",200,0,600],
    ["scale","Tile hover %",103,100,108]
  ],
  "Essentials":[
    ["pins","Style pinned tabs",true],
    ["rows","Visible rows · 0 for Auto",2,0,12],
    ["min","Minimum tile width",52,36,110],
    ["height","Tile height",41,30,72],
    ["icon","Favicon size",22,14,34],
    ["gap","Tile spacing",6,0,16],
    ["radius","Tile corners",12,0,22]
  ],
  "Stack folders":[
    ["folders","Show stack shortcuts",true],
    ["match","Match Essentials columns",true],
    ["labels","Show folder names",true],
    ["colors","Use stack colors",true],
    ["columns","Maximum unmatched columns",4,1,8]
  ]
}
const defaults=Object.fromEntries(Object.values(schema).flat().map(([k,,v])=>[k,v]))
function normalize(raw){
  const result={...defaults}
  for(const [key,,def,a,b] of Object.values(schema).flat()){
    const val=raw?.[key]
    if(typeof val!==typeof def)continue
    if(typeof def==='number'){
      if(Number.isFinite(val))result[key]=Math.max(a,Math.min(b,Math.round(val)))
    }else if(!Array.isArray(a)||a.includes(val))result[key]=val
  }
  return result
}
function start(){
if(!document.querySelector("#browser"))return false
const style=document.createElement("style");style.textContent="#browser.vs-on #webview-container {\n  margin:var(--vs-inset)!important;border-radius:var(--vs-round)!important;overflow:hidden;\n}\n#browser.vs-glass :is(#tabs-tabbar-container:is(.left,.right),.UrlBar,.toolbar-mainbar) {\n  background:color-mix(in srgb,var(--colorBg,#242434) var(--vs-opacity), transparent)!important;\n  backdrop-filter:blur(var(--vs-blur)) saturate(125%);\n  box-shadow:none!important;\n}\n#browser.vs-glass #tabs-tabbar-container:is(.left,.right) #tabs-container {background:transparent!important}\n#browser.vs-on #tabs-tabbar-container:is(.left,.right) .tab {\n  border-radius:var(--vs-radius)!important;\n  transition:background-color var(--vs-speed),box-shadow var(--vs-speed)\n}\n#browser.vs-on .UrlBar-AddressField {border-radius:var(--vs-radius)!important}\n#browser.vs-buttons #header .window-buttongroup {align-items:center;gap:3px;padding-right:8px}\n#browser.vs-buttons #header .window-buttongroup button {width:20px!important;height:20px!important;min-width:20px!important;border-radius:5px}\n#browser.vs-buttons #header .window-buttongroup button svg {width:12px!important;height:12px!important}\n#browser .vs-grid {\n  display:grid!important;grid-template-columns:repeat(var(--vs-count),minmax(0,1fr))!important;\n  grid-auto-rows:var(--vs-height);gap:var(--vs-gap)!important;padding:4px!important;\n  flex:none!important;overflow-y:auto!important;overflow-x:hidden!important;\n  height:auto!important;max-height:min(var(--vs-limit),45vh)!important;\n}\n#browser .vs-grid > * {\n  position:relative!important;transform:none!important;translate:none!important;inset:auto!important;\n  min-width:0!important;width:100%!important;height:var(--vs-height)!important;margin:0!important;\n}\n#browser .vs-grid .tab {width:100%!important;inset:0!important;height:100%!important;margin:0!important}\n#browser .vs-grid .tab-header {padding:0!important;justify-content:center!important;flex:1!important}\n#browser .vs-grid .tab-header :is(.title,.close) {display:none!important}\n#browser .vs-grid .favicon,#browser .vs-grid .favicon img {\n  width:var(--vs-icon)!important;height:var(--vs-icon)!important;min-width:var(--vs-icon)!important;\n  margin:0!important;padding:0!important;flex:none!important;object-fit:contain;\n}\n#browser .vs-grid > *:hover,.vs-folders .vs-tile:hover {scale:var(--vs-scale);z-index:1}\n#browser .vs-grid > *,.vs-folders button {transition:scale var(--vs-speed),background-color var(--vs-speed)}\n.vs-folders {\n  padding:4px;display:grid;gap:var(--vs-gap);flex:0 0 auto;max-height:32vh;overflow:auto;\n  grid-template-columns:repeat(var(--vs-cols),minmax(0,1fr));width:100%;align-content:start\n}\n.vs-folders:empty {display:none}\n.vs-folders button {\n  display:flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;\n  font:inherit;color:inherit;border:none;padding:4px;min-width:0;overflow:hidden;\n  background:color-mix(in srgb,currentColor 8%,transparent);\n  border-radius:var(--vs-radius);height:var(--vs-height)\n}\n.vs-folders span {white-space:nowrap;text-overflow:ellipsis;overflow:hidden}\n.vs-folders .vs-tile:before {content:\"\";flex:none;width:16px;height:13px;background:var(--vs-color,currentColor);clip-path:polygon(0 0,40% 0,55% 20%,100% 20%,100% 100%,0 100%);border-radius:3px}\n.vs-folders .vs-tile:after {content:\"›\";font-size:16px}\n.vs-folders .vs-tile[aria-expanded=true]:after {rotate:90deg}\n.vs-folders section,.vs-folders button[aria-expanded=true],.vs-folders button:hover {\n  background:color-mix(in srgb,var(--vs-color,currentColor) 18%,transparent)\n}\n.vs-folders section {grid-column:1/-1;padding:4px;border-radius:var(--vs-radius);animation:vs-open var(--vs-speed) ease-out}\n.vs-folders section button {height:32px;justify-content:start;width:100%;padding-inline:10px;background:transparent}\n.vs-folders section button[aria-current=true] {background:var(--colorHighlightBg);color:var(--colorHighlightFg)}\n@keyframes vs-open {from{opacity:.2;transform:translateY(-4px)}}\n#browser.vs-zen .vs-bar {position:fixed!important;top:var(--vs-y)!important;left:var(--vs-x)!important;width:var(--vs-width)!important;z-index:15;min-width:0!important}\n#browser.vs-zen .vs-bar .UrlBar-AddressField {min-width:60px!important;flex:1}\n#browser.vs-zen .vs-bar :is(.extensions-wrapper,.UrlBar-SearchField) {display:none!important}\n.vs-space {flex:none;pointer-events:none}\n#browser.vs-compact #tabs-tabbar-container:is(.left,.right):not(:hover):not(:focus-within) {\n  width:54px!important;min-width:54px!important;overflow:hidden!important\n}\n#browser.vs-compact #tabs-tabbar-container:not(:hover):not(:focus-within) :is(.title,.vs-folders) {display:none!important}\n@media(prefers-reduced-motion:reduce){#browser.vs-on{--vs-speed:0ms!important;--vs-scale:1!important}}\n#browser.vs-clear,#browser.vs-clear #main,#browser.vs-clear #header,\n#browser.vs-clear #main > .inner {background:transparent!important}\n#browser.vs-clear #webview-container {background:var(--colorBg,#262633)!important}\n\n.vs-launcher{appearance:none;display:inline-flex;align-items:center;justify-content:center;flex:none;align-self:center;padding:0 8px;margin:0 4px;height:26px;cursor:pointer;border:1px solid #a69be050;background:#7661be29;color:inherit;border-radius:8px;font:600 12px \"Segoe UI\",sans-serif;-webkit-app-region:no-drag}\n.vs-launcher:hover{background:#9076ff55}\nbody>.vs-launcher{position:fixed;right:10px;bottom:10px;z-index:2147483647;background:#373056;color:white}\n";document.head.append(style)
const key='vivaldi-studio.v1'
function read(){
  try{return normalize(JSON.parse(localStorage.getItem(key)))}catch{return {...defaults}}
}
let cfg=read(),panel,linkedFile
function save(next){
  cfg=normalize(next)
  try{localStorage.setItem(key,JSON.stringify(cfg))}catch{console.warn('Studio settings are temporary')}
  apply()
}
function el(tag,cls,label,doc=document){
  const e=doc.createElement(tag)
  if(cls)e.className=cls
  if(label!=null)e.textContent=label
  return e
}
function showSettings(detach=false){
  if(panel?.tagName==='DIALOG'&&!panel.open){panel.remove();panel=null}
  if(panel?.isConnected&&!panel.ownerDocument.defaultView?.closed){panel.ownerDocument.defaultView.focus();return}
  let win
  if(detach)try{win=window.open('about:blank','_blank','popup,width=490,height=720')}catch{}
  try{if(!win?.document?.body)win=null}catch{win=null}
  const doc=win?.document||document
  if(win)doc.title='Vivaldi Studio'
  panel=el(win?'div':'dialog','',null,doc)
  doc.body.append(panel)
  const host=win?panel:panel.appendChild(doc.createElement('div'))
  const root=host.attachShadow({mode:'open'})
  if(win)doc.body.style.cssText='margin:0;background:#171823'
  else{
    panel.style.cssText='padding:0;border:0;border-radius:18px;max-height:85vh;overflow:auto;position:fixed;inset:0;margin:auto;max-width:95vw;width:min(460px,95vw);background:#171823'
    panel.setAttribute("aria-label","Vivaldi Studio")
    panel.showModal()
    const d=panel
    d.onclose=()=>{d.remove();if(panel===d)panel=null}
  }
  function draw(){
    root.replaceChildren()
    const add=(p,t,v)=>p.appendChild(el(t,'',v,doc))
    add(root,'style',`
      main{color-scheme:dark;color:#edeef8;font:14px "Segoe UI",sans-serif;background:#171823;padding:24px}
      h1{font-size:23px;letter-spacing:-.6px;margin:0}p{color:#b2b4c9;line-height:1.5}
      h2{font-size:14px;margin:22px 0 9px;color:#c1afff}
      section{border:1px solid #ffffff12;background:#232533;padding:5px 14px;border-radius:14px}
      label,footer{display:flex;gap:8px;align-items:center;justify-content:space-between;min-height:39px}
      span{flex:1}output{width:28px;text-align:right;font-variant-numeric:tabular-nums}
      input{accent-color:#b198ff;max-width:32%}input[type=checkbox]{width:18px;height:18px}
      button,select{background:#37394e;border:0;color:white;padding:8px 12px;border-radius:8px;cursor:pointer}
      footer{margin-top:20px}button:last-child{background:#beafff;color:#231a39}
    `)
    const body=add(root,'main')
    add(body,'h1','Vivaldi Studio · 0.2.1')
    if(!win)add(body,'button','Open in separate window').onclick=()=>{
      const current=panel
      current.close();current.remove();panel=null
      showSettings(true)
    }
    add(body,'p','Browser changes apply immediately. Save Windows settings separately. Ctrl + Alt + Shift + V opens Studio. Use Classic to restore the top toolbar.')
    for(const [name,items] of Object.entries(schema)){
      add(body,'h2',name)
      const box=add(body,'section')
      for(const [k,title,def,a,b] of items){
        const line=add(box,'label')
        add(line,'span',title)
        const input=add(line,Array.isArray(a)?'select':'input')
        let output
        if(Array.isArray(a))for(const opt of a)add(input,'option',opt)
        else if(typeof def==='boolean'){
          input.type='checkbox';input.checked=cfg[k]
        }else{
          input.type='range';input.min=a;input.max=b
          output=add(line,'output',cfg[k])
        }
        input.value=cfg[k]
        input.oninput=()=>{
          const val=output?input.valueAsNumber:input.type==='checkbox'?input.checked:input.value
          if(output)output.textContent=val
          save({...cfg,[k]:val})
        }
      }
      if(name.startsWith('Windhawk')){
        const hint=add(box,'p','Choose Documents → Vivaldi Studio → backdrop.txt on first save. This affects all Vivaldi windows. Original restores the native default.')
        const btn=add(box,'button','Save Windows backdrop')
        btn.onclick=async()=>{
          btn.disabled=true
          const host=doc.defaultView
          const target=cfg
          try{
            if(!linkedFile){
              if(!host?.showOpenFilePicker)throw Error('File picker unavailable. Use the Windhawk settings fallback in the README.')
              const [file]=await host.showOpenFilePicker({startIn:'documents',multiple:false,types:[{description:'Studio settings',accept:{'text/plain':['.txt']}}]})
              linkedFile=file
            }
            await sendPreference(linkedFile,target)
            hint.textContent='Saved '+(target.enabled?target.material:'Original')+'. Windhawk must be enabled and reading Studio preferences.'
          }catch(e){
            linkedFile=null
            hint.textContent=e.name==='AbortError'?'Save canceled.':e.message
          }finally{btn.disabled=false}
        }
      }
    }
    const status=add(body,'p')
    const report=()=>{status.textContent=[
      side?'Vertical sidebar detected':'Vertical sidebar inactive',
      pin?pin.childElementCount+' pinned items':'Pinned grid inactive',
      groups.length+' stack shortcuts',
      cfg.layout==='Zen'&&!bar?'Toolbar unavailable — use Classic':''
    ].filter(Boolean).join(' · ')}
    report()
    body.addEventListener('input',()=>setTimeout(report,200))
    const foot=add(body,'footer')
    add(foot,'button','Reset defaults').onclick=()=>{save(defaults);draw()}
    add(foot,'button','Done').onclick=()=>win?win.close():panel.close()
  }
  draw()
  const opened=panel
  if(win)win.addEventListener('pagehide',()=>{if(panel===opened)panel=null},{once:true})
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey&&e.altKey&&e.shiftKey&&e.code==='KeyV'&&!e.repeat){
    e.preventDefault();e.stopPropagation();showSettings()
  }
},true)
window.addEventListener('storage',e=>{if(e.key===key){cfg=read();apply()}})
const browser=document.querySelector('#browser')
const qs=s=>browser.querySelector(s)
// Keep the settings entry independent of tab strip and toolbar mounting.
const launcher=el('button','vs-launcher','Studio')
launcher.type='button'
launcher.title='Vivaldi Studio (Ctrl + Alt + Shift + V)'
launcher.setAttribute('aria-label','Open Vivaldi Studio')
launcher.onclick=()=>showSettings()
function mountLauncher(){
  const target=browser.querySelector('.UrlBar-AddressField')?.closest('.UrlBar,.toolbar-mainbar')
  const parent=target||document.body
  if(launcher.parentNode!==parent)parent.append(launcher)
}
mountLauncher()
new MutationObserver(()=>{if(!launcher.isConnected||launcher.parentNode===document.body)mountLauncher()})
  .observe(browser,{childList:true,subtree:true})
const strip=el('div','vs-folders'),space=el('div','vs-space')
let side,bar,pin,groups=[],expanded=null,signature='',frame=0,revision=0
function render(cols){
  const count=groups.length===1?1:Math.max(1,cols)
  const sig=JSON.stringify([count,expanded,cfg.labels,cfg.colors,groups.map(g=>[g.id,g.title,g.color,g.tabs.map(t=>[t.id,t.title,t.active])])])
  if(signature===sig)return
  signature=sig
  strip.replaceChildren()
  strip.style.setProperty('--vs-cols',count)
  let panel
  groups.forEach((g,i)=>{
    const name=g.title||g.tabs[0].title||'Stack '+(i+1)
    const tile=el('button','vs-tile')
    const open=expanded===g.id
    tile.title=name+' ('+g.tabs.length+')'
    tile.setAttribute('aria-label',tile.title)
    tile.setAttribute('aria-expanded',String(open))
    if(cfg.labels)tile.append(el('span','',name))
    if(cfg.colors&&g.color)tile.style.setProperty('--vs-color',g.color)
    tile.onclick=()=>{
      expanded=open?null:g.id
      render(count)
      strip.querySelectorAll('.vs-tile')[i]?.focus({preventScroll:true})
      strip.querySelector('section')?.scrollIntoView({block:'nearest'})
    }
    strip.append(tile)
    if(open){
      panel=el('section')
      if(cfg.colors&&g.color)panel.style.setProperty('--vs-color',g.color)
      for(const t of g.tabs){
        const item=el('button')
        item.append(el('span','',t.title||'Untitled'))
        item.setAttribute('aria-current',String(!!t.active))
        item.onclick=()=>chrome.tabs.update(t.id,{active:true},()=>void chrome.runtime.lastError)
        panel.append(item)
      }
    }
    if(panel&&((i+1)%count===0||i===groups.length-1)){strip.append(panel);panel=null}
  })
}
function refresh(){
  const seq=++revision
  if(!cfg.enabled||!cfg.folders||!globalThis.chrome?.tabs?.query){groups=[];schedule();return}
  chrome.tabs.query({currentWindow:true},tabs=>{
    if(seq!==revision)return
    groups=chrome.runtime.lastError?[]:stacks(tabs||[])
    if(!groups.some(g=>g.id===expanded))expanded=null
    schedule()
  })
}
function schedule(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;layout()})
}
const resize=new ResizeObserver(schedule)
function layout(){
  const next=cfg.enabled?qs('#tabs-tabbar-container:is(.left,.right)'):null
  if(side!==next){
    resize.disconnect()
    side=next
    if(side)resize.observe(side)
  }
  const p=cfg.pins&&side?side.querySelector('.pinned-group'):null
  if(pin!==p){pin?.classList.remove('vs-grid');pin=p}
  const top=side&&cfg.layout==='Zen'&&!browser.classList.contains('fullscreen')?qs('.UrlBar:has(.UrlBar-AddressField),.toolbar-mainbar:has(.UrlBar-AddressField)'):null
  if(bar!==top){bar?.classList.remove('vs-bar');bar=top}
  browser.classList.toggle('vs-zen',!!bar)
  if(bar){
    bar.classList.add('vs-bar')
    if(space.parentNode!==side)side.prepend(space)
    const r=side.getBoundingClientRect()
    for(const [k,v] of Object.entries({x:r.left,y:r.top,width:r.width}))bar.style.setProperty('--vs-'+k,v+'px')
    space.style.height=bar.offsetHeight+'px'
  }else space.remove()
  if(!side){strip.remove();return}
  const width=Math.max(1,side.clientWidth-10)
  const n=pin?.childElementCount||0
  const cols=grid(n,width,cfg)
  if(pin){
    pin.classList.toggle('vs-grid',!!n)
    pin.style.setProperty('--vs-count',cols)
    pin.style.setProperty('--vs-limit',cfg.rows?(cfg.rows*(cfg.height+cfg.gap)-cfg.gap+8)+'px':'45vh')
  }
  if(!cfg.folders||!groups.length){strip.remove();return}
  if(pin&&pin.parentElement&&getComputedStyle(pin.parentElement).display.includes('flex')&&getComputedStyle(pin.parentElement).flexDirection==='column'){
    if(pin.nextElementSibling!==strip)pin.after(strip)
  }else if(strip.parentNode!==side||strip.nextSibling!==side.querySelector(':scope > #tabs-container')&&strip!==side.lastChild){
    const main=side.querySelector(':scope > #tabs-container')
    side.insertBefore(strip,main)
  }
  render(cfg.match&&n>1?cols:Math.min(cfg.columns,grid(groups.length,width,{...cfg,rows:0})))
}
function apply(){
  const on=cfg.enabled
  for(const [name,value] of Object.entries({on,clear:on&&cfg.clearFrame,glass:on&&cfg.glass,buttons:on&&cfg.controls,compact:on&&cfg.layout==='Compact'}))
    browser.classList.toggle('vs-'+name,!!value)
  for(const k of ['height','radius','gap','inset','round','blur'])browser.style.setProperty('--vs-'+k,cfg[k]+'px')
  browser.style.setProperty('--vs-icon',Math.min(cfg.icon,cfg.height-4,cfg.min-4)+'px')
  browser.style.setProperty('--vs-opacity',cfg.opacity+'%')
  browser.style.setProperty('--vs-speed',cfg.speed+'ms')
  browser.style.setProperty('--vs-scale',cfg.scale/100)
  schedule();refresh()
}
new MutationObserver(changes=>{
  if(changes.some(m=>!strip.contains(m.target)&&
    (m.target.closest?.('#tabs-tabbar-container')||[...m.addedNodes,...m.removedNodes].some(n=>n.matches?.('#tabs-tabbar-container,.UrlBar,.toolbar-mainbar')||n.querySelector?.('#tabs-tabbar-container,.UrlBar')))))schedule()
}).observe(browser,{childList:true,subtree:true})
let timer
function queue(){clearTimeout(timer);timer=setTimeout(refresh,100)}
for(const event of ['onCreated','onRemoved','onActivated','onUpdated','onMoved','onAttached','onDetached'])
  globalThis.chrome?.tabs?.[event]?.addListener(queue)
window.addEventListener('resize',schedule)
window.addEventListener('focus',queue)
apply()
return true
}
if(!start()){const wait=new MutationObserver(()=>{if(start())wait.disconnect()});wait.observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:["id"]})}
})()
