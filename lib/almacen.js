// Un único objeto privado, sin apuntes, nombres o identificadores personales.
// Un voto compite con otros votos. La escritura condicional evita perder cambios.
export function crearAlmacen({get,put,BlobPreconditionFailedError},demora=2600){
 const ruta='sesiones/udem-diciembre-2026.json'
 const opciones={access:'private',useCache:false}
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
 async function guardar(sala,antes){
  if(!antes.etag)throw new Error('Versión ausente')
  try{
   const carga=await put(ruta,JSON.stringify(sala),{
    access:'private',contentType:'application/json',allowOverwrite:true,addRandomSuffix:false,ifMatch:antes.etag
   })
   memorizar({sala,etag:carga.etag})
   return true
  }catch(e){
   vence=0
   if(e instanceof BlobPreconditionFailedError||e.name==='BlobPreconditionFailedError')return false
   throw e
  }
 }
 return {leer,guardar}
}
