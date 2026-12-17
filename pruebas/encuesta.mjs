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
