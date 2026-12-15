// Contingencia de una jornada. Se opta por ella con ambos archivos privados.
// Una sala nueva usa un espacio temporal independiente, sin leer ni escribir Blob.
import {randomBytes,createHash} from 'node:crypto'
import {getCache} from '@vercel/functions'
import {edicion} from './edicion.js'
// Esta sala de contingencia es exclusiva del lunes. Conserva también su caché.
import {revision5 as revision} from './revision.js'
import {servicio} from './acceso.js'

const TTL=8*3600
const inicio='sesiones/inicio-'+edicion.slice(0,24)+'.json'
const anexo='sesiones/guion-'+revision.slice(0,24)+'.txt'
const cursor='sesiones/udem-diciembre-2026.json'
const hash=valor=>createHash('sha256').update(valor).digest('hex')
const respuesta=(n,cuerpo)=>Response.json(cuerpo,{status:n,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
const fallo=(n,error)=>respuesta(n,{error})
const falta=()=>fallo(503,'Sala temporal sin conexión. Comprueba Proyección antes de continuar.')
const privada=(valor)=>({stream:new Response(valor).body,blob:{etag:hash(valor)}})
class Conflicto extends Error{}
const opciones={ttl:TTL,name:'Taller temporal'}
const permitidas=new Set(['herramientas','jorge','aula','proyeccion','control'])

// Solo se admiten dos documentos cifrados de huella conocida y un cursor.
// La clave se usa exclusivamente en la petición, nunca se escribe en caché.
export function respaldo(cache){
 const instancias=new Map()
 function abrir(id,nueva=false){
  const k=nombre=>id+'/'+nombre
  let construyendo=nueva
  const local=new Map()
  async function leer(nombre){
   const bloque=construyendo?local.get(nombre):await cache.get(k(nombre))
   if(typeof bloque!=='string'){
    if(construyendo)return null
    throw new Error('Sala temporal ausente')
   }
   return bloque
  }
  async function escribir(nombre,valor){
   await cache.set(k(nombre),valor,opciones)
   if(await cache.get(k(nombre))!==valor)throw new Error('Escritura no confirmada')
  }
  const almacen={
   BlobPreconditionFailedError:Conflicto,
   async get(nombre){
    if(![inicio,anexo,cursor].includes(nombre))return null
    const valor=await leer(nombre)
    return valor===null?null:privada(valor)
   },
   async put(nombre,valor,opt){
    if(![inicio,anexo,cursor].includes(nombre)||opt.access!=='private')throw new Error('Objeto no permitido')
    if(construyendo){
     if(local.has(nombre))throw new Conflicto()
     local.set(nombre,valor)
    }else{
     // Solo el facilitador envía órdenes, nunca se vuelve a inicializar un
     // cursor que haya caducado. La V5 no utiliza encuestas concurrentes.
     if(nombre!==cursor||!opt.ifMatch)throw new Error('Falta estado inicial')
     const previo=await leer(cursor)
     if(hash(previo)!==opt.ifMatch)throw new Conflicto()
     await escribir(nombre,valor)
    }
    return {etag:hash(valor)}
   }
  }
  const api=servicio(almacen,0,revision)
  return {api,async publicar(){
   if(!construyendo||local.size!==3)throw new Error('Inicio incompleto')
   await Promise.all([inicio,anexo].map(nombre=>escribir(nombre,local.get(nombre))))
   await escribir(cursor,local.get(cursor))
   construyendo=false
   local.clear()
  }}
 }
 const recordar=(id,api)=>{
  if(instancias.size>=8)instancias.delete(instancias.keys().next().value)
  instancias.set(id,api)
 }
 return async req=>{
  const u=new URL(req.url),id=u.searchParams.get('temporal'),vista=u.searchParams.get('vista')
  if(u.pathname!=='/api/sala'||(req.headers.get('origin')&&req.headers.get('origin')!==u.origin))return fallo(403,'Revisa el enlace.')
  try{
   if(id==='nueva'&&vista==='crear'&&req.method==='POST'){
    const clave=req.headers.get('X-Jorge')
    if(!clave||clave.length!==24||Number(req.headers.get('content-length'))>650000)return fallo(400,'Revisa el archivo privado.')
    const texto=await req.text()
    if(texto.length>650000)return fallo(413,'Revisa los archivos.')
    let datos
    try{datos=JSON.parse(texto)}catch{return fallo(400,'Revisa los archivos.')}
    if(typeof datos?.paquete!=='string'||hash(datos.paquete)!==edicion||typeof datos.actualizacion!=='string'||hash(datos.actualizacion)!==revision)return fallo(400,'Elige el acceso original y el guion V5.')
    const codigo=randomBytes(16).toString('hex')
    const {api,publicar}=abrir(codigo,true)
    for(const [paso,body] of [['activar',datos.paquete],['actualizar',datos.actualizacion]]){
     const r=await api.fetch(new Request(u.origin+'/api/sala?vista='+paso,{method:'POST',headers:{'X-Jorge':clave},body}))
     if(!r.ok)return fallo(r.status,'No se pudieron validar los archivos de la sala temporal.')
    }
    await publicar()
    recordar(codigo,api)
    return respuesta(201,{codigo})
   }
   if(!/^[a-f0-9]{32}$/.test(id||'')||!permitidas.has(vista))return fallo(404,'Revisa el enlace temporal.')
   if(!req.headers.has(['aula','proyeccion'].includes(vista)?'x-grupo':'x-jorge'))return fallo(401,'Revisa el acceso.')
   let api=instancias.get(id)
   if(!api)api=abrir(id).api
   const r=await api.fetch(req)
   if(r.ok&&!instancias.has(id))recordar(id,api)
   if(r.status===503)return falta()
   return r
  }catch{return falta()}
 }
}
export const temporal=respaldo(getCache({namespace:'edu-sala-'+revision.slice(0,16)}))
