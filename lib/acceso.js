import {createHash,createDecipheriv} from 'node:crypto'
import {edicion} from './edicion.js'
import {revision as vigente,revision6,revision5,revision4,revision3,revision2,lunesVivo,gemini,anterior} from './revision.js'
import {crearAlmacen} from './almacen.js'
import {crearDiagnostico} from './diagnostico.js'
import taller,{cargar as cargarContenido} from './aula.js'

const hash=s=>createHash('sha256').update(s).digest()
const ruta='sesiones/inicio-'+edicion.slice(0,24)+'.json'
const rutaGuion=firma=>'sesiones/guion-'+firma.slice(0,24)+'.txt'
const respuesta=(status,info)=>Response.json(info,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
const error=(status,error)=>respuesta(status,{error})
const valido=datos=>typeof datos==='string'&&datos.length<300000&&hash(datos).toString('hex')===edicion

function abrir(paquete,privada,clave){
 if(!clave||clave.length>72)return null
 try{
  const sobre=Buffer.from(privada?paquete.sello:paquete.grupo,'base64')
  const prefijo=privada?'UDEM-aula-2026':'UDEM-grupo-2026'
  const c=createDecipheriv('aes-256-gcm',hash(prefijo+clave),sobre.subarray(0,12))
  c.setAuthTag(sobre.subarray(-16))
  return JSON.parse(Buffer.concat([c.update(sobre.subarray(12,-16)),c.final()]).toString('utf8'))
 }catch{return null}
}

// Solo se conserva el paquete cifrado del curso. La clave llega por un canal
// distinto y nunca se incluye en los objetos del almacén.
export function servicio(blob,intervalo,revision=vigente){
 const almacen=crearAlmacen(blob,intervalo)
 const diagnosticar=crearDiagnostico(blob,ruta)
 let activo,proxima=0,lecturaInicio,reintentar=0,fallos=0,ultimoFallo
 const causaDe=e=>e&&e===ultimoFallo?e.causa:diagnosticar(e)
 const indisponible=causa=>respuesta(503,{error:'La sala no pudo recuperar los datos privados.',causa})
 const previos=new Map(),noEncontrados=new Map()
 let actual,pendiente,buscarDesde=0
 async function buscar(firma){
  const obj=await blob.get(rutaGuion(firma),{access:'private',useCache:false})
  if(!obj)return null
  const datos=await new Response(obj.stream).text()
  if(hash(datos).toString('hex')!==firma)throw new Error('Guion incompatible')
  return datos
 }
 async function recuperarGuion(forzar=false){
  if(actual)return actual
  if(!forzar&&Date.now()<buscarDesde)return null
  if(!pendiente)pendiente=buscar(revision).then(datos=>{
   if(datos)actual=datos
   else buscarDesde=Date.now()+5000
   return actual||null
  }).finally(()=>{pendiente=null})
  return pendiente
 }
 // Hasta que Jorge active la revisión más reciente se sigue sirviendo
 // el último documento instalado. Cada revisión es inmutable.
 async function previo(firma,exigida){
  if(previos.has(firma))return previos.get(firma)
  // Una ausencia transitoria nunca invalida una edición durante toda la instancia.
  if(firma!==exigida&&noEncontrados.get(firma)>Date.now())return null
  const datos=await buscar(firma)
  if(datos)previos.set(firma,datos)
  else noEncontrados.set(firma,Date.now()+5000)
  return datos
 }
 async function material(base,forzar,exigida){
  const lunes=await recuperarGuion(forzar)
  if(lunes)return {...base,guion:revision,anexo:lunes}
  // La sala temporal fijada al lunes no debe adoptar el martes.
  if(revision===vigente){
   const sexto=await previo(revision6,exigida)
   if(sexto)return {...base,guion:revision6,anexo:sexto}
  }
  if(revision!==revision5){
   const quinto=await previo(revision5,exigida)
   if(quinto)return {...base,guion:revision5,anexo:quinto}
  }
  const cuarto=await previo(revision4,exigida)
  if(cuarto)return {...base,guion:revision4,anexo:cuarto}
  const tercero=await previo(revision3,exigida)
  if(tercero)return {...base,guion:revision3,anexo:tercero}
  const segundo=await previo(revision2,exigida)
  if(segundo)return {...base,guion:revision2,anexo:segundo}
  const inicial=await previo(lunesVivo,exigida)
  if(inicial)return {...base,guion:lunesVivo,anexo:inicial}
  const dos=await previo(gemini)
  if(dos)return {...base,guion:gemini,anexo:dos}
  const sobre=base.CLAVE_JORGE?await previo(anterior):null
  return {...base,guion:sobre?anterior:null,sobre}
 }
 async function actualizar(request,base){
  if(request.method!=='POST')return error(405,'Se requiere POST.')
  if(Number(request.headers.get('content-length'))>300000)return error(413,'Revisa el archivo.')
  const datos=await request.text()
  if(datos.length>300000||hash(datos).toString('hex')!==revision)return error(400,'Elige la actualización de esta edición.')
  const env={...base,guion:revision,anexo:datos}
  // Comprobar la consola y ambas listas antes de persistir la nueva edición.
  await cargarContenido(env,true)
  await cargarContenido(env,false)
  if(!await recuperarGuion(true)){
   try{
    await blob.put(rutaGuion(revision),datos,{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'text/plain'})
    actual=datos
   }catch(e){if(!await recuperarGuion(true))throw e}
  }
  // Completa o reintenta el traslado del cursor sin reiniciar los relojes.
  const url=new URL(request.url)
  url.searchParams.set('vista','jorge')
  const leer=await taller.fetch(new Request(url,{headers:{'X-Jorge':base.CLAVE_JORGE}}),env)
  if(leer.status===503)return indisponible('servicio')
  if(!leer.ok)return error(leer.status,'Vuelve a abrir la sala para completar la actualización.')
  return respuesta(200,{ok:true})
 }
 async function leerInicio(){
  const obj=await blob.get(ruta,{access:'private',useCache:false})
  if(!obj){proxima=Date.now()+3000;return null}
  const datos=await new Response(obj.stream).text()
  if(!valido(datos))throw new Error('Paquete distinto')
  return activo=JSON.parse(datos)
 }
 async function recuperar(forzar=false){
  if(activo)return activo
  if(lecturaInicio)return lecturaInicio
  if(ultimoFallo&&reintentar>Date.now())throw ultimoFallo
  if(!forzar&&proxima>Date.now())return null
  // Compartir la lectura de arranque. Un fallo temporal no significa que
  // falte el curso y jamás debe autorizar una escritura de reemplazo.
  lecturaInicio=leerInicio().then(datos=>{
   fallos=0
   ultimoFallo=null
   return datos
  },async e=>{
   const causa=await diagnosticar(e)
   fallos=Math.min(fallos+1,4)
   reintentar=Date.now()+1000*2**(fallos-1)
   ultimoFallo=Object.assign(new Error('Lectura temporalmente indisponible'),{causa})
   throw ultimoFallo
  }).finally(()=>{lecturaInicio=null})
  return lecturaInicio
 }
 async function cargar(request,clave){
  if(request.method!=='POST')return error(405,'Se requiere POST.')
  if(!clave||Number(request.headers.get('content-length'))>300000)return error(400,'Revisa el archivo.')
  const datos=await request.text()
  if(!valido(datos))return error(400,'Elige el archivo privado de esta edición.')
  const documento=JSON.parse(datos)
  if(!abrir(documento,true,clave))return error(401,'Revisa el archivo de acceso.')
  if(!await recuperar(true)){
   try{
    await blob.put(ruta,datos,{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'})
    activo=documento
   }catch(e){if(!await recuperar(true))throw e}
  }
  return respuesta(200,{ok:true})
 }
 return {async fetch(request){
  const url=new URL(request.url), vista=url.searchParams.get('vista')
  if(vista==='estado'&&request.method==='GET'){
   // Solo comprueba la comunicación con el almacén. No revela si hay clase o material.
   try{
    await recuperar()
    return respuesta(200,{disponible:true})
   }catch(e){return respuesta(503,{disponible:false,causa:await causaDe(e)})}
  }
  if(url.pathname!=='/api/sala'||!['activar','actualizar','jorge','control','herramientas','aula','sondeo','proyeccion'].includes(vista))return error(404,'Vista no disponible.')
  const origen=request.headers.get('origin')
  if(origen&&origen!==url.origin)return error(403,'Origen no admitido.')
  const privada=['activar','actualizar','jorge','control','herramientas'].includes(vista)
  const clave=request.headers.get(privada?'x-jorge':'x-grupo')
  if(!clave)return error(401,'Revisa el acceso a la sesión.')
  try{
   if(vista==='activar')return await cargar(request,clave)
   const paquete=await recuperar()
   if(!paquete)return error(425,'La sala se abrirá cuando entre Jorge.')
   const datos=abrir(paquete,privada,clave)
   if(!datos)return error(401,'Revisa el acceso a la sesión.')
   const base={...datos,paquete,revisionObjetivo:revision,GRUPO:privada?datos.GRUPO:clave,CLAVE_JORGE:privada?clave:null,almacen}
   if(vista==='actualizar')return await actualizar(request,base)
   const env=await material(base,vista==='herramientas')
   const resultado=await taller.fetch(request,{...env,recargar:modelo=>material(base,true,modelo)})
   if(vista==='herramientas'&&resultado.status===503)return indisponible('servicio')
   return resultado
  }catch(e){
   return indisponible(await causaDe(e))
  }
 }}
}
