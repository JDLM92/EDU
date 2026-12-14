// La maqueta y la miniatura reciben exclusivamente el estímulo ya liberado.
// Los números de las comparaciones proceden del texto actual, nunca de la clave.
import {esc,flow} from './base.js'
import {grabado,sello,sobre,operacion,servicios} from './grabados.js'
import {demostracion} from './demostraciones.js'

const tipos = new Map()
function asignar(forma,claves) {
 for(const clave of claves.split(' '))tipos.set(clave,forma)
}
// Una ilustración abre un caso. En las preguntas breves el grabado deja sitio a la voz.
asignar('hotel','L1.01/1.1 L2.02/1.1 M2.03/1.1 M5.06/1.3 M8.01/2.1 M8.01/2.2')
asignar('noche','M4a.01 M4a.02 M5.07/1.3')
asignar('cafe','L1.01/1.2 L2.04/1.2 L9.03/1.3 M7.01/1.2')
asignar('parque','L7.01 M1.05')
asignar('horizonte','L7.04 M4b.04')
asignar('decision','L7.05')
asignar('archivo','M1.02/1.1')
asignar('ruta','L2.02/1.3 M5.08 M6.04')
asignar('paquete','L4.07/1.2 L5.02/2.1 L5.03/1.2 L6.06')
asignar('archivo','L2.07/1.2 L2.10/1.1 L4.01 L6.02/1.2 L8.04/1.1 M6.01')
asignar('tienda','L2.11 L3.03 L3.06/1.1 L3.08 L4.02 M3.01/1.2')
asignar('libreta','L1.02 L2.07/1.1 L8.03 M1.01/1.1 M3.02/1.2 M7.07 M8.01/1.1')
const escenas=new Set(['hotel','noche','cafe','parque','ruta','paquete','archivo','tienda','libreta'])
asignar('cruce','L1.05/1.1 L3.10 L7.06 L9.02 M3.03/1.2 M6.02 M8.08')
asignar('amanecer','L1.05/1.2 M8.09')
asignar('cruz','L2.09 L6.04 L8.04/1.3 M2.06 M3.02/1.1 M7.01/1.3 M8.02')
asignar('ondas','L3.09/1.1 M2.05/1.1 M3.04/1.2 M7.06/1.2')
asignar('capas','L2.08 L3.09/1.2 L8.02 M1.04/1.1 M7.01/1.4')
asignar('pluma','L4.06 L8.04/1.2 L9.03/1.1 M1.03/1.1 M3.04/1.1 M7.06/1.1 M8.05')
asignar('decision','L1.03 L4.07/1.1 L7.07 M3.03/1.1 M4a.07/1.1 M4b.05 M7.01/1.1')
asignar('lente','L3.04 L6.03 L6.05 L8.01 M2.05/1.2 M6.03 M8.04')
asignar('puente','M2.07 M4a.07/1.2')
asignar('bucle','M2.04 M8.07')
asignar('voz','M8.06')
asignar('crecimiento','M4a.03')
asignar('colapso','M4a.04')
asignar('disciplina','M4a.05')
asignar('transformacion','M4a.06')
asignar('ensayo1','M7.02')
asignar('ensayo2','M7.03')
asignar('ensayo3','M7.04')
const tonos=new Map()
function color(tema,claves){for(const k of claves.split(' '))tonos.set(k,tema)}
color('tinta','L1.01/1.2 L1.05/1.2 L2.02/1.3 L2.06 L2.10/1.2 L3.02/1.2 L3.09/1.1 L4.03 L4.07/1.2 L5.02/2.2 L5.04/2.2 L6.01/1.2 L6.04 L7.01 L7.05 L8.01 L8.04/1.3 L9.03/1.3 M1.01/1.1 M1.02/1.2 M1.03/1.2 M1.04/1.2 M2.02/1.2 M2.04 M3.02/1.1 M3.03/1.2 M4a.01 M4a.04 M4a.06 M4a.07/1.2 M4b.03/1.2 M4b.08 M5.07/1.2 M5.07/1.3 M6.02 M7.01/1.1 M7.03 M7.07 M8.01/1.1 M8.01/4.1 M8.07 M8.09 M8.10/3.1')
color('menta','L1.05/1.1 L2.05 L2.07/1.2 L3.03 L3.09/1.2 L4.04 L5.03/1.3 L5.04/1.2 L6.02/1.1 L7.04 L8.04/1.2 L9.02 M1.04/1.1 M2.01/1.2 M2.05/1.2 M3.01/1.2 M4a.03 M4b.06 M5.06/1.3 M6.04 M7.04 M7.06/1.2 M8.01/3.1 M8.04 M8.08')
color('sol','L1.02 L2.08 L6.06 L9.03/1.1 M2.06 M4b.04 M5.08 M7.06/1.1')

const bloque=(clase,html)=>'<div class="'+clase+'">'+html+'</div> '
const parte=(clase,html)=>'<span class="'+clase+'">'+html+'</span> '
const marca=(texto,simbolo=sello)=>parte('firma',simbolo+parte('rotulo',esc(texto)))
const lista=(items,fn)=>items.map(fn).join(' ')
const num=t=>esc(t).replace(/([+−]?\$?\d+(?:[.,:]\d+)*(?:\s?%)?)/g,'<b>$1</b>')
const datos=items=>lista(items,linea=>parte('linea',num(linea)))
const pie=texto=>parte('fuente',esc(texto))
function grafica(nombre){
 if(!nombre)return ''
 return bloque('estampa',escenas.has(nombre)?'<img alt="" draggable="false" src="/tinta/'+nombre+'.svg">':grabado(nombre))
}
function etiqueta(t){
 const sep=t.indexOf(' · ')
 return sep<0?esc(t):parte('ancla',esc(t.slice(0,sep)))+' · '+esc(t.slice(sep+3))
}
function renglones(items,iconos=false){
 return bloque('renglones'+(iconos?' puntos':''),lista(items,t=>parte('fila',etiqueta(t))))
}
function alternativas(opciones){
 return opciones?.length?bloque('elecciones',lista(opciones,t=>parte('opcion',esc(t)))):''
}
function hoja(tipo,contenido,arte='',tono=''){
 const clase=arte?escenas.has(arte)?' escena':' signo':''
 return bloque('ed '+tipo+clase+' '+tono,bloque('cuerpo',contenido)+grafica(arte))
}
function resultado(texto){
 const [op,resto]=texto.split(' = ')
 const [,importe,unidad]=resto.match(/^([^ ]+) (.+)$/)
 const cantidad=Number(importe.replace('−','-').replaceAll(',',''))
 return bloque('ed resultado signo tinta '+(cantidad<0?'menos':cantidad>0?'mas':'igual'),bloque('cuerpo',
  '<h1>'+parte('operacion',esc(op)+' =')+' '+parte('saldo',esc(importe))+' '+parte('unidad',esc(unidad))+'</h1>')+bloque('estampa',servicios(parseInt(op,10),cantidad)))
}
function conteo(votos){
 const max=Math.max(1,...Object.values(votos).flatMap(r=>Object.values(r)))
 return hoja('votacion','<h1>Comité de Vesta</h1>'+bloque('rondas',lista(Object.entries(votos),([n,r])=>
   bloque('ronda','<h2>Ronda '+esc(n)+'</h2>'+lista(Object.entries(r),([k,v])=>
    '<div class="voto" style="--parte:'+100*v/max+'%">'+esc(k)+' · '+esc(v)+'</div>')))),'','tinta')
}
export function componer(s,votos){
 if(!s?.proyeccion)return ''
 if(votos)return conteo(votos)
 const {id,uid,proyeccion:t,detalle:d=''}=s
 const arte=s.tipo==='dosOfertas'?null:tipos.get(uid)||tipos.get(id)
 const tono=tonos.get(uid)||tonos.get(id)||''
 const lineas=d.split('\n')
 const [a,b,c,e]=lineas
 const h=(texto,clase='')=>'<h1 class="'+clase+'">'+texto+'</h1>'
 const titulo=h(esc(t))
 const p=html=>'<p class="datos">'+html+'</p> '
 const lam=(forma,contenido,ilustracion=arte,tema=tono)=>hoja(forma,contenido,ilustracion,tema)
 const ejemplo=demostracion(s.tipo,d)
 if(ejemplo){
  const contenido=datos(lineas.slice(1))
  const texto=titulo+pie(a)+p(s.tipo==='demo-taller'?contenido.replaceAll(' · ',parte('separa',' · ')):contenido)
  return bloque('ed ejemplo '+ejemplo.tono,bloque('cuerpo',texto)+bloque('estampa',ejemplo.arte))
 }
 if(s.tipo==='correo'||id==='M4a.01')return lam('correo',marca(t+(s.tipo==='correo'?' · Simulación':''),sobre)+h(esc(d)))
 if(id==='M8.10')return lam('dictamen',renglones(lineas)+titulo,uid==='M8.10/3.1'?'hotel':null)
 if(uid==='M2.02/1.2')return lam('sistema',titulo+flow(s.detalle))
 if(id==='L1.04')return lam('sondeo-proy',titulo+p(lista(lineas,l=>parte('fila',esc(l)))),'idea')
 if(uid==='L1.01/1.2')return lam('elegir',titulo+renglones(s.opciones,true))
 if(uid==='L2.02/1.2'){
  return lam('cotejo',titulo+pie(a)+bloque('pareja',lista(b.split(' · '),v=>bloque('muestra',num(v)))))
 }
 // Confrontar dos textos sin conferir más autoridad a una de las versiones.
 // El paso de Compras también puede recibir la tabla de una edición anterior.
 if(lineas.length===3&&['L2.04/1.2','L4.02/1.1','L5.04/2.2'].includes(uid)){
  const dos=lista([b,c],v=>{
   const pos=v.indexOf(' · ')
   const autor=pos<0?'':parte('rotulo-cita',esc(v.slice(0,pos)))
   return bloque('muestra',autor+num(pos<0?v:v.slice(pos+3)))
  })
  return lam('cotejo citas',titulo+pie(a)+bloque('pareja',dos),null)
 }
 if(['L2.01','L2.03','L2.04'].includes(id)){
  return lam('cotejo',titulo+pie(a)+bloque('pareja',lista([b,c],v=>{
   const partes=v.split(' · ')
   return bloque('muestra',partes.length===1?num(v):parte('titular',esc(partes[0]))+' · '+num(partes.slice(1).join(' · ')))
  })))
 }
 if(id==='L4.05'){
  const [autor,pregunta]=t.split(' · ')
  return lam('permiso',h(parte('autor',esc(autor)+' ·')+' '+esc(pregunta))+p(esc(d)))
 }
 if(id==='L2.05'||id==='L4.04'||id==='M5.01'||uid==='M1.01/1.2'||uid==='L9.01/1.1'||uid==='L9.03/1.2'){
  return lam('indice',titulo+renglones(lineas,true))
 }
 if(id==='L2.06'||/^M4b\.(03|06|07|08)$/.test(id)){
  const [label,via]=d.includes(' · ')?d.split(' · '):['',d]
  const ruta=via.split(' → ')
  return lam('trayecto'+(id==='L2.06'?' acciones':''),titulo+(label?pie(label+' ·'):'')+bloque('secuencia n'+ruta.length,lista(ruta,(item,i)=>
    (i?parte('flecha','→')+' ':'')+parte('estacion',(id==='L2.06'?operacion(i):'')+esc(item)))))
 }
 if(id==='L4.03'&&lineas.length===3){
  return lam('lectura',titulo+pie(a)+p(parte('lateral',esc(b))+parte('pasaje',esc(c))))
 }
 if(['L2.10','L2.11','L3.01','L3.05','L4.02','L4.03'].includes(id)){
  return lam('lectura',titulo+pie(a)+p(lista(lineas.slice(1),(v,i)=>parte(i>0&&id==='L3.05'?'lateral':'pasaje',num(v)))))
 }
 if(id==='L2.12'||id==='L3.02'){
  const expr=id==='L2.12'?c:(b||a)
  const [cuenta,...resto]=expr.split(' minutos')
  return lam('cuenta',titulo+(b?pie(a):'')+(id==='L2.12'?parte('indicio',esc(b)):'')+p(parte('importe',esc(cuenta))+' '+parte('nota','minutos'+esc(resto.join(' minutos'))))+(e?parte('secuencia-baja',esc(e)):''))
 }
 if(uid==='L3.06/1.2'||uid==='M3.01/1.1'){
  const raw=uid==='L3.06/1.2'?[b,c].map(v=>v.replace(' · ',' ')):c.split(' · ')
  const mes=v=>v.replace(/\d+[.]\d+ *%/,'').trim()
  const valores=raw.map(v=>parseFloat(v.match(/[\d.]+\s*%/)[0]))
  return lam('tasas',titulo+pie(a)+(uid==='M3.01/1.1'?parte('indicio',esc(b)):'')+
   bloque('comparacion',lista(raw,(v,i)=>'<span class="periodo" style="--largo:'+valores[i]*100/Math.max(...valores)+'%">'+parte('fecha-mes',esc(mes(v)))+' '+parte('tasa',esc(v.slice(mes(v).length).trim()))+'</span>')))
 }
 if(id.startsWith('L5.')&&!arte){
  const texto=lineas.filter(v=>/^[AB] · /.test(v))
  if(texto.length===2){
   const [n1,n2]=texto
   const tieneTitulo=n1!==a,nota=tieneTitulo?e:c
   return lam('ofertas',titulo+(tieneTitulo?pie(a):'')+bloque('registro',lista(texto,v=>parte('partida',num(v))))+
    (nota?parte('condiciones',esc(nota)):'')+alternativas(s.opciones))
  }
  return lam('despeje',titulo+pie(a)+p(parte('importe',esc(b))+' '+parte('nota',esc(c))))
 }
 if(['L6.01/1.3','L6.02/1.1'].includes(uid)){
  const origenes=d.split(/\s+\/\s+/)
  return lam('cotejo fuentes',titulo+bloque('pareja',lista(origenes,v=>bloque('muestra',datos(v.split('\n'))))))
 }
 if(['L6.01','L6.02'].includes(id)&&!arte)return lam('estudio',titulo+p(datos(lineas))+(s.tipo==='unJuicio'?'':alternativas(s.opciones)),'capas')
 if(id==='L7.01')return lam('comite',titulo+pie(a)+renglones(lineas.slice(1)))
 if(id==='L7.03'){
  return lam('expediente naves',titulo+pie(a)+p(num(b)))
 }
 if(id==='L7.02'){
  const contexto=lineas.slice(0,-1).join('\n')
  return lam('expediente',titulo+pie(contexto)+p(num(lineas.at(-1))),'capas')
 }
 if(id==='L7.07')return lam('revotar',titulo+p(datos(lineas))+(s.tipo==='voto2'&&d.startsWith('Esperar')?'':renglones(s.opciones)),null)
 if(uid==='M1.04/1.2'){
  return lam('cotejo fuentes',titulo+pie(a)+bloque('pareja',lista([b,c],v=>bloque('muestra',etiqueta(v)))))
 }
 if(/^M1\.0[234]$/.test(id)&&d){
  return lam('expediente',titulo+pie(a)+p(datos(lineas.slice(1))),'parque')
 }
 if(/^M2\.0[12]/.test(id)||uid==='M2.03/1.2')return lam('flechas',titulo+p(datos(lineas)))
 if(['M4a.03','M4a.04','M4a.05','M4a.06','M7.02','M7.03','M7.04','M8.06','M8.07','L3.09'].includes(id)){
  const [tipo,...q]=t.split(' · ')
  return lam('futuro',h(parte('categoria',esc(tipo)+' ·')+' '+esc(q.join(' · ')))+(d?p(esc(d)):''))
 }
 if(id==='M4a.08'||id==='M4b.01')return lam('cotejo reglas',titulo+pie(a)+bloque('pareja',lista([b,c],v=>bloque('muestra',esc(v)))))
 if(/^M5\.0[3-6]$/.test(id)&&uid.endsWith('/1.2'))return resultado(t)
 if(uid==='M5.06/1.3'&&c?.endsWith(' MXN por día')){
  const [pares,unidad]=c.split(/ (?=MXN por día$)/)
  const filas=pares.split(/\s+(?=\d+ → )/)
  const cabecera=bloque('cabecera',parte('volumen','Desayunos')+parte('moneda','Saldo en '+esc(unidad)))
  return lam('garantia',titulo+pie(a)+p(esc(b))+bloque('saldos',cabecera+lista(filas,v=>parte('balance',num(v)))))
 }
 if(/^M5\.0[2-6]$/.test(id)&&d)return lam('laboratorio',titulo+pie(a)+bloque('factores',lista(b.split(' · '),(v,i)=>parte('factor',num(v)+(i<2?' '+parte('medio','·'):''))))+(c?p(esc(c)):''))
 if(id==='M7.05')return lam('estudio',titulo+p(esc(d))+alternativas(s.opciones),'cruce')
 if(uid==='M8.01/3.1')return lam('cotejo',titulo+pie(a)+bloque('pareja',lista([b,c],v=>bloque('muestra',num(v)))))
 if(uid==='M8.01/4.1')return lam('ofertas corte',titulo+pie(a)+bloque('registro',lista([b,c],v=>parte('partida',num(v))))+parte('condiciones',num(e)))
 if(id==='M8.03')return lam('tiempos',titulo+bloque('tiempos-clase',lista(d.split(' / '),(v,i)=>parte('fase',num(v)+(i<3?' '+parte('separador','/') :'')))))
 if(s.tramo==='M8.01/2')return lam('revision',titulo+pie(a)+p(num(b)))
 const cuerpo=titulo+(d?p(datos(lineas)):'')
 if(arte)return lam('pregunta'+(lineas.length>=3||d.length>120?' extensa':''),cuerpo)
 return lam('pregunta',cuerpo,'idea')
}

// La tarjeta de Jorge y el proyector tienen su propio ancho y alto.
// Ajuste por espacio realmente ocupado, también al volver de otra pestaña.
function medir(caja){
 const destino=caja?.firstElementChild, cuerpo=destino?.firstElementChild
 if(!cuerpo||!caja.clientWidth||!caja.clientHeight)return
 const limite=caja.getBoundingClientRect()
 const cabe=k=>{
  destino.style.setProperty('--k',k)
  const r=cuerpo.getBoundingClientRect()
  return r.height<=destino.clientHeight-parseFloat(getComputedStyle(destino).paddingTop)-parseFloat(getComputedStyle(destino).paddingBottom)+.3 &&
    cuerpo.scrollWidth<=cuerpo.clientWidth+1 && r.x>=limite.x-1 && r.right<=limite.right+1
 }
 if(cabe(1))return
 let inf=.3,sup=1
 for(let i=0;i<8;i++){
  const k=(inf+sup)/2
  if(cabe(k))inf=k
  else sup=k
 }
 cabe(inf)
}
let vista
const observador=new ResizeObserver(entradas=>entradas.forEach(x=>medir(x.target)))
document.fonts.addEventListener('loadingdone',()=>medir(vista))
export function encuadrar(caja){
 observador.disconnect()
 vista=caja
 if(!caja)return
 medir(caja)
 observador.observe(caja)
}
