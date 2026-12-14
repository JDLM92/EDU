import {createHash,createDecipheriv} from 'node:crypto'
import {edicion} from './edicion.js'
import {revision,anterior} from './revision.js'
import {crearAlmacen} from './almacen.js'
import taller from './aula.js'

const hash=s=>createHash('sha256').update(s).digest()
const ruta='sesiones/inicio-'+edicion.slice(0,24)+'.json'
const rutaGuion='sesiones/guion-'+revision.slice(0,24)+'.txt'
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
export function servicio(blob,intervalo){
 const almacen=crearAlmacen(blob,intervalo)
 let activo,proxima=0
 let guion,previo,buscarDesde=0
 async function recuperarGuion(forzar=false){
  if(guion)return guion
  if(!forzar&&Date.now()<buscarDesde)return null
  const obj=await blob.get(rutaGuion,{access:'private',useCache:false})
  if(!obj){buscarDesde=Date.now()+5000;return guion||null}
  const datos=await new Response(obj.stream).text()
  if(hash(datos).toString('hex')!==revision)throw new Error('Guion incompatible')
  return guion=datos
 }
 // Mantener la edición anterior disponible hasta activar la siguiente.
 async function recuperarAnterior(){
  if(previo!==undefined)return previo
  const obj=await blob.get('sesiones/guion-'+anterior.slice(0,24)+'.txt',{access:'private',useCache:false})
  if(!obj)return previo=null
  const datos=await new Response(obj.stream).text()
  if(hash(datos).toString('hex')!==anterior)throw new Error('Guion anterior incompatible')
  return previo=datos
 }
 async function actualizar(request){
  if(request.method!=='POST')return error(405,'Se requiere POST.')
  if(Number(request.headers.get('content-length'))>150000)return error(413,'Revisa el archivo.')
  const datos=await request.text()
  if(datos.length>150000||hash(datos).toString('hex')!==revision)return error(400,'Elige la actualización de esta edición.')
  // La revisión es inmutable y se almacena aparte del acceso y del avance.
  if(!await recuperarGuion(true)){
   try{
    await blob.put(rutaGuion,datos,{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'text/plain'})
    guion=datos
   }catch(e){if(!await recuperarGuion(true))throw e}
  }
  return respuesta(200,{ok:true})
 }
 async function recuperar(forzar=false){
  if(activo)return activo
  if(!forzar&&proxima>Date.now())return null
  const obj=await blob.get(ruta,{access:'private',useCache:false})
  if(!obj){proxima=Date.now()+3000;return null}
  const datos=await new Response(obj.stream).text()
  if(!valido(datos))throw new Error('Paquete distinto')
  return activo=JSON.parse(datos)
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
   }catch{return respuesta(503,{disponible:false})}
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
   if(vista==='actualizar')return await actualizar(request)
   const anexo=await recuperarGuion(vista==='herramientas')
   const sobre=privada&&!anexo?await recuperarAnterior():null
   return await taller.fetch(request,{...datos,paquete,sobre,anexo,GRUPO:privada?datos.GRUPO:clave,CLAVE_JORGE:privada?clave:null,almacen})
  }catch{
   return error(503,'La sala requiere almacenamiento privado conectado.')
  }
 }}
}
