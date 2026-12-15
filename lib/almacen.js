// Un único objeto privado, sin apuntes, nombres o identificadores personales.
// Un voto compite con otros votos. La escritura condicional evita perder cambios.
export function crearAlmacen({get,put,head,BlobPreconditionFailedError},demora=2600){
 const ruta='sesiones/udem-diciembre-2026.json'
 const opciones={access:'private',useCache:false,headers:{'accept-encoding':'identity'}}
 let cache,vence=0,leyendo
 function memorizar(valor){
  if(!cache||valor.sala.version>=cache.sala.version){
    cache=valor
    vence=Date.now()+demora
  }
  return cache
 }
 async function consultar(app){
  let dato=await get(ruta,opciones)
  if(!dato){
    const sala=app.nuevaSala()
    try{
     const carga=await put(ruta,JSON.stringify(sala),{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:false})
     return memorizar({sala,etag:carga.etag})
    }catch(e){
     dato=await get(ruta,opciones)
     if(!dato)throw e
    }
  }
  const sala=await new Response(dato.stream).json()
  if(!sala||!Number.isSafeInteger(sala.version)||!dato.blob.etag)throw new Error('Estado inválido')
  return memorizar({sala,etag:dato.blob.etag})
 }
 async function leer(app,actualizar=false){
  if(!actualizar&&cache&&Date.now()<vence)return cache
  if(!leyendo)leyendo=consultar(app).finally(()=>{leyendo=null})
  return leyendo
 }
 async function escribir(sala,etag){
  if(!etag)throw new Error('Versión ausente')
  try{
   const carga=await put(ruta,JSON.stringify(sala),{
    access:'private',contentType:'application/octet-stream',allowOverwrite:true,addRandomSuffix:false,ifMatch:etag
   })
   memorizar({sala,etag:carga.etag})
   return true
  }catch(e){
   vence=0
   if(e instanceof BlobPreconditionFailedError||e.name==='BlobPreconditionFailedError')return false
   throw e
  }
 }
 // El ETag HTTP de una respuesta comprimida puede ser débil. La
 // precondición del almacén requiere la versión del objeto original.
 async function guardar(sala,antes){
  const debil=antes.etag?.startsWith('W/')
  if(!debil && await escribir(sala,antes.etag))return true
  vence=0
  if(typeof head!=='function')return false
  // Obtener la etiqueta ANTES de releer. Si alguien avanzó entre las
  // lecturas, el contenido o la escritura condicional detectan el cambio.
  const meta=await head(ruta)
  if(!meta?.etag||meta.etag.startsWith('W/'))return false
  const dato=await get(ruta,opciones)
  if(!dato)return false
  const leida=await new Response(dato.stream).json()
  if(JSON.stringify(leida)!==JSON.stringify(antes.sala))return false
  const normalizar=t=>t?.replace(/^W\//,'').replace(/^"(.+)"$/,'$1')
  if(normalizar(dato.blob.etag)!==normalizar(meta.etag))return false
  return escribir(sala,meta.etag)
 }
 return {leer,guardar}
}
