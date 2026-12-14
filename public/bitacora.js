import {esc,btn,icon,modal,toast,$,close,panel} from './base.js'
export const keys='B1.intuicion B1.decision B1.camino B1.fuente B1.verifica B1.vesta B1.primera B1.supuesto B2.bucle B2.senal B2.rival B2.futuro1 B2.futuro2 B2.ambos B2.retroceso B2.ensayo B3.encargo B3.suficiente B3.incompleto B3.distinto B3.final B3.clase B3.uso'.split(' ')
const localKey='futuros.udem.2026.copia.1'
function empty(){
 return {formato:'Futuros UDEM 1',campos:Object.fromEntries(keys.map(k=>[k,''])),titulos:{},notas:{},elecciones:{},borradores:{},variantes:{},ubicacion:'',foco:'',scroll:0}
}
function validated(o){
 const clean=empty()
 if(!o||o.formato!==clean.formato||!o.campos||keys.some(k=>typeof o.campos[k]!=='string')||Object.keys(o.campos).length!==23)throw new Error('Esa copia no contiene los 23 campos del taller.')
 for(const k of ['campos','titulos','notas','elecciones','borradores','variantes']){
  if(typeof o[k]!=='object'||!o[k]||Object.keys(o[k]).length>500)throw new Error('El formato de esta copia es incorrecto.')
  for(const [n,v] of Object.entries(o[k])){
   if(!/^[a-zA-Z0-9/.:-]{1,80}$/.test(n)||['constructor','prototype','toString'].includes(n)||typeof v!=='string')throw new Error('No se reconoce un valor de la copia.')
   clean[k][n]=v
  }
 }
 for(const k of ['ubicacion','foco'])if(typeof o[k]==='string')clean[k]=o[k]
 clean.scroll=Math.max(0,Number(o.scroll)||0)
 if(typeof o.fecha==='string')clean.fecha=o.fecha
 return clean
}
export let book=empty(),saved='',changed=false
let previous=false,initialized=false,emptyAfterErase=false,storedDownload=null
let source=null,problem='',pending=false,refreshing=false,delay,refresh,reset
const sections=['campos','notas','elecciones','borradores','variantes']
const sameContent=(a,b)=>sections.every(k=>JSON.stringify(a[k])===JSON.stringify(b[k]))
const position=()=>({ubicacion:book.ubicacion,foco:book.foco,scroll:book.scroll})
try{
 source=localStorage.getItem(localKey)
 if(source!==null){
  try{book=validated(JSON.parse(source));previous=true;saved='Guardado'}
  catch{problem='original';saved='Sin guardar'}
 }
}catch{saved='Sin guardar'}
export const existed=()=>previous
const titulosF2={
 'F2.inicio':'Compras · Mi primera postura',
 'F2.compra':'Compras · Mi decisión al conocer el plazo',
 'F2.origen':'Recepción · ¿Eran pruebas independientes?',
 'F2.recepcion':'Recepción · La prueba que haría',
 'F2.matriz':'F2 · Contraste de los originales'
}
let lunesVivo=false,rondas=[],rutas
export function labels(rows){
 lunesVivo=rows[0]?.lunesVivo===true
 rondas=['voto1','voto2'].map(tipo=>rows.find(s=>s.lunesVivo&&s.tipo===tipo))
 rutas=rows.find(s=>s.lunesVivo&&s.escribe==='B1.camino'&&s.opciones)
 for(const s of rows){
  if(s.escribe&&keys.includes(s.escribe))book.titulos[s.escribe]=s.pregunta
  if(s.preguntaHotel)book.titulos['B1.decision']='La decisión que voy a investigar'
  for(const k of s.camposJuntos||[])if(keys.includes(k))book.titulos[k]=s.preguntasJuntas[k]
 }
 initialized=true
}
function sinRespuesta(campo){
 if(campo==='L2.06/1.1-revision')return !book.elecciones[campo]?.trim()
 if(lunesVivo&&campo==='F2.origen')return !(book.notas[campo]||book.elecciones['L6.01/1.1'])?.trim()
 if(lunesVivo&&(campo==='F1'||titulosF2[campo]))return !book.notas[campo]?.trim()
 return (campo==='B1.intuicion'||campo==='B1.decision'||lunesVivo&&keys.includes(campo))&&!book.campos[campo]?.trim()
}
export function status(campo){
 const err=saved==='Sin guardar'
 if(!err&&sinRespuesta(campo))return '<span class="save">Sin respuesta</span>'
 const falta=!err&&lunesVivo&&campo==='B1.vesta'&&pendienteVesta(book.campos[campo])
 if(falta)return '<span class="save">'+icon('NotebookPen',17)+' '+esc(saved)+' · '+esc(falta)+'</span>'
 return `<span class="save ${err?'error':''}">${icon(err?'CloudOff':'CheckCheck',17)} ${esc(saved||'Solo en este navegador')}</span>${err?btn('rescate','Rescatar texto','Download','outline small'):''}`
}
function warning(){
 if(problem==='original')return 'No se pudo leer la copia local. Se conserva intacta. Descarga el original y exporta aparte los cambios de esta pestaña.'
 if(problem==='conflict')return 'Hay dos versiones. Exporta esta pestaña antes de cerrarla. La otra versión sigue en este navegador.'
 return 'Conserva esta página abierta.'
}
function originalButton(){
 return problem?btn('original','Descargar original local','Download','small outline'):''
}
let campoActual
function repaint(){
 document.querySelectorAll('[data-save]').forEach(x=>x.innerHTML=status(x.dataset.save))
 const warn=$('#warn')
 if(warn){
  warn.hidden=saved!=='Sin guardar'
  if(!warn.hidden)warn.innerHTML='Sin guardar. '+warning()+' '+originalButton()+btn('rescate','Rescatar texto','Download','small outline')+btn('export','Exportar copia editable','','small outline')
 }
 const live=$('#estadoBitacora')
 const campo=panel.open?document.activeElement?.dataset.key:campoActual
 const falta=lunesVivo&&campo==='B1.vesta'&&pendienteVesta(book.campos[campo])
 const message=saved==='Sin guardar'?'Sin guardar. '+warning():sinRespuesta(campo)?'Sin respuesta':falta?saved+'. '+falta:saved
 if(live&&live.textContent!==message)live.textContent=message
}
function failed(){
 clearTimeout(delay);saved='Sin guardar';repaint()
}
// El evento storage puede llegar después de un desplazamiento o de una pulsación.
// Releer antes de escribir impide que una pestaña rezagada reponga una copia anterior.
function reconcile(){
 const raw=localStorage.getItem(localKey)
 if(raw===source)return !problem
 if(raw===null){reset(true);return false}
 let current
 try{current=validated(JSON.parse(raw))}
 catch{source=raw;problem='original';failed();return false}
 const prior=source===null||problem?empty():validated(JSON.parse(source))
 if(problem||(pending&&!sameContent(prior,current))){
  source=raw;problem='conflict';storedDownload=null;failed();return false
 }
 source=raw
 // La navegación es independiente. Los cambios de scroll no deben robar el foco.
 if(sameContent(prior,current))return true
 book=Object.assign(current,position())
 previous=true;emptyAfterErase=false;storedDownload=null
 clearTimeout(delay);saved='Guardado'
 refresh()
 return true
}
export function save(edit=true){
 if(refreshing)return
 if(edit){changed=true;pending=true;emptyAfterErase=false;book.fecha=new Date().toISOString()}
 if(emptyAfterErase||(!initialized&&!edit))return
 clearTimeout(delay)
 try{
  if(!reconcile()){if(problem)failed();return}
  const raw=JSON.stringify(book)
  if(source!==raw)localStorage.setItem(localKey,raw)
  source=raw;pending=false
  saved=edit?'Guardando…':'Guardado';repaint()
  if(edit)delay=setTimeout(()=>{saved='Guardado';repaint()},380)
 }catch{failed()}
}
export function remember(s){
 campoActual=s.lunesVivo&&s.uid==='L6.01/1.1'?'F2.origen':s.etiquetaPractica?s.uid+'-revision':s.escribe
 if(book.ubicacion!==s.uid){book.ubicacion=s.uid;book.foco='';book.scroll=0}
 save(false)
}
// El voto actual se edita sin arrastrar la otra ronda al mismo recuadro.
// El campo canónico sigue siendo B1.vesta, también para las copias antiguas.
export function votos(text){
 const pos=text.search(/^Ahora · [ABC] porque /m)
 if(pos<0)return [text,'']
 // Algunas copias guardaron el primer voto al final al hacerlo desde Pasos.
 const antes=text.search(/^Antes · [ABC] porque /m)
 if(antes>pos)return [text.slice(antes),text.slice(0,antes).replace(/\r?\n$/,'')]
 return [text.slice(0,pos).replace(/\r?\n$/,''),text.slice(pos)]
}
function motivo(t){return t.replace(/^(Antes|Ahora) · [ABC] porque /,'')}
// La plantilla se guarda al elegir una opción. Los espacios de la plantilla
// no son motivos ni la condición que se necesita para volver al comité.
export function pendienteVesta(text,ambas=!!rondas[1]){
 const [antes,ahora]=votos(text)
 if(!/^Antes · [ABC] porque /.test(antes))return 'Falta el primer voto'
 if(!motivo(antes).trim())return 'Falta la primera razón'
 if(!ambas&&!ahora)return ''
 if(!ahora)return 'Falta el segundo voto'
 const [razon,condicion]=motivo(ahora).split(/^Reabro si\b/im)
 if(!razon.trim())return 'Falta la segunda razón'
 return condicion?.trim()?'':'Falta completar «Reabro si…»'
}
export function marcarVoto(text,segunda,letra){
 const partes=votos(text),i=segunda?1:0
 partes[i]=(segunda?'Ahora':'Antes')+' · '+letra+' porque '+motivo(partes[i])
 if(segunda&&!/^Reabro si\b/im.test(partes[1]))partes[1]+='\nReabro si '
 return partes.filter(Boolean).join('\n')
}
function valor(el){
 const k=el.dataset.key
 const text=book[el.dataset.note==='1'?'notas':'campos'][k]||''
 return el.dataset.ronda?motivo(votos(text)[Number(el.dataset.ronda)-1]):text
}
export function inputField(k,note=false,id='',inicio='',op={}){
 const question=op.label||(note?(titulosF2[k]||'Mi apunte en '+k):book.titulos[k])
 if(!question)return ''
 const val=(note?book.notas:book.campos)[k]||''
 const text=op.ronda?motivo(votos(val)[op.ronda-1]):val
 // HTML descarta el primer salto de línea de un textarea. Conserva el del texto.
 return `<div class="editor"><label ${op.oculta?'class="solo-lector" ':''}for="resp${id}">${esc(question)}</label>
 <textarea id="resp${id}" rows="${op.rows||(note?3:5)}" spellcheck="true" data-key="${esc(k)}" data-note="${note?1:0}" ${op.ronda?'data-ronda="'+op.ronda+'"':''} placeholder="${esc(inicio||(note?'Anota tu primera lectura…':'Escribe aquí con tus palabras…'))}">\n${esc(text)}</textarea><div class="saveRow"><span data-save="${esc(k)}">${status(k)}</span><span>${icon('LockKeyhole',14)} Privado</span></div></div>`
}
export function printOutput(){
 const parts=keys.filter(k=>book.titulos[k]||book.campos[k]).map(k=>[book.titulos[k]||k,book.campos[k]||'—'])
 for(const [k,t] of Object.entries(book.notas))if(t)parts.push([titulosF2[k]||'Mi apunte en '+k,t])
 return parts
}
function download(content,file,type){
 const url=URL.createObjectURL(new Blob([content],{type}))
 const a=document.createElement('a');a.href=url;a.download=file
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export function copyPanel(){
 modal('Mi copia',`<p>Puedes llevar tu bitácora a otro dispositivo con una copia editable. Tus escritos permanecen en este navegador.${lunesVivo?'':' Solo se envía tu voto si eliges enviarlo.'}</p>
 <p data-save>${status()}</p>${problem?`<p>${warning()}</p>${originalButton()}`:''}
 <div class="stack">${btn('export','Exportar copia editable','Download','primary')}${lunesVivo?btn('verificar','Comprobar mi copia','CheckCheck','outline'):''}${btn('import','Recuperar copia','Upload','outline')}${btn('print','Leer o imprimir','Printer','outline')}${btn('rescate','Rescatar texto','FileText','outline')}</div>
 <p class="subtle">El archivo JSON incluye tu trabajo y el punto de regreso. Guárdalo en un lugar privado. La salida de lectura se puede imprimir o guardar en PDF.</p><hr>
 <h3>¿Computadora compartida?</h3><p>Exporta tu copia y comprueba que puedas localizarla antes de borrar el trabajo de este navegador. Conserva tus descargas en un lugar seguro.</p>${btn('erase','Borrar datos locales','Trash2','danger')}`)
}
function printed(){
 return '<h1>Mi bitácora</h1><h3>Futuros Estratégicos para Negocios · UDEM</h3>'+printOutput().map(([k,t])=>'<h3>'+esc(k)+'</h3><p class="pre">'+esc(t)+'</p>').join('')
}
export function setupBook(update){
 let buffer=null,originalDownload=null
 const live=document.createElement('span')
 live.id='estadoBitacora';live.setAttribute('role','status');live.setAttribute('aria-atomic','true')
 live.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'
 document.body.append(live)
 refresh=()=>{
  const active=document.activeElement
  const cursor=active.tagName==='TEXTAREA'?[active.selectionStart,active.selectionEnd]:null
  refreshing=true
  try{
   // Conserva el trazo que aún no se ha incorporado al apunte.
   if(!$('.trazo-panel'))update('sincronizar')
   document.querySelectorAll('textarea[data-key]').forEach(el=>{
    const value=valor(el)
    if(el.value!==value)el.value=value
   })
   if(cursor&&active.id){
    const el=document.getElementById(active.id)
    if(el&&el.value===active.value){el.focus({preventScroll:true});el.setSelectionRange(...cursor)}
   }
   if($('#ventana[open] [data-act=imprimir], #ventana[open] [data-act=apply], #ventana[open] [data-act=confirmErase]')){
    buffer=null;close();toast('Otra pestaña modificó tu copia. Revisa el texto antes de continuar.')
   }
   repaint()
  }finally{refreshing=false}
 }
 reset=remote=>{
  source=null;problem='';pending=false;emptyAfterErase=true;previous=false
  storedDownload=null;originalDownload=null;book=empty();buffer=null;clearTimeout(delay);saved='';changed=false
  $('#papel').replaceChildren();close()
  window.dispatchEvent(new Event('udem:borrado'))
  update(remote?'sincronizar':false);repaint()
  toast(remote?'Se borró el trabajo desde otra pestaña.':'Se borró el trabajo de este navegador.')
 }
 function sync(){
  try{reconcile()}catch{failed()}
 }
 window.addEventListener('storage',e=>{if(e.key===localKey||e.key===null)sync()})
 window.addEventListener('pageshow',sync)
 window.addEventListener('beforeprint',()=>{if($('#ventana[open] [data-act=imprimir]'))$('#papel').innerHTML=printed()})
 window.addEventListener('afterprint',()=>$('#papel').replaceChildren())
 document.addEventListener('input',ev=>{
  const el=ev.target,k=el.dataset.key;if(!k)return
  const note=el.dataset.note==='1'
  if(!note&&!keys.includes(k))return
  if(el.dataset.ronda&&k==='B1.vesta'){
   const parts=votos(book.campos[k])
   const pos=Number(el.dataset.ronda)-1
   const prefix=parts[pos].match(/^(Antes|Ahora) · [ABC] porque /)?.[0]||''
   parts[pos]=prefix+el.value
   book.campos[k]=parts.filter(Boolean).join('\n')
  }else book[note?'notas':'campos'][k]=el.value
  if(!el.dataset.ronda&&lunesVivo&&k==='B1.vesta'){
   // Al editar ambos votos desde Bitácora la letra escrita es la vigente.
   const partes=votos(el.value)
   rondas.forEach((s,i)=>{
    if(!s)return
    const letra=partes[i].match(/^(?:Antes|Ahora) · ([ABC]) porque /)?.[1]
    const opcion=s.opciones?.find(op=>op.startsWith(letra+' · '))
    if(opcion)book.elecciones[s.uid]=opcion
    else delete book.elecciones[s.uid]
   })
  }
  if(rutas&&k==='B1.camino'){
   const opcion=rutas.opciones.find(op=>op===el.value.trim())
   if(opcion)book.elecciones[rutas.uid]=opcion
   else delete book.elecciones[rutas.uid]
  }
  book.foco=k
  document.querySelectorAll('[data-key]').forEach(other=>{if(el!==other&&other.dataset.key===k)other.value=valor(other)})
  save()
 })
 document.addEventListener('click',e=>{
  const a=e.target.closest('[data-act]')?.dataset.act
  if(a==='copia')copyPanel()
  if(a==='original'&&problem&&source!==null){
   download(source,'Futuros-original-local.json','application/json')
   originalDownload=source;toast('Conserva este archivo privado antes de recuperar una copia.')
  }
  if(a==='export'){
   const data=JSON.stringify(book,null,2);download(data,'Futuros-mi-bitacora.json','application/json')
   storedDownload=book.fecha||'sinfecha';toast('Copia solicitada. Comprueba tu carpeta de descargas.')
  }
  if(a==='rescate'){
   const choices=Object.entries(book.elecciones).map(([k,t])=>k+' · '+t)
   const parts=['Mi bitácora · Futuros Estratégicos para Negocios',...printOutput().map(([k,t])=>k+'\n'+t)]
   if(choices.length)parts.push('Mis elecciones y prácticas\n'+choices.join('\n'))
   if(Object.keys(book.borradores).length)parts.push('Mis borradores\n'+Object.values(book.borradores).join('\n\n'))
   const txt=parts.join('\n\n')
   download(txt,'Futuros-rescate.txt','text/plain;charset=utf-8')
   modal('Rescatar texto',`<p>Conserva el archivo de texto o selecciona y copia el contenido antes de salir.</p><textarea rows="12" readonly id="rescatado">${esc(txt)}</textarea>${btn('export','Exportar copia editable','Download','primary')}`);$('#rescatado').select()
  }
  if(a==='print')modal('Mi bitácora',printed()+btn('imprimir','Imprimir o guardar PDF','Printer','primary'),'wide')
  if(a==='imprimir'){
   close();$('#papel').innerHTML=printed()
   try{window.print()}finally{$('#papel').replaceChildren()}
  }
  if(a==='import'||a==='verificar'){
   const f=document.createElement('input');f.type='file';f.accept='application/json,.json'
   f.onchange=async()=>{
    const file=f.files[0];if(!file)return
    try{
     if(file.size>16000000)throw new Error('Esta copia es demasiado grande para abrirla aquí.')
     const copy=validated(JSON.parse(await file.text()))
     if(a==='verificar'){
      const same=sameContent(copy,book)
      const entries=['B1.intuicion','B1.decision','B1.vesta','B1.primera','B1.supuesto','B3.clase']
      const items=entries.map(k=>{
       const texto=copy.campos[k]
       const falta=k==='B1.vesta'&&texto.trim()?pendienteVesta(texto,true):''
       return '<details class="notebook-item"><summary>'+icon(texto.trim()&&!falta?'CheckCheck':'NotebookPen',16)+esc(book.titulos[k]||copy.titulos[k]||k)+(falta?' · '+esc(falta):'')+icon('ChevronDown',16)+'</summary><p class="pre">'+esc(texto||'Sin respuesta en el archivo.')+'</p></details>'
      }).join('')
      modal('Comprobar mi copia','<p><b>'+esc(file.name)+'</b> se abrió correctamente. '+(same?'Su contenido coincide con tu bitácora.':'Su contenido es distinto del que tienes en este navegador.')+'</p><p>Esta vista es de solo lectura. Tu bitácora local sigue intacta.</p>'+items+'<div class="actions sticky">'+(same?'':btn('export','Exportar la versión actual','Download','primary'))+btn('cerrar','Volver a Sesión','CornerUpLeft','dark')+'</div>','wide')
      return
     }
     buffer=copy
     modal('Recuperar copia',`<p>${esc(file.name)} contiene ${Object.values(buffer.campos).filter(Boolean).length} respuestas de las 23 posibles.</p><p>Al recuperar se sustituirá el trabajo local. Para conservar las dos versiones, exporta primero la actual.</p>${problem?`<p>${warning()}</p>${originalButton()}`: ''}<div class="stack">${btn('apply','Recuperar y continuar','Upload','primary')}${btn('export','Exportar la versión actual','Download','outline')}${btn('cerrar','Cancelar')}</div>`)
    }catch(err){modal('No se pudo abrir la copia',`<p>${esc(err instanceof SyntaxError?'Selecciona una copia JSON del taller.':err.message)} Tu trabajo actual sigue intacto.</p>${btn(a,'Elegir otro archivo','Upload','primary')}`)}
   };f.click()
  }
  if(a==='apply'&&buffer){
   if(problem&&originalDownload!==source){toast('Descarga el original local antes de sustituirlo.');return}
   problem=''
   book=buffer;buffer=null;storedDownload=null;originalDownload=null;save();close()
   const repaso=update(true)
   toast((saved==='Sin guardar'?'Copia abierta. Sin guardar. Conserva el archivo original.':'Copia recuperada.')+(repaso?' Para seguir la sesión, pulsa «Volver al grupo».':''))
  }
  if(a==='erase'){
   if(problem&&originalDownload!==source){toast('Descarga también el original local antes de borrar.');return}
   if(!storedDownload||storedDownload!==(book.fecha||'sinfecha')){toast('Primero exporta una copia de la versión actual.');return}
   modal('Borrar de este navegador',`<p>Se eliminarán respuestas, apuntes y borradores de este navegador. Tu archivo descargado se conserva. Comprueba que lo tienes antes de continuar.</p>${btn('confirmErase','Ya tengo la copia. Borrar','Trash2','danger')} ${btn('cerrar','Cancelar')}`)
  }
  if(a==='confirmErase'){
   try{
    if(source!==localStorage.getItem(localKey)||!storedDownload||storedDownload!==(book.fecha||'sinfecha')){
     sync();toast('La copia cambió. Vuelve a exportarla antes de borrar.');return
    }
    localStorage.removeItem(localKey)
   }catch{toast('No se pudo borrar. Revisa los permisos del navegador.');return}
   reset(false)
  }
 })
 window.addEventListener('beforeunload',ev=>{if(saved==='Sin guardar'&&changed){ev.preventDefault();ev.returnValue=true}})
}
