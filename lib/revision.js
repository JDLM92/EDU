// Los materiales permanecen cifrados en el almacén privado. Aquí solo se
// reconocen sus huellas para abrir cada generación con su clave correspondiente.
import {createDecipheriv, createHash, hkdfSync} from 'node:crypto'
import {brotliDecompressSync} from 'node:zlib'
import {edicion} from './edicion.js'

export const anterior = '5e1922ae49ad27096f038ae6e9eec44afed04234819bab1463f0e757525d1ec0'
export const gemini = '6728887a9e5f59f6b1e1aab27c8b0fdbd8551291461d1bbd60d3d25756e741fa'
const firmaGemini = 'ff1173109eb69995091ed847316e77c0ededde2694906ef970a79278643f8409'
export const lunesVivo = 'b0ee057ec848a67992c402135bbacf27eb3eba82dd5a9ad60161ca267939e58e'
const firmaLunes = '320088488fff797ccdf5dcd92d4f90a7206d30b7e3b59cd193dc4c001b915e79'
export const revision2 = '7776c463eb31afae7a937b32b2cacc36a4988a40f2d7f977cce0445fb6733e90'
const firma2 = 'db3eb530fc535b25829b91e0a8be3611d96ead2d92ef847cd38b8cdf8ce69896'
export const revision3 = 'c0cb28b2c51863f12246545b4e74a22ef298ad50b95d4d01eb4d69c955ad7961'
const firma3 = '1e0bcfeb4f64d472eab4aff82a817f5007263b4409ed860886d107dcd114ae2e'
export const revision4 = '1b0f9dc8db73a7b2f063d094e16104bba8bf36df8a3093acb4cc255c3253b490'
const firma4 = '5e67899f5a12368c282b0e9718b6889300e00c8d1c4af8a3b29fd53687bb94d8'

export const revision5 = '32c0a76bca690c990d1be6814ee0b31885fdcd53317ef2e45f6a81c0133ec8b8'
const firma5 = '0cda5e039bf372606b2e75a3c1fd8c4c587290a078ae06d47e3364a5a4dcfaf1'

export const revision6 = '01bb944b27098576590a334f835d296215b91390782e9819e6ff8c02c15287c9'
const firma6 = 'aafe8953820c4714acf1631dd387e3b95e671e8c17cf60463681439df6202a72'

export const revision = '703d9d20e40f4ac54fd3dd10a2b1567b6d371238f538177dfefe4a17803d498a'
const firma = '75758f3ccf392b3bb48a6ae6d9163520c91e145ca4844aa42330d56402de7c04'

// Las ediciones con el mismo mapa conservan los 156 UID y su orden.
export const ediciones = [lunesVivo, revision2, revision3, revision4, revision5, revision6, revision]
const firmas = [firmaLunes, firma2, firma3, firma4, firma5, firma6, firma]

const hash = s => createHash('sha256').update(s).digest('hex')
function descifrar(texto, material, sal, uso) {
  const paquete = Buffer.from(texto, 'base64')
  const llave = hkdfSync('sha256', Buffer.from(material, 'base64'), Buffer.from(sal), uso, 32)
  const lector = createDecipheriv('aes-256-gcm', llave, paquete.subarray(0, 12))
  lector.setAuthTag(paquete.subarray(-16))
  const datos = Buffer.concat([lector.update(paquete.subarray(12, -16)), lector.final()])
  return JSON.parse(brotliDecompressSync(datos).toString('utf8'))
}

// El avance de la primera edición se guardaba como índices. Solo se resuelve
// contra la lista *original* de UID. Los UID consolidados conservan su destino.
export function posiciones(antes, despues) {
  const destino = new Map()
  for (const [i, paso] of despues.entries()) {
    for (const uid of [paso.uid, ...(paso.sustituye ?? [])]) {
      if (typeof uid !== 'string' || !uid || (destino.has(uid) && destino.get(uid) !== i))
        throw new Error('Equivalencia ambigua')
      destino.set(uid, i)
    }
  }
  return antes.map(paso => {
    const i = destino.get(paso.uid)
    if (!Number.isInteger(i) || despues[i].jornada !== paso.jornada)
      throw new Error('Falta equivalencia para el progreso anterior')
    return i
  })
}

export function incorporar(mapa, material, anexo, version) {
  const indice = ediciones.indexOf(version)
  const digest = indice >= 0 ? firmas[indice] : firmaGemini
  const {comun, actualizacion} = descifrar(anexo, material, edicion, 'UDEM:anexo:' + digest)
  if (hash(actualizacion) !== digest) throw new Error('Anexo incompatible')
  if (indice >= 0) {
    // El guion completo va en el segundo sobre. La vista del grupo se
    // prepara sin disponer de la clave que permite abrirlo.
    const equivalencias = posiciones(mapa, comun)
    mapa.splice(0, mapa.length, ...comun.map(paso => ({...paso, privada:{}})))
    return {sobre:actualizacion, equivalencias}
  }
  for (const paso of mapa) {
    if (!Object.hasOwn(comun, paso.uid)) continue
    Object.assign(paso, comun[paso.uid])
    delete comun[paso.uid]
  }
  if (Object.keys(comun).length) throw new Error('Mapa incompatible')
  return {sobre:actualizacion}
}

export function revisar(mapa, script, env) {
  const {cambios, adaptador} = descifrar(env.sobre, env.MATERIAL, env.CLAVE_JORGE, 'UDEM:facilitacion:' + edicion)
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
