// Nunca enviar mensajes del proveedor, identificadores ni direcciones al navegador.
// En el SDK 2.9, get() usa BlobError genérico. head() y put() usan subclases.
function clasificar(blob,e){
 const es=nombre=>typeof blob[nombre]==='function'&&e instanceof blob[nombre]
 const texto=typeof e?.message==='string'?e.message:''
 if(/No blob credentials found|No read-write token found|no storeId was found/i.test(texto))return 'credenciales'
 if(es('BlobStoreSuspendedError'))return 'suspendido'
 if(es('BlobStoreNotFoundError'))return 'almacen'
 if(es('BlobServiceRateLimited')||/Failed to fetch blob: 429\b/.test(texto))return 'limite'
 if(es('BlobAccessError')||es('BlobClientTokenExpiredError')||
    /Failed to fetch blob: 40[13]\b|Invalid token:|OIDC is enabled for this project/.test(texto))return 'acceso'
 if(es('BlobRequestAbortedError')||['TimeoutError','AbortError'].includes(e?.name)||
    texto==='fetch failed'||/^(?:ECONNRESET|ETIMEDOUT|ENOTFOUND|UND_ERR_CONNECT_TIMEOUT)$/.test(e?.cause?.code))return 'conexion'
 if(texto==='Paquete distinto'||texto==='Guion incompatible')return 'integridad'
 return 'servicio'
}

export function crearDiagnostico(blob,ruta){
 let proxima=0,sondeo
 return async fallo=>{
  const causa=clasificar(blob,fallo)
  if(causa!=='acceso'||typeof blob.head!=='function'||
     !/Failed to fetch blob: 403\b/.test(fallo.message))return causa
  // Solo para el 403 ambiguo. Compartir el sondeo entre solicitudes, como
  // máximo uno por minuto. Jamás se usa su resultado para otorgar acceso.
  if(!sondeo||Date.now()>=proxima){
   proxima=Date.now()+60000
   const control=new AbortController()
   const consulta=Promise.resolve().then(()=>blob.head(ruta,{abortSignal:control.signal}))
    .then(()=>causa,e=>{
     const detalle=clasificar(blob,e)
     return ['suspendido','limite','almacen'].includes(detalle)?detalle:causa
    })
   let timer
   const limite=new Promise(ok=>{
    timer=setTimeout(()=>{ok(causa);control.abort()},1800)
   })
   sondeo=Promise.race([consulta,limite]).finally(()=>clearTimeout(timer))
  }
  return sondeo
 }
}
