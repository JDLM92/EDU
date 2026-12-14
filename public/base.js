import {iconos} from './iconos.js'
export const $=sel=>document.querySelector(sel), app=$('#app'), panel=$('#ventana')
export const esc=t=>String(t??'').replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]))
export const icon=(id,size=19)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${iconos[id]||''}</svg>`
export const btn=(id,name,ico='',cls='soft',extra='')=>`<button type="button" data-act="${esc(id)}" class="${cls}" ${extra}>${ico?icon(ico):''}${esc(name)}</button>`
export const brand=`<div class="brand"><img src="/amanecer.svg" width="44" height="44" alt=""><div>Futuros Estratégicos<br><span>para Negocios</span></div></div>`
export const mins=(s)=>{const m=x=>Number(x.split(':')[0])*60+Number(x.split(':')[1]);return m(s.fin)-m(s.inicio)}
export const day=s=>s.jornada==='Lunes'?'Lunes 14 de diciembre':'Martes 15 de diciembre'
export const paragraphs=s=>String(s||'').split(/\n\n+/).map(x=>'<p class="pre">'+esc(x)+'</p>').join('')
let timer
export function toast(text,sticky=false){const box=(panel.open&&$('#msgDialog'))||$('#aviso');box.textContent=text;clearTimeout(timer);if(!sticky)timer=setTimeout(()=>box.textContent='',3900)}
export function modal(title,content,cls=''){
 panel.className=cls
 panel.innerHTML=`<div class="modalHead"><h2>${esc(title)}</h2>${btn('cerrar','','X','iconbtn','aria-label="Cerrar panel"')}</div><div class="modalContent">${content}</div><div id="msgDialog" role="status"></div>`
 if(!panel.open)panel.showModal()
 panel.scrollTop=0
}
export function close(){panel.close();panel.innerHTML=''}
document.addEventListener('click',e=>{if(e.target.closest('[data-act="cerrar"]'))close()})
panel.addEventListener('click',e=>{if(e.target===panel&&e.target.getBoundingClientRect().left>e.clientX)close()})
export function flow(texto){
 const piezas=texto.split(' → '), campo=i=>esc(piezas[i].replace(/^\([^)]+\) /,'').replace(/^./,c=>c.toUpperCase()))
 const signo=i=>esc(piezas[i].match(/^\(([^,)]+)/)?.[1])
 return `<div class="flow" aria-label="Bucle de balance con demanda constante">
 <div>${campo(0)}</div><span>${signo(1)} →</span><div>${campo(1)}</div>
 <span>${signo(4)} ↑</span><strong>Demanda constante</strong><span>↓ ${signo(2)}</span>
 <div>${campo(3)}</div><span>← ${signo(3)}<small>${esc(piezas[3].match(/, ([^)]+)/)?.[1])}</small></span><div>${campo(2)}</div></div>`
}
export const grupo=(()=>{
 let dato=new URLSearchParams(location.hash.slice(1)).get('taller')
 if(dato&&!/^[a-zA-Z0-9_-]{22,64}$/.test(dato))return ''
 try{
  if(dato)sessionStorage.setItem('udem.grupo',dato)
  else dato=sessionStorage.getItem('udem.grupo')
 }catch{}
 return dato||''
})()
// Solo se avisa de un cambio. Los datos siempre se obtienen de la API de cada rol.
let canal
try{canal=new BroadcastChannel('udem.sala.actualizar')}catch{}
export function avisar(){canal?.postMessage('consultar')}
const codigoTemporal=new URLSearchParams(location.search).get('temporal')
export const temporal=/^[0-9a-f]{32}$/.test(codigoTemporal||'')?codigoTemporal:''
export const rutaSala=vista=>'/api/sala?vista='+vista+(temporal?'&temporal='+temporal:'')
export function sync(view,ondata,onerror,getKey=()=>'',blocked=()=>false){
 let busy=false,again=false,tag='',prior,versionRecibida=-1
 let proximo=0,fallos=0
 async function read(){
  if(busy||blocked())return
  busy=true
  try{
   const headers=tag?{'If-None-Match':tag}:{}
   if(getKey())headers['X-Jorge']=getKey();else headers['X-Grupo']=grupo
   // El primer estado privado incluye el guion entero. El límite abarca también la descarga.
   const limite=view==='jorge'&&(!tag||prior===false)?25000:5500
   const res=await fetch(rutaSala(view),{headers,cache:'no-store',signal:AbortSignal.timeout(limite)})
   if(res.status===304){proximo=fallos=0;if(prior===false){tag='';prior=true}return}
   if(!res.ok)throw Object.assign(new Error('Sin acceso'),{status:res.status})
   const data=await res.json()
   proximo=fallos=0
   // Otra instancia puede conservar una lectura anterior. Incluso al regresar
   // a un paso, una orden real de Jorge siempre aumenta la versión de sala.
   if(data.version<versionRecibida)return
   if(!blocked()){
    ondata(data)
    if(Number.isSafeInteger(data.version))versionRecibida=data.version
    tag=res.headers.get('ETag');prior=true
   }
  }catch(err){
   fallos=Math.min(5,fallos+1)
   proximo=Date.now()+Math.min(30000,1500*2**(fallos-1))
   if(prior!==false||err.status===401||(view==='jorge'&&versionRecibida<0))onerror(err)
   prior=false
  }
  finally{busy=false;if(again){again=false;read()}}
 }
 canal?.addEventListener('message',ev=>{if(ev.data==='consultar'){if(busy)again=true;else read()}})
 read();setInterval(()=>{
  if(Date.now()<proximo)return
  if(document.hidden&&view!=='proyeccion')return
  read()
 },1900);window.addEventListener('online',read)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)read()})
 return ()=>{tag='';if(busy)again=true;else read()}
}
