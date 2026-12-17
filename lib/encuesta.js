import {createHash,timingSafeEqual} from 'node:crypto'
import {preguntas} from '../public/encuesta-datos.js'
import {lector} from './lector-encuesta.js'

const prefijo = 'encuestas/negocios-dic26/v1/'
const opciones = {access:'private',useCache:false}
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const digest = clave => createHash('sha256').update(clave).digest()
const json = (obj,status=200) => Response.json(obj,{status,headers:{
  'Cache-Control':'private, no-store, max-age=0', 'X-Content-Type-Options':'nosniff'
}})
const fallo = status => json({error:status===401 ? 'Acceso restringido.' :
  status===503 ? 'Inténtalo de nuevo en un momento.' : 'Revisa la solicitud.'},status)
function comprobar(request) {
  if (request.method !== 'POST') return fallo(405)
  const tipo = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
  if (tipo !== 'application/json') return fallo(415)
  if (Number(request.headers.get('content-length'))>12000) return fallo(413)
  if (request.headers.get('sec-fetch-site') === 'cross-site') return fallo(403)
}
function validar(obj) {
  if (!obj || !uuid.test(obj.id) || typeof obj.id !== 'string' || obj.web) return null
  const valores = {}
  for(const [campo,,opciones] of preguntas) {
    const v = obj[campo]
    if (typeof v !== 'string') return null
    if (Array.isArray(opciones)) {
      if (!opciones.some(([codigo])=>v===codigo)) return null
    } else if (v.length>700 || /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(v)) return null
    valores[campo] = v.trim()
  }
  return valores
}
async function leer(blob,ruta) {
  const resultado = await blob.get(ruta,opciones)
  if (resultado?.statusCode !== 200 || !resultado.stream) throw new Error('Lectura incompleta')
  const entrada = await new Response(resultado.stream).json()
  if (!entrada.fecha || !Number.isFinite(Date.parse(entrada.fecha))) throw new Error('Falta fecha')
  return entrada
}
// Una escritura por envío. En un reintento se verifica el contenido del objeto
// existente sin sobrescribirlo ni incluir datos de la persona en el nombre.
export function servicioEncuesta(blob, rutaBase=prefijo, huella=lector) {
  let inicio=0, cantidad=0
  async function enviar(request) {
    const error = comprobar(request)
    if (error) return error
    if (Date.now()-inicio > 60000) { inicio=Date.now(); cantidad=0 }
    if (++cantidad>120) return fallo(429)
    let entrada
    try {
      const texto=await request.text()
      if (texto.length>12000) return fallo(413)
      entrada=JSON.parse(texto)
    } catch {return fallo(400)}
    const valores=validar(entrada)
    if (!valores) return fallo(400)
    const ruta=rutaBase+digest(entrada.id).toString('hex')+'.json'
    const respuesta={fecha:new Date().toISOString(), ...valores}
    try {
      await blob.put(ruta,JSON.stringify(respuesta),{access:'private',contentType:'application/json',
        addRandomSuffix:false,allowOverwrite:false})
      return json({guardada:true},201)
    } catch {
      try {
        const guardada=await leer(blob,ruta)
        if(Object.keys(valores).some(k=>guardada[k]!==valores[k])) return fallo(409)
        return json({guardada:true})
      } catch {return fallo(503)}
    }
  }
  async function consultar(request) {
    const error=comprobar(request)
    if(error) return error
    const auth=request.headers.get('authorization') || ''
    if(!auth.startsWith('Bearer ') || !timingSafeEqual(digest(auth.slice(7)),Buffer.from(huella,'hex'))) return fallo(401)
    try {
      let cursor, respuestas=[]
      do {
        const pagina=await blob.list({prefix:rutaBase,limit:250,cursor})
        const objetos=pagina.blobs.filter(b=>b.pathname.startsWith(rutaBase) && /^[a-f0-9]{64}\.json$/.test(b.pathname.slice(rutaBase.length)))
        for(let i=0; i<objetos.length; i+=10) {
          const lote=await Promise.all(objetos.slice(i,i+10).map(item=>leer(blob,item.pathname)))
          respuestas.push(...lote)
        }
        if(pagina.hasMore && !pagina.cursor) return fallo(503)
        cursor=pagina.hasMore ? pagina.cursor : null
      } while(cursor)
      respuestas.sort((a,b)=>b.fecha.localeCompare(a.fecha))
      return json({respuestas})
    } catch {return fallo(503)}
  }
  return {enviar,consultar}
}
