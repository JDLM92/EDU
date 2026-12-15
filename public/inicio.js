import {app,brand,icon,esc,grupo,rutaSala,temporal} from './base.js'
import {motivo,opcionTemporal,crearRespaldo,volverTemporal,adaptarTemporal} from './respaldo.js'
const ruta=location.pathname.replace(/\/$/,'')
const entrada=new URLSearchParams(location.search).get('vista')
const route=ruta||(entrada==='facilitacion'?'/jorge':entrada==='proyeccion'?'/proyeccion':'')
window.addEventListener('hashchange',()=>{
 const nuevo=new URLSearchParams(location.hash.slice(1)).get('taller')
 if(nuevo && nuevo!==grupo)location.reload()
})
document.body.className=route==='/proyeccion'?'proyector':route==='/jorge'?'facilitador':'persona'
function mensaje(titulo,nota){
 app.innerHTML='<div class="standalone">'+brand+'<h1>'+esc(titulo)+'</h1><p>'+esc(nota)+'</p></div>'
}
function guionPrivado(clave,activo){
 const panel=document.createElement('div')
 panel.className='frame avisoGuion'
 app.before(panel)
 if(temporal){
  panel.innerHTML='<span id="guionActivo" role="status">Sala temporal · Lunes V5 · Usa el enlace de «Sala» y exporta las notas.</span>'
  return
 }
 if(activo){
  panel.innerHTML='<span id="guionActivo" role="status">Guion actualizado · Martes · Revisión 7</span><button type="button" aria-label="Cerrar aviso">×</button>'
  try{
   if(sessionStorage.getItem('sala.recienActualizada')){
    sessionStorage.removeItem('sala.recienActualizada')
    const aviso=document.createElement('span')
    aviso.textContent='Si ya estaban abiertas, guarda los apuntes y recarga las ventanas de Proyección y Sesión.'
    panel.querySelector('button').before(aviso)
   }
  }catch{}
  panel.querySelector('button').onclick=()=>panel.remove()
  return
 }
 panel.innerHTML='<button type="button" class="outline">Actualizar guion privado</button><input hidden type="file" id="archivoGuion" accept=".json,application/json"><span role="status">Para activar el martes V7 elige Jorge_Actualizar_Jornadas_v7.json. Se conservan el lunes y el paso actual.</span>'
 const boton=panel.querySelector('button'),campo=panel.querySelector('input'),aviso=panel.querySelector('span')
 boton.onclick=()=>campo.click()
 campo.onchange=async()=>{
  const archivo=campo.files[0]
  if(!archivo)return
  campo.value=''
  boton.disabled=true
  aviso.textContent='Verificando la actualización…'
  try{
   if(archivo.size>301000)throw Error()
   const {actualizacion}=JSON.parse(await archivo.text())
   if(typeof actualizacion!=='string'||!actualizacion.length)throw Error()
   const r=await fetch('/api/sala?vista=actualizar',{method:'POST',headers:{'X-Jorge':clave,'Content-Type':'text/plain'},body:actualizacion,cache:'no-store',signal:AbortSignal.timeout(22000)})
   if(r.status===400)throw Error()
   if(!r.ok){aviso.textContent='No se pudo confirmar la actualización. Vuelve a entrar e inténtalo de nuevo.';return}
   try{sessionStorage.setItem('sala.privada',clave);sessionStorage.setItem('sala.recienActualizada','1')}catch{}
   location.reload()
  }catch(e){
   aviso.textContent=e.name==='TimeoutError'||e instanceof TypeError?'Revisa la conexión y vuelve a intentarlo.':'Selecciona Jorge_Actualizar_Jornadas_v7.json. Conserva tu archivo de acceso por separado.'
  }finally{boton.disabled=false}
 }
}
async function autorizar(clave){
 const r=await fetch(rutaSala('herramientas'),{headers:{'X-Jorge':clave},cache:'no-store',signal:AbortSignal.timeout(25000)})
 if(r.status===425)return entrar('Abre tu archivo privado para activar la sala por primera vez.')
 if(r.status===401)return entrar('Revisa la clave de la sala.')
 if(r.status===503)return entrar(temporal?'La sala temporal no está disponible. Usa el respaldo sin conexión.':motivo((await r.json()).causa),true)
 if(!r.ok)throw Error('Problema de acceso')
 const {script,acceso,revisionActiva}=await r.json()
 const src=adaptarTemporal(script).replaceAll("from './","from '"+location.origin+"/")
 const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
 try{
  const {iniciar}=await import(url)
  mensaje('Abriendo la sala…','Acceso confirmado. Estamos cargando el guion y el paso actual.')
  iniciar(clave,acceso)
  guionPrivado(clave,revisionActiva)
 }finally{URL.revokeObjectURL(url)}
}
function entrar(msg='',fallo=false){
 if(temporal)return volverTemporal(autorizar,msg)
 try{sessionStorage.removeItem('sala.privada')}catch{}
 mensaje('Facilitación privada','Abre tu archivo de acceso para entrar en la consola. En Zoom comparte únicamente la ventana Proyección.')
 app.firstElementChild.insertAdjacentHTML('beforeend',`
 <div class="stack">
  <input type="file" id="archivoTaller" accept=".json,application/json" hidden>
  <button class="primary" type="button" id="abrirArchivo">${icon('LockKeyhole')} Abrir mi archivo privado</button>
  <p role="alert" id="mensajeAcceso">${esc(msg)}</p>
  <small role="status" id="servicioSala">Comprobando conexión…</small>
  <div id="alternativa" ${fallo?'':'hidden'}>${opcionTemporal}</div>
  <p>Elige <b>Jorge_Abrir_Taller.json</b>. La primera vez se guarda una copia cifrada del curso en el almacenamiento privado del proyecto. Conserva el archivo solo para ti.</p>
  <details><summary>Ya activé esta sala</summary>
  <form id="login"><label for="access">Clave de Jorge</label><input type="password" autocomplete="current-password" required id="access"><button class="outline">Entrar con clave</button></form>
  </details>
 </div>`)
 const archivo=document.getElementById('archivoTaller'),boton=document.getElementById('abrirArchivo')
 const estado=document.getElementById('servicioSala')
 fetch('/api/sala?vista=estado',{cache:'no-store',signal:AbortSignal.timeout(9000)})
  .then(r=>r.json()).then(d=>{
   if(d.disponible){estado.textContent='Conexión con el material disponible.';return}
   estado.textContent=fallo?'La sala temporal es independiente de la principal.':motivo(d.causa)
   if(estado.isConnected)document.getElementById('alternativa').hidden=false
  })
  .catch(()=>{
   estado.textContent='No se pudo comprobar la conexión. Conserva tu archivo de acceso.'
   if(estado.isConnected)document.getElementById('alternativa').hidden=false
  })
 boton.onclick=()=>archivo.click()
 archivo.onchange=async()=>{
  if(!archivo.files.length)return
  boton.disabled=true;boton.textContent='Preparando la sala…'
  try{
   const f=archivo.files[0]
   if(f.size>310000)throw Error()
   const {clave,paquete}=JSON.parse(await f.text())
   if(!/^[a-zA-Z0-9_-]{24}$/.test(clave)||typeof paquete!=='string')throw Error()
   const r=await fetch('/api/sala?vista=activar',{method:'POST',headers:{'Content-Type':'application/json','X-Jorge':clave},body:paquete,cache:'no-store',signal:AbortSignal.timeout(20000)})
   if(r.status===503)return entrar(motivo((await r.json()).causa),true)
   if(!r.ok)throw Error()
   await autorizar(clave)
  }catch{entrar('No se pudo abrir la sala. Revisa la conexión y usa el archivo privado original de esta edición.')}
 }
 const form=document.getElementById('login')
 form.onsubmit=async e=>{
  e.preventDefault()
  const clave=document.getElementById('access').value.trim()
  if(!clave)return
  const b=form.querySelector('button')
  b.disabled=true;b.textContent='Entrando…'
  try{await autorizar(clave)}catch{entrar('No se pudo abrir la consola. Revisa la conexión e inténtalo de nuevo.')}
 }
}
async function abrir(){
 if(route==='/jorge'){
  document.title='Facilitación privada · Futuros Estratégicos'
  if(new URLSearchParams(location.search).get('temporal')==='nueva')return crearRespaldo()
  let clave='';try{clave=sessionStorage.getItem('sala.privada')||''}catch{}
  if(!clave)return entrar()
  try{await autorizar(clave)}catch{entrar('Revisa la conexión y vuelve a entrar.')}
  return
 }
 if(!grupo){
  mensaje('Taller para docentes','Abre el enlace completo que comparte Jorge en Zoom para entrar a la sesión.')
  return
 }
 if(route==='/proyeccion')await import('./proyeccion.js')
 else await import('./persona.js')
}
abrir().catch(()=>mensaje('No se pudo abrir el taller','Comprueba tu conexión y vuelve a abrir el enlace de la sesión.'))
