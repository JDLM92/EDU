import {app,brand,esc,temporal} from './base.js'

export const motivos={
 credenciales:'Falta la conexión del almacenamiento privado con Production. Revisa el proyecto EDU en Vercel.',
 acceso:'Vercel rechazó el acceso al almacenamiento privado. Revisa la conexión y los permisos de Production.',
 suspendido:'Vercel informa que el almacenamiento está suspendido. Revisa Storage y Usage en el proyecto EDU.',
 limite:'Vercel está limitando las solicitudes. Espera antes de volver a intentarlo.',
 almacen:'Vercel no encontró el almacenamiento vinculado. Comprueba la conexión al almacén original.',
 conexion:'Se interrumpió la conexión con el almacenamiento de la sala.',
 integridad:'El material disponible no coincide con la edición de la sala. Conserva los archivos originales.',
 servicio:'El servicio de la sala no respondió correctamente. No se pudo comprobar el almacenamiento.'
}
export const motivo=codigo=>Object.hasOwn(motivos,codigo)?motivos[codigo]:motivos.servicio
export const opcionTemporal='<a class="outline" id="abrirTemporal" href="/jorge?temporal=nueva">Abrir sala temporal</a>'

export function crearRespaldo(){
 app.innerHTML=`<div class="standalone">${brand}<h1>Sala temporal</h1>
 <p>Para impartir el lunes si falla la sala principal. Empieza en la bienvenida de la V5 y conserva aparte la sala original.</p>
 <p>Usa una sola consola. Comparte el nuevo enlace desde «Sala» y abre de nuevo Proyección. El avance es temporal y puede perderse. Pide al grupo que exporte sus notas.</p>
 <form id="formTemporal" class="stack">
 <label for="baseTemporal">1. Acceso original<br><b>Jorge_Abrir_Taller.json</b></label>
 <input type="file" id="baseTemporal" accept=".json,application/json" required>
 <label for="guionTemporal">2. Guion del lunes<br><b>Jorge_Actualizar_Jornadas_v5.json</b></label>
 <input type="file" id="guionTemporal" accept=".json,application/json" required>
 <button type="submit" id="crearTemporal" class="primary">Crear sala con la V5</button>
 <p id="informeTemporal" role="status"></p>
 <a href="/jorge" class="outline">Volver a la sala principal</a>
 </form></div>`
 const form=app.querySelector('form')
 for(const el of form.querySelectorAll('input'))el.style.maxWidth='100%'
 form.querySelectorAll('b').forEach(el=>el.style.overflowWrap='anywhere')
 const boton=form.querySelector('button'),aviso=form.querySelector('[role=status]')
 form.onsubmit=async e=>{
  e.preventDefault()
  if(boton.disabled)return
  boton.disabled=true
  aviso.textContent='Validando los dos archivos…'
  try{
   const [f,v]=[...form.querySelectorAll('input')].map(x=>x.files[0])
   if(!f||!v||f.size>310000||v.size>301000)throw Error('formato')
   const {paquete,clave}=JSON.parse(await f.text())
   const {actualizacion}=JSON.parse(await v.text())
   if(typeof paquete!=='string'||typeof actualizacion!=='string'||!/^[a-zA-Z0-9_-]{24}$/.test(clave))throw Error('formato')
   const r=await fetch('/api/sala?vista=crear&temporal=nueva',{method:'POST',headers:{'Content-Type':'application/json','X-Jorge':clave},body:JSON.stringify({paquete,actualizacion}),signal:AbortSignal.timeout(25000),cache:'no-store'})
   if(r.status===400||r.status===401)throw Error('formato')
   if(!r.ok)throw Error()
   const {codigo}=await r.json()
   if(!/^[0-9a-f]{32}$/.test(codigo))throw Error()
   try{sessionStorage.setItem('sala.privada',clave)}catch{}
   location.replace('/jorge?temporal='+codigo)
  }catch(e){
   aviso.textContent=e.message==='formato'||e instanceof SyntaxError?'Revisa los dos archivos y su orden.':'No se pudo confirmar la sala temporal. Usa la proyección sin conexión y las notas de Word.'
   boton.disabled=false
  }
 }
}

export function volverTemporal(autorizar,msg=''){
 app.innerHTML=`<div class="standalone">${brand}<h1>Sala temporal</h1>
 <form id="login" class="stack"><label for="access">Clave de Jorge</label>
 <input type="password" autocomplete="current-password" required id="access">
 <button class="primary">Entrar con clave</button>
 <p role="alert">${esc(msg)}</p>
 <a class="outline" href="/jorge">Volver a la sala principal</a></form></div>`
 const form=app.querySelector('form')
 form.onsubmit=async e=>{
  e.preventDefault()
  try{await autorizar(form.querySelector('input').value.trim())}
  catch{form.querySelector('[role=alert]').textContent='No se pudo recuperar la sala temporal. Conserva tu respaldo.'}
 }
}

// Los enlaces de Zoom y las órdenes quedan dentro de esta sala, también tras recargar.
export function adaptarTemporal(src){
 if(!temporal)return src
 const prefijo='?temporal='+temporal
 const rutas=[
  ["'/#taller='","'/"+prefijo+"#taller='"],
  ['/proyeccion#taller=','/proyeccion'+prefijo+'#taller='],
  ["'/api/sala?vista=control'","'/api/sala?vista=control&temporal="+temporal+"'"],
  ["location.replace('/jorge')","location.replace('/jorge"+prefijo+"')"]
 ]
 for(const [a,b] of rutas){
  if(!src.includes(a))throw Error('Revisa la edición temporal.')
  src=src.replaceAll(a,b)
 }
 return src
}
