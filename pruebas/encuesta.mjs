// Control de publicación. No se consultan respuestas ni se toca la sala del curso.
import { randomUUID, createHash, randomBytes } from 'node:crypto'
import { strict as assert } from 'node:assert'
import * as blob from '@vercel/blob'
import { servicioEncuesta } from '../lib/encuesta.js'
import envio from '../api/encuesta.js'
import panel from '../api/resultados.js'
import { setTimeout as pausa } from 'node:timers/promises'

const solicitud = (entrada, clave = '') => new Request('https://localhost/', {
  method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+clave},
  body:JSON.stringify(entrada)
})
assert.equal((await envio.fetch(solicitud({}))).status,400)
assert.equal((await panel.fetch(solicitud({},'incorrecta'))).status,401)

async function probar() {
  const clave = randomBytes(32).toString('base64url')
  const sha = s=>createHash('sha256').update(s).digest('hex')
  const prefix = 'comprobaciones/encuesta-udem/'+randomUUID()+'/'
  const {enviar,consultar} = servicioEncuesta(blob,prefix,sha(clave))
  const item = {id:randomUUID(),tema:'simulacion',formato:'crear',barrera:'tiempo',caso:'Prueba técnica',cambio:'Validación automática'}
  const fichero = prefix+sha(item.id)+'.json'
  try {
    const respuesta = await enviar(solicitud(item))
    assert.equal(respuesta.status,201,'Verifica la escritura en Vercel Blob privado')
    let ok=false
    for (const ms of [0,500,1200,2500]) {
      await pausa(ms)
      const lectura = await consultar(solicitud({},clave))
      const items = (await lectura.json()).respuestas
      if(items?.length===1 && items[0].caso===item.caso && items[0].tema===item.tema && items[0].cambio===item.cambio && items[0].fecha){
        ok=true
        break
      }
    }
    assert.ok(ok,'No se pudo recuperar la respuesta sintética en la consulta privada')
    assert.equal((await enviar(solicitud(item))).status,200,'Un reintento se debe reconocer sin sobrescribir')
  } finally {
    await blob.del(fichero)
  }
  console.log('Encuesta verificada. Respuesta sintética eliminada.')
}
// La prueba que usa almacenamiento externo se solicita solo al publicar la encuesta.
if (process.env.VERCEL_GIT_COMMIT_MESSAGE?.includes('[verificar-encuesta]') || process.argv.includes('--probar-blob')) {
  await probar()
}

// Prueba de humo, solo en lanzamientos que la soliciten. Verifica el dominio
// compartido con los docentes antes de relevar el despliegue anterior.
async function verificarEnlace() {
  const origen='https://udem-ia.vercel.app'
  const archivos=['encuesta','resultados','encuesta.js','resultados.js','encuesta-datos.js','encuesta.css','resultados.css','encuesta-monterrey.jpg','encuesta-serif.woff2']
  for(const archivo of archivos) {
    const pagina=await fetch(origen+'/'+archivo,{redirect:'error',signal:AbortSignal.timeout(12000)})
    assert.equal(pagina.status,200,archivo)
    if(archivo==='encuesta') assert.ok((await pagina.text()).includes('id="cuestionario"'))
    else if(archivo==='resultados') assert.ok((await pagina.text()).includes('id="acceso"'))
    else assert.ok((await pagina.arrayBuffer()).byteLength>150)
  }
  for(const [nombre,codigo] of [['resultados',401],['encuesta',400]]){
    const r=await fetch(origen+'/api/'+nombre,{method:'POST',headers:{'Content-Type':'application/json'},body:'{}',redirect:'error',signal:AbortSignal.timeout(12000)})
    assert.equal(r.status,codigo,nombre)
    assert.ok((await r.json()).error)
  }
  console.log('Enlaces y controles de acceso verificados.')
}
if(process.argv.includes('--enlace') || process.env.VERCEL_GIT_COMMIT_MESSAGE?.includes('[verificar-enlace]')) {
  await verificarEnlace()
}
