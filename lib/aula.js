const huella="107736954f09ef51fafdfbc0885c7a83d44f35ae03cb31a009b89750669249e3",edicion="5e1922ae49ad27096f038ae6e9eec44afed04234819bab1463f0e757525d1ec0";
const limite = 5000;
const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const huellaValida = /^[0-9a-f]{64}$/;
const opcionValida = n => Number.isInteger(n) && n >= 0 && n < 5;
const objeto = x => x !== null && typeof x === 'object' &&
  (Object.getPrototypeOf(x) === Object.prototype || Object.getPrototypeOf(x) === null);

function rechazar(codigo, mensaje) {
  throw Object.assign(new Error(mensaje), { codigo });
}

// Las sesiones anteriores a este sondeo siguen siendo válidas.
function validarSondeo(s) {
  if (!objeto(s)) return false;
  if (!Object.hasOwn(s, 'sondeo')) return true;
  if (!objeto(s.sondeo)) return false;
  const claves = Object.keys(s.sondeo);
  return claves.length <= limite &&
    claves.every(k => huellaValida.test(k) && opcionValida(s.sondeo[k]));
}

function conteo(s) {
  const totales = [0, 0, 0, 0, 0];
  for (const voto of Object.values(s.sondeo ?? {})) totales[voto]++;
  return totales;
}

// El servidor entrega una copia superficial de la sala. Solo se sustituye el
// diccionario en la copia cuando hay un cambio que debamos persistir.
async function sondear(orden, s, actual) {
  if (actual?.id !== 'L1.04' || s?.bienvenida) {
    rechazar(409, 'El sondeo no está abierto en este paso.');
  }
  if (s?.pausa) rechazar(409, 'El sondeo está en pausa.');
  if (!objeto(orden) || Object.keys(orden).length !== 3 ||
      !['accion', 'opcion', 'token'].every(k => Object.hasOwn(orden, k)) ||
      orden.accion !== 'sondeo' || !opcionValida(orden.opcion) ||
      typeof orden.token !== 'string' || !uuidV4.test(orden.token)) {
    rechazar(400, 'Se requiere una opción entre 0 y 4 y un identificador aleatorio UUID v4.');
  }
  if (!validarSondeo(s)) rechazar(500, 'No se pudo validar el sondeo de esta sala.');

  const anteriores = s.sondeo ?? {};
  const huella = await resumen(orden.token.toLowerCase());
  if (Object.hasOwn(anteriores, huella)) {
    if (anteriores[huella] === orden.opcion) return false;
  } else if (Object.keys(anteriores).length >= limite) {
    rechazar(409, 'El sondeo alcanzó el límite de 5000 participantes.');
  }
  s.sondeo = Object.freeze({ ...anteriores, [huella]: orden.opcion });
  return true;
}
class PeticionInvalida extends Error {
  constructor(codigo, mensaje) { super(mensaje); this.codigo = codigo; }
}
function exigir(condicion, mensaje, codigo = 400) {
  if (!condicion) throw new PeticionInvalida(codigo, mensaje);
}


import {conCierre} from './cierre.js'
import {integrarApertura} from './consola.js'
import {revisar, incorporar, revision, ediciones} from './revision.js'
function motor({mapa,script}, envPrivado, equivalencias, modelo){
script = integrarApertura(script);
if (envPrivado?.sobre) script = revisar(mapa, script, envPrivado);
return construir(mapa)
function construir(mapa){
const cantidadMomentos = mapa[0].privada.saludo?.momentos.length ?? 0;
const indiceSondeo = mapa.findIndex(s => s.id === 'L1.04');
const entero = n => Number.isSafeInteger(n) && n >= 0;
const valido = n => entero(n) && n < mapa.length;
const recuentoValido = r => r && [r.A, r.B, r.C].every(entero) && Number.isSafeInteger(r.A + r.B + r.C);
const permiteTotales = s => {
  const id = mapa[s.indice].id;
  return (id === 'L7.07' && !!s.votos[2]) || (id === 'M1.01' && (!!s.votos[1] || !!s.votos[2]));
};

function nuevaSala() {
  return {
    ...(equivalencias ? {modelo} : {}),
    huella, edicion, sondeoId:aleatorio(), sondeo:{}, indice: 0, maximo: 0, version: 1, inicio: Date.now(), transcurrido: 0,
    bienvenida: true, momento: 0, pausa: true, negro: false, votos: {}, totales: false
  };
}

const privado = new Set(['privada', 'control', 'condicion', 'guion', 'clave', 'criterio_privado']);
const filtrar = (k, valor) => privado.has(k) ? undefined : valor;
const aula = JSON.parse(JSON.stringify(mapa, filtrar)).map(({inicio,fin,...visible}) => visible);
const camposDePantalla = ['id','uid','tramo','tipo','proyeccion','detalle','opciones'];
const pantalla = aula.map(e => Object.fromEntries(camposDePantalla.filter(k => Object.hasOwn(e,k)).map(k => [k, e[k]])));
function ejecutar(orden,sala) {
  exigir(orden.desde===undefined || orden.desde===sala.indice, 'La sala cambió de paso. Revisa el guion actual.', 409);
  const ahora = Date.now();
  const s = { ...sala };
  const actual = mapa[s.indice];
  switch (orden.accion) {
    case 'bienvenida': {
      exigir(orden.confirmar === true, 'Confirma el regreso a la bienvenida.');
      exigir(!s.bienvenida && orden.version === sala.version, 'La sala cambió. Revisa el paso actual.', 409);
      // Retroceder oculta el material sin borrar el historial ni abrir otra ronda.
      Object.assign(s, {indice: 0, bienvenida: true, momento: 0, pausa: true, inicio: ahora,
                        transcurrido: 0, negro: false, totales: false});
      break;
    }
    case 'momento': {
      exigir(s.bienvenida && !s.pausa && orden.version === sala.version,
             'Revisa el momento y el reloj de la bienvenida.', 409);
      exigir(entero(orden.momento) && orden.momento < cantidadMomentos, 'Momento fuera de la bienvenida.');
      if (orden.momento === (s.momento ?? 0)) return sala;
      s.momento = orden.momento;
      break;
    }
    case 'correo': {
      exigir(s.bienvenida && !s.pausa, 'Comienza la bienvenida antes de mostrar el correo.', 409);
      exigir(s.momento === cantidadMomentos - 1 && orden.version === sala.version,
             'Termina la bienvenida antes de mostrar el correo. Si no ves los momentos, actualiza la página.', 409);
      delete s.momento;
      delete s.bienvenida; // El reloj de L1.01 sigue contando el mismo tramo.
      break;
    }
    case 'ir': {
      const i = orden.indice;
      exigir(valido(i), 'Posición fuera del recorrido.');
      exigir(!s.bienvenida, 'Muestra el primer correo antes de avanzar.', 409);
      exigir(!s.pausa || i <= s.indice, 'Reanuda el reloj para avanzar.', 409);
      exigir(i <= s.maximo || i === s.indice + 1, 'Libera los pasos nuevos uno a la vez.', 409);
      if (i === s.indice) return sala;
      if (mapa[i].tramo !== actual.tramo) {
        s.inicio = ahora;
        s.transcurrido = 0;
      }
      s.indice = i;
      s.maximo = Math.max(s.maximo, i);
      s.totales = false;
      break;
    }
    case 'pausa':
      if (orden.version !== undefined) exigir(orden.version === sala.version, 'Revisa el reloj de la sala.', 409);
      if (s.pausa) s.inicio = ahora;
      else s.transcurrido += Math.max(0, ahora - s.inicio);
      s.pausa = !s.pausa;
      break;
    case 'negro':
      exigir(!s.bienvenida, 'La proyección ya está retirada durante la bienvenida.', 409);
      s.negro = !s.negro;
      break;
    case 'votos': {
      const { ronda, A, B, C } = orden;
      exigir(ronda === 1 || ronda === 2, 'Elige la primera o la segunda ronda.');
      exigir(actual.id === (ronda === 1 ? 'L7.01' : 'L7.07'), 'La ronda indicada no está abierta.', 409);
      exigir(recuentoValido({ A, B, C }), 'Los tres totales deben ser enteros no negativos.');
      s.votos = { ...s.votos, [ronda]: { A, B, C } };
      break;
    }
    case 'totales':
      exigir(permiteTotales(s), 'No hay recuentos disponibles para esta pantalla.', 409);
      s.totales = !s.totales;
      break;
    case 'reiniciar':
      exigir(orden.confirmar === true, 'Confirma el reinicio de la sala.');
      Object.assign(s, nuevaSala());
      break;
    default:
      throw new PeticionInvalida(400, 'Acción desconocida.');
  }
  return s;
}

function cuerpo(vista,sala) {

  const { indice, version, pausa, negro, inicio, transcurrido, votos, totales, maximo } = sala;
  const respuesta = { indice, version, pausa, negro };
  if (sala.bienvenida) respuesta.bienvenida = true;
  if (vista === 'jorge') {
    if (Number.isInteger(sala.corte)) respuesta.cierre=true;
    if (sala.bienvenida) respuesta.momento = sala.momento ?? 0;
    Object.assign(respuesta, { estados: mapa, inicio, transcurrido, maximo, votos, totales, sondeo: conteo(sala) });
  } else if (sala.bienvenida) {
    // Antes del primer correo todavía no se distribuye ningún pasaje del caso.
    respuesta.estados = [];
  } else if (vista === 'proyeccion') {
    respuesta.estados = negro ? [] : [pantalla[indice]];
    if (!negro && totales && permiteTotales(sala)) respuesta.votos = votos;
  } else {
    // No enviar el máximo visitado. Al retroceder, vuelve a reducirse el contenido accesible.
    respuesta.estados = aula.slice(0, indice + 1);
    // Solo el agregado que Jorge decidió proyectar. No enviar el sondeo ni la bitácora.
    if (!negro && totales && permiteTotales(sala)) respuesta.recuentos = votos;
    if (indiceSondeo>=0 && indice>=indiceSondeo) respuesta.sondeoId=sala.sondeoId;
  }
  return JSON.stringify(respuesta);
}
return {nuevaSala,ejecutar,cuerpo,mapa,script,equivalencias,construir}
}
}
// Estado de la sala en almacenamiento privado. Las respuestas de la bitácora se quedan en el dispositivo.
import {brotliDecompressSync as descomprimir} from 'node:zlib'

const utf8=new TextEncoder(), texto=new TextDecoder()
function bytes(s){return Uint8Array.from(atob(s),x=>x.charCodeAt(0))}
function aleatorio(){return crypto.randomUUID().replaceAll('-','')}
async function resumen(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',utf8.encode(s))),v=>v.toString(16).padStart(2,'0')).join('')}
async function coincide(s,real){
 if(!s||!real||s.length>256)return false
 const [x,y]=await Promise.all([resumen(s),resumen(real)])
 let d=0
 for(let i=0;i<x.length;i++)d|=x.charCodeAt(i)^y.charCodeAt(i)
 return d===0
}
// Nunca reutilizar el mapa de facilitación para responder a una vista de grupo.
const contenidos = new Map()
export async function cargar(env, privada){
 const variante=(privada?'privada':'grupo')+'-'+(env.guion||'base')
 if(contenidos.has(variante))return contenidos.get(variante)
 const {iv,cifrado}=env.paquete
 const k=await crypto.subtle.importKey('raw',bytes(env.MATERIAL),'AES-GCM',false,['decrypt'])
 const datos=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv)},k,bytes(cifrado))
 const base=JSON.parse(descomprimir(Buffer.from(datos)).toString("utf8"))
 const {sobre,equivalencias}=env.anexo
   ? incorporar(base.mapa,env.MATERIAL,env.anexo,env.guion) : {sobre:env.sobre}
 let contenido=motor(base,privada?{...env,sobre}:null,equivalencias,env.guion)
 if(env.guion===revision)contenido=conCierre(contenido,base.mapa,privada?env:{MATERIAL:env.MATERIAL},contenido.construir,exigir)
 contenido.guion=env.guion
 contenido.revisionActiva=env.guion===revision
 contenidos.set(variante,contenido)
 return contenido
}
async function leerOrden(req,limite=4096){
 exigir(/^application\/json(?:\s*;|$)/i.test(req.headers.get('Content-Type')||''),'Se requiere JSON.',415)
 exigir(Number(req.headers.get('Content-Length')||0)<=limite,'Solicitud demasiado grande.',413)
 const lector=req.body?.getReader()
 exigir(lector,'Faltan los datos.')
 let largo=0
 const buf=new Uint8Array(limite)
 for(;;){
  const {done,value}=await lector.read()
  if(done)break
  exigir(largo+value.length<=buf.length,'Solicitud demasiado grande.',413)
  buf.set(value,largo);largo+=value.length
 }
 let orden
 try{orden=JSON.parse(texto.decode(buf.subarray(0,largo)))}catch{}
 exigir(objeto(orden),'Se requiere una orden.')
 return orden
}
const tiposApi=new Set(['jorge','control','herramientas','aula','proyeccion','sondeo'])
const privadas=new Set(['jorge','control','herramientas'])
const opcionesSeguras={
 'Cache-Control':'private, no-store, max-age=0','Referrer-Policy':'no-referrer',
 'X-Robots-Tag':'noindex, nofollow, noarchive','X-Content-Type-Options':'nosniff',
 'Cross-Origin-Resource-Policy':'same-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()'
}
function devolver(req,body,status=200,tipo='application/json; charset=utf-8',otros={}){
 const politica="default-src 'none'; script-src 'self'"+(new URL(req.url).pathname.replace(/\/$/,'')==='/jorge'?" blob:":"")+"; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'self'; base-uri 'none'; object-src 'none'; form-action 'self'; frame-ancestors 'none'"
 return new Response(status===304||req.method==='HEAD'?null:body,{status,headers:{...opcionesSeguras,'Content-Type':tipo,'Content-Security-Policy':politica,...otros}})
}
function vista(req,nombre,s,app){
 const tag='W/"'+nombre+'-'+edicion.slice(0,12)+'-'+(app.guion?.slice(0,12)||'base')+'-'+s.version+'"'
 const h={'ETag':tag,'Version':String(s.version),'X-Version':String(s.version)}
 const mismo=req.method!=='POST'&&(req.headers.get('if-none-match')||'').split(',').some(t=>t.trim().replace(/^W\//,'')===tag.replace(/^W\//,''))
 return devolver(req,mismo?null:app.cuerpo(nombre,s),mismo?304:200,undefined,h)
}
async function resolver(req,env){
 const u=new URL(req.url), ruta=u.pathname
 const lee=req.method==='GET'||req.method==='HEAD'
 exigir(ruta==='/api/sala','Recurso no disponible.',404)
 const nombre=u.searchParams.get('vista')
 exigir(tiposApi.has(nombre),'Recurso no disponible.',404)
 const origen=req.headers.get('origin')
 exigir(!origen||origen===u.origin,'Origen no admitido.',403)
 if(privadas.has(nombre)){
  const solicitada=req.headers.get('X-Jorge')||req.headers.get('Authorization')?.match(/^Bearer (.+)$/)?.[1]
  exigir(await coincide(solicitada,env.CLAVE_JORGE),'Revisa la clave de la sala.',401)
 }else exigir(await coincide(req.headers.get('X-Grupo'),env.GRUPO),'Abre el enlace que compartió Jorge.',401)
 const modifica=nombre==='control'||nombre==='sondeo'
 exigir(modifica?req.method==='POST':lee,'Método no admitido.',405)
 let app=await cargar(env,privadas.has(nombre))
 if(nombre==='herramientas')return devolver(req,JSON.stringify({script:app.script,acceso:env.GRUPO,revisionActiva:env.revisionObjetivo?app.guion===env.revisionObjetivo:app.revisionActiva}))
 const orden=modifica?await leerOrden(req,nombre==='control'?16384:4096):null
 for(let intento=0;intento<18;intento++){
  const previa=await env.almacen.leer(app,modifica||intento>0)
  const {sala}=previa
  exigir(sala.huella===huella&&validarSondeo(sala),'Revisa el estado del curso.',503)
  // Una instancia aún puede tener la edición previa en caché. Nunca
  // interpretar los índices reducidos con la secuencia anterior.
  // Solo avanzar entre ediciones instaladas con el mismo mapa. Una
  // instancia rezagada no puede retroceder el cursor ni la edición.
  const origenMapa=ediciones.indexOf(sala.modelo)
  const mismoMapa=origenMapa>=0 && ediciones.indexOf(app.guion)>origenMapa
  if(sala.modelo && sala.modelo!==app.guion && !mismoMapa){
   exigir(origenMapa>=0 && env.recargar,'Recarga el taller para ver la nueva edición.',503)
   app=await cargar(await env.recargar(sala.modelo),privadas.has(nombre))
   exigir(sala.modelo===app.guion,'Espera la actualización de la sala.',503)
  }
  const persistir=async nueva=>{
   nueva.version=sala.version+1
   nueva.edicion=edicion
   return env.almacen.guardar(nueva,previa)
  }
  if(mismoMapa){
   const nueva={...sala,modelo:app.guion}
   if(!await persistir(nueva))continue
   exigir(!modifica,'Se actualizó la sala. Revisa el paso y repite la acción.',409)
   return vista(req,nombre,nueva,app)
  }
  // Única migración del cursor por UID. La escritura condicional protege la
  // orden de un segundo facilitador durante el cambio y conserva los votos.
  if(app.equivalencias && !sala.modelo){
   const indice=app.equivalencias[sala.indice]
   exigir(Number.isInteger(indice)&&Number.isInteger(app.equivalencias[sala.maximo]),'Progreso incompatible.',503)
   // Un ejemplo ya visitado puede quedar después de otro al reordenarse la clase.
   const maximo=Math.max(...app.equivalencias.slice(0,sala.maximo+1))
   const nueva={...sala,indice,maximo,modelo:app.guion}
   if(!await persistir(nueva))continue
   exigir(!modifica,'Se actualizó la sala. Revisa el paso y repite la acción.',409)
   return vista(req,nombre,nueva,app)
  }
  if(!modifica)return vista(req,nombre,sala,app)
  if(nombre==='sondeo'){
   const nueva={...sala}
   let guardar
   try{guardar=await sondear(orden,nueva,app.mapa[sala.indice])}
   catch(err){if([400,409].includes(err.codigo))throw new PeticionInvalida(err.codigo,err.message);throw err}
   if(!guardar||await persistir(nueva))return devolver(req,'{"ok":true}')
  }else{
   const nueva=app.ejecutar(orden,sala)
   if(nueva===sala||await persistir(nueva))return vista(req,'jorge',nueva,app)
   throw new PeticionInvalida(409,'La sala cambió. Revisa el paso y repite la acción.')
  }
  await new Promise(ok=>setTimeout(ok,Math.floor(Math.random()*48)+12))
 }
 throw new PeticionInvalida(409,'Hay varios votos simultáneos. Vuelve a intentarlo.')
}
export default {async fetch(req,env){
 try{return await resolver(req,env)}
 catch(err){
  if(err instanceof PeticionInvalida)return devolver(req,JSON.stringify({error:err.message}),err.codigo)
  console.error('Sala: operación interrumpida',err.name)
  return devolver(req,JSON.stringify({error:'No se pudo acceder a la sala. Conserva los apuntes y vuelve a intentar.'}),503)
 }
}}
