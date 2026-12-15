import {createHash,createDecipheriv,hkdfSync} from 'node:crypto'
import {brotliDecompressSync} from 'node:zlib'
// Texto cifrado por audiencia con las claves vigentes de V7.
export const compatible=material=>typeof material==='string'&&
 createHash('sha256').update(material).digest('hex')==='5a5256e2dc091ea443cdcaa49b6b1b8def6e5193d92f06c2e34334f0e2029cef'
export function leerCierre({MATERIAL,CLAVE_JORGE},material){
 if(!compatible(material))throw Error('Cierre incompatible')
 const {grupo,privado}=JSON.parse(material)
 function abrir(texto,sal){
  const b=Buffer.from(texto,'base64')
  const c=createDecipheriv('aes-256-gcm',hkdfSync('sha256',Buffer.from(MATERIAL,'base64'),sal,'cierre-75',32),b.subarray(0,12))
  c.setAuthTag(b.subarray(-16))
  return JSON.parse(brotliDecompressSync(Buffer.concat([c.update(b.subarray(12,-16)),c.final()])))
 }
 const datos=abrir(grupo,'grupo')
 if(CLAVE_JORGE)for(const [i,p] of Object.entries(abrir(privado,CLAVE_JORGE)))datos[i].privada=p
 return datos
}
