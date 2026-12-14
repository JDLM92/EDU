// Complemento privado de esta edición. Conserva el archivo de activación y el
// estado de la sesión. Solo se abre después de validar la clave de facilitación.
import {createDecipheriv, hkdfSync} from 'node:crypto'
import {brotliDecompressSync} from 'node:zlib'
import {edicion} from './edicion.js'

// Verificar la integridad sin distribuir el material en el código de la aplicación.
export const revision = '5e1922ae49ad27096f038ae6e9eec44afed04234819bab1463f0e757525d1ec0'

export function revisar(mapa, script, env) {
  const paquete = Buffer.from(env.sobre, 'base64')
  const llave = hkdfSync('sha256', Buffer.from(env.MATERIAL, 'base64'),
    Buffer.from(env.CLAVE_JORGE), 'UDEM:facilitacion:' + edicion, 32)
  const lector = createDecipheriv('aes-256-gcm', llave, paquete.subarray(0, 12))
  lector.setAuthTag(paquete.subarray(-16))
  const contenido = Buffer.concat([lector.update(paquete.subarray(12, -16)), lector.final()])
  const {cambios, adaptador} = JSON.parse(brotliDecompressSync(contenido).toString('utf8'))
  if (mapa.length !== Object.keys(cambios).length) throw new Error('Versión de guion incompatible')
  for (const paso of mapa) {
    if (!Object.hasOwn(cambios, paso.uid)) throw new Error('Paso incompatible')
    Object.assign(paso.privada, cambios[paso.uid])
  }
  for (const {anterior, propuesta} of adaptador) {
    const indice = script.indexOf(anterior)
    if (indice < 0 || indice !== script.lastIndexOf(anterior)) throw new Error('Consola incompatible')
    script = script.slice(0, indice) + propuesta + script.slice(indice + anterior.length)
  }
  return script
}
