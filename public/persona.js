import {componer,encuadrar} from './laminas.js'
import {abrirFicha} from './ficha.js'
import {accesoIA,abrirGuia} from './guia-ia.js'
import {practica} from './practica.js'
import {sondeo} from './sondeo.js'
import {iniciarBucle} from './bucle.js'
import {matriz} from './contraste.js'
import {tareaLunes,iniciarPregunta,cambiarCaso,casoInicial,notasF2} from './lunes.js'
import {app,icon,btn,$,esc,brand,toast,panel,modal,close,sync,day,flow,paragraphs} from './base.js'
import {keys,book,save,saved,status,labels,remember,inputField,setupBook,existed,marcarVoto,pendienteVesta} from './bitacora.js'
let room,step,follow=true,off=false,restoring=false
const accesoPerdido='Guarda una copia en «Mi copia». Sin cerrar esta página, abre el enlace completo del chat de Zoom en otra pestaña. Si sigue fallando, pide a Jorge que lo comparta de nuevo.'
const rows=()=>room.estados, live=()=>rows()[room.indice], closed=()=>live().id.startsWith('M8.')
const available=s=>!closed()||!(s.consulta||s.tipo==='repetir')
const review=s=>available(s)&&(s.tipo!=='intervalo'||s.uid===live().uid)
const here=()=>rows().findIndex(z=>z.uid===step.uid)
const byChoice=id=>book.elecciones[rows().find(x=>x.id===id&&x.opciones)?.uid]||''
const trials=['B3.suficiente','B3.incompleto','B3.distinto']
const trial=()=>trials[Number(byChoice('M7.05').slice(-1))-1]
const route=()=>byChoice('M8.01')
const field=s=>s.tipo==='repetir'?(byChoice('M7.01')&&trial()):s.id==='M4b.05'?({'Primer futuro':'B2.futuro1','Segundo futuro':'B2.futuro2'})[book.elecciones[s.uid]]:s.id==='M8.10'&&s.tramo==='M8.10/1'?'B3.final':s.escribe
const fname={F1:'IA e investigación',F2:'Compras y evidencia',F3:'El comité de Vesta',F4:'Tu decisión',F5:'Sistemas y señales',F6:'Futuros y pruebas',F7:'Voces y registros',F8:'Asistente y defensa'}
const rootNav=()=>`<header class="top"><div class="frame head">${brand}<nav aria-label="Trabajo individual">${btn('actual','Sesión','Compass','nav current')}${btn('notebook','Bitácora','NotebookPen','nav')}${btn('resources','Recursos','BookOpen','nav')}</nav>${btn('copia','Mi copia','Archive','outline mycopy')}</div></header>`
function focusField(key){
 const inputs=[...app.querySelectorAll('textarea')]
 const target=inputs.find(el=>el.dataset.key===key||el.dataset.draft===key)||$('#resp')||$('#respnota')||$('#borrador')
 if(target?.closest('details.extra'))target.closest('details.extra').open=true
 target?.focus({preventScroll:true})
 // El desplazamiento de la copia puede provenir de otra pantalla.
 target?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function start(recuperada=false){
 const prev=book.ubicacion
 labels(rows())
 const p=rows().find(x=>x.uid===prev&&review(x))||rows().find(x=>x.sustituye?.includes(prev)&&review(x))
 step=p||live();follow=step===live()
 if(!p&&prev)toast('Este paso todavía no está disponible. Tu copia sigue en la bitácora.')
 const scroll=book.scroll,focus=book.foco
 paint()
 if(p){
  restoring=true
  requestAnimationFrame(()=>{
   window.scrollTo(0,scroll)
   if(focus)focusField(focus)
   if(recuperada&&!follow&&!app.querySelector(':focus'))window.scrollTo(0,0)
   restoring=false
  })
 }
}
// Enfocar al recuperar la bitácora, seleccionar para copiar o usar un modelo
// no equivale a estar redactando. Protege la escritura real hasta salir del campo.
const editable='textarea:not([readonly]),input[type="text"]'
let escribiendo=null,componiendo=null
app.addEventListener('input',e=>{
 if(e.isTrusted&&e.target.matches(editable))escribiendo=e.target
})
app.addEventListener('compositionstart',e=>{
 if(e.target.matches(editable))componiendo=e.target
})
app.addEventListener('compositionend',()=>{componiendo=null})
app.addEventListener('focusin',e=>{
 if(room&&step&&(off||!follow)&&e.target.matches(editable))banner()
})
app.addEventListener('focusout',e=>{
 if(document.activeElement===e.target)return
 if(componiendo===e.target)componiendo=null
 if(escribiendo===e.target&&saved!=='Sin guardar')escribiendo=null
})
function receive(next){
 if(next.bienvenida){
  clearTimeout(t);encuadrar(null);close();room=null;step=null;follow=true;off=false
  app.innerHTML=`<section class="standalone sala-espera">${brand}
    <div class="eyebrow">Escuela de Negocios · UDEM</div>
    <h1>Te damos la bienvenida</h1>
    <p><b>Lunes</b> · Toma una decisión y comprueba qué evidencia la sostiene.</p>
    <p><b>Martes</b> · Ponla a prueba en dos futuros, defiéndela y diseña una actividad para tu clase.</p>
    <details class="extra"><summary>¿Qué revisaremos en la defensa?</summary><p>Qué verificaste, cómo cambia tu decisión bajo otras condiciones, dónde le pusiste un límite a la IA y qué harías tú. Tu bitácora es privada.</p></details>
    <p>Sigue la bienvenida en Zoom. Las láminas aparecerán aquí. Jorge te avisará cuándo escribir y cuándo abrir Gemini Enterprise.</p>
    <span class="live" role="status"><i></i>En la sala</span></section>`
  return
 }
 const init=!room,old=step?.uid,paused=room?.pausa,wasOpen=room&&live().id==='L1.04'
 const recorte=!init&&next.estados.length<rows().length
 const chatAbierto=!init&&!closed()
 room=next;off=false
 if(init){start();return}
 const still=rows().find(x=>x.uid===old)||rows().find(x=>x.sustituye?.includes(old))
 labels(rows())
 const editando=(componiendo&&componiendo===document.activeElement)||
  (escribiendo&&app.contains(escribiendo)&&(escribiendo===document.activeElement||saved==='Sin guardar'))
 const auto=follow&&!panel.open&&!$('.trazo-panel:not([hidden])')&&!editando
 // Estos dos paneles son instantáneas de los pasos publicados. El cuaderno y el rescate son personales.
 if(panel.classList.contains('recorrido')&&(recorte||(chatAbierto&&closed())))close()
 if(!still||!available(still)){
  step=live();follow=true;paint();return
 }
 if(auto&&(live().uid!==old||still.presentacion!==step?.presentacion||still.lunesVivo!==step?.lunesVivo)){step=live();paint();window.scrollTo(0,0);return}
 follow=live().uid===old
 step=still
 if(step.id==='L1.04'&&(paused!==room.pausa||wasOpen!==follow)){paint();return}
 
 banner()
}
function banner(){
 actualizarLamina()
 const b=$('#live');if(!b)return
 // Mantén el foco donde la persona escribe. El encabezado puede estar fuera
 // de la pantalla, así que ofrece también el regreso al pie del recuadro.
 const activo=document.activeElement
 const area=app.contains(activo)&&activo.matches(editable)?activo:app.querySelector('.work :is('+editable+')')
 const editor=area?.closest('.trazo-paso,.matrix,.practica,.editor,.query')||area?.parentElement
 let aviso=app.querySelector('.pasoDisponible')
 if(!editor||follow&&!off)aviso?.remove()
 else{
  if(!aviso){
   aviso=document.createElement('div')
   aviso.className='pasoDisponible'
   aviso.setAttribute('role','status')
  }
  const junto=area.closest('.practica-par,.practica>.practica-campo')||(editor.matches('.query')?area:null)
  if(junto){if(junto.nextElementSibling!==aviso)junto.after(aviso)}
  else if(aviso.parentElement!==editor)editor.append(aviso)
  const id=off===401?'enlace':off?'offline':live().uid
  if(aviso.dataset.uid!==id){
   aviso.dataset.uid=id
   aviso.innerHTML=off===401?'<span><b>Revisa el enlace.</b> '+accesoPerdido+'</span>':off?'<span><b>Sin conexión.</b> Conserva esta página abierta. Puedes seguir escribiendo.</span>':
    '<span>El grupo avanzó a <b>'+esc(live().titulo)+'</b></span>'+btn('actual','Volver al grupo','ArrowRight','primary small')
   // Al abrirse el teclado queda menos espacio. Ajusta solo lo necesario
   // si caben el campo entero y su aviso, sin mover el foco ni la selección.
   if(activo===area&&!off)requestAnimationFrame(()=>{
    if(!aviso.isConnected||aviso.dataset.uid!==id||document.activeElement!==area)return
    const vista=window.visualViewport,arriba=vista?.offsetTop||0,abajo=arriba+(vista?.height||window.innerHeight)
    const campo=area.getBoundingClientRect()
    const ajuste=Math.ceil(aviso.getBoundingClientRect().bottom+8-abajo)
    if(ajuste>0&&campo.top<abajo&&campo.top-ajuste>=arriba+4)window.scrollBy(0,ajuste)
   })
  }
 }
 const estadoAcceso=off===401?'Revisa el enlace':'Sin conexión'
 b.innerHTML=(off?'<span class="live offline">'+estadoAcceso+'</span>':!follow?btn('actual','Volver al grupo','ArrowRight','primary small'):`<span class="live"><i></i>${room.pausa?'En pausa':'En sesión'}</span>`)
 const canal=$('.canal-aula')
 if(canal&&step.participacion){
  const anterior=!follow||room.pausa||off
  canal.querySelector('summary span').textContent=off?estadoAcceso:!follow?'Repaso individual':room.pausa?'En pausa':step.participacion.nombre
  canal.querySelector('p').textContent=anterior?'Puedes revisar este paso en privado. Espera la indicación de Jorge en Zoom para participar.':step.participacion.apoyo
  canal.classList.toggle('repaso',anterior)
 }
 const note=$('#interrupt');if(note)note.innerHTML=off===401?accesoPerdido:off?'Conserva esta página abierta. Puedes seguir escribiendo y exportar tu copia. Al volver la conexión recuperarás la sala.':!follow?'Estás en un paso anterior. Para seguir la sesión, pulsa «Volver al grupo».':''
}
function goto(s){
 if(!s)return
 close();step=s;follow=s.uid===live().uid;paint();window.scrollTo(0,0)
}
// Un mismo paso puede cambiar de escuchar a escribir. Elegir por estado,
// después de la liberación, manteniendo una sola fuente para la lámina.
const compartidas=new Set('L1.01/1.1 L1.05/1.1 L1.05/1.2 L2.02/1.3 L2.05/1.1 L2.08/1.1 L2.10/1.1 L2.10/1.2 L2.12/1.1 L3.01/1.1 L3.02/1.2 L3.03/1.1 L3.04/1.1 L3.05/1.1 L3.06/1.2 L3.09/1.1 L3.09/1.2 L4.02/1.1 L4.03/1.1 L4.04/1.1 L4.07/1.2 L5.02/2.2 L5.03/1.3 L5.04/1.2 L5.04/2.2 L6.06/1.1 L7.06/1.1 L9.02/1.1 L9.03/1.3 M1.02/1.2 M1.04/1.2 M1.05/1.1 M2.02/1.1 M2.02/1.2 M2.03/1.1 M4a.01/1.1 M4a.02/1.1 M4a.03/1.1 M4a.05/1.1 M4a.06/1.1 M5.02/1.1 M5.03/1.2 M5.04/1.2 M5.05/1.2 M5.06/1.2 M5.07/1.3 M6.04/1.1 M8.01/2.2 M8.01/4.1 M8.06/1.1 M8.07/1.1 M8.08/1.1 M8.09/1.1'.split(' '))
const conFuente=new Set(['L2.10/1.2','L4.03/1.1'])
const compartida=s=>s?.proyeccion&&(s.presentacion?s.presentacion!=='trabajar':compartidas.has(s.uid))
// La ficha solo se ofrece una vez liberado el cierre de esta revisión.
// Una copia recuperada del martes no debe adelantarla el lunes.
const fichaDisponible=()=>rows().some(s=>s.fichaDecision)
const botonFicha=()=>btn('miFicha','Ver mi ficha de decisión','NotepadText','dark')
function accesoFicha(){
 return `<section class="mi-ficha"><div><div class="eyebrow">Business Futures Brief</div>
 <h3>Mi decisión y cuándo la revisaría</h3>
 <p>Vista privada para leer o imprimir. La actividad de clase se queda en tu bitácora.</p></div>
 ${botonFicha()}</section>`
}
function cotejoFinal(){
 return '<div class="compare">'+['B1.primera','B3.final'].map((f,j)=>'<div><h3>'+(j?'Martes':'Lunes')+'</h3><p class="pre" data-ref="'+f+'">'+esc(book.campos[f]||'Sin dictamen')+'</p></div>').join('')+'</div>'
}
function complementos(s){
 const voz=['turno','defensa','chat'].includes(s.canal)?canalAula(s):''
 if(s.recordarFrase){
  const primera=book.campos['B1.intuicion']
  const apunte=primera.trim()?'<details class="extra"><summary>'+icon('LockKeyhole',16)+'Mi primera frase · privada'+icon('ChevronDown',16)+'</summary><p class="pre" data-ref="B1.intuicion">'+esc(primera)+'</p></details>':''
  return '<div class="al-pie">'+apunte+voz+'</div>'
 }
 if(s.presentacion){
  const ejercicio=s.presentacion==='practica'?practica(s):''
  const ayuda=s.id==='L2.05'?accesoIA():''
  const cierre=s.uid==='M8.10/3.1'?cotejoFinal()+(s.fichaDecision?accesoFicha():''):''
  const consulta=s.consulta?'<details class="extra opcional"><summary>'+icon('MessagesSquare',16)+esc(s.consulta)+' · Consulta opcional para después '+icon('ChevronDown',16)+'</summary>'+query(s)+'</details>':''
  const fuente=s.fuentes?.length||s.lunesVivo&&s.lectura?'<details class="extra"><summary>'+icon('BookOpen',16)+(s.fuentes?.length>1?'Fuentes y contexto ':s.fuentes?.length?'Fuente original ':'Lectura de apoyo ')+icon('ChevronDown',16)+'</summary>'+reading(s)+'</details>':''
  const archivo=s.uid==='L7.06/1.1'?btn('resources','Consultar F3','BookOpen','outline small'):''
  const previos=s.escribe||s.recupera?.length?'<details class="extra"><summary>'+icon('LockKeyhole',16)+'Mis apuntes '+icon('ChevronDown',16)+'</summary>'+refs(s)+(s.escribe?inputField(s.escribe):'')+'</details>':''
  const nota=(s.uid==='L3.10/1.1'||s.uid==='M3.01/1.1')&&book.notas.F1?.trim()?'<details class="extra nota-previa"><summary>'+icon('LockKeyhole',16)+'Mi apunte en F1 '+icon('ChevronDown',16)+'</summary><p class="pre" data-ref="F1">'+esc(book.notas.F1)+'</p></details>':''
  const pie=ejercicio+cierre+nota+voz+consulta+ayuda+fuente+archivo+(cierre?'':previos)
  return pie?'<div class="al-pie">'+pie+'</div>':''
 }
 const correo=s.tipo==='correo'
 const leido=book.elecciones[s.uid]==='leido'
 const botonLeido=correo?btn('read',leido?'Correo leído':'Marcar como leído',leido?'CircleCheck':'Check',leido?'outline':'primary','aria-pressed="'+leido+'"'):''
 const propia=s.uid==='L1.05/1.1'&&byChoice('L1.01')
 const pista=propia?'<p class="practica-anterior">'+icon('LockKeyhole',15)+'<span>Tu elección · '+esc(propia)+'</span></p>':practica(s)
 const extra=k=>'<details class="extra"><summary>'+icon('BookOpen',17)+esc(k)+icon('ChevronDown',17)+'</summary>'
 const fuentes=conFuente.has(s.uid)
 const respaldo=reading(s)
 const link=fuentes?s.fuentes.map(v=>'<a class="fuente-directa" href="'+esc(v.url)+'" target="_blank" rel="noreferrer">'+esc(v.titulo)+' '+icon('ArrowUpRight',16)+'</a>').join(''):''
 const lectura=respaldo?extra(fuentes?'Consultar el extracto':'Lectura de apoyo'+(s.ficha?' · '+s.ficha:''))+(fuentes?reading({...s,fuentes:[]}):respaldo)+'</details>':''
 const archivo=s.id==='L2.05'?accesoIA():s.uid==='L7.06/1.1'?btn('resources','Consultar F3','BookOpen','outline small'):''
 const editor=s.nota?extra('Mi apunte en '+s.nota)+inputField(s.nota,true,'nota')+'</details>':s.escribe?extra('Revisar mi prueba')+inputField(s.escribe)+'</details>':''
 const accesorios=botonLeido+archivo+voz
 const ayuda=appendix(s)
 return '<div class="al-pie">'+pista+link+(accesorios?'<div class="acciones-lamina">'+accesorios+'</div>':'')+refs(s)+editor+lectura+ayuda+controls(s)+'</div>'
}
function escucha(s){
 return '<article class="work escucha" data-step="'+esc(s.id)+'" data-uid="'+esc(s.uid)+'"><section id="laminaGrupo" aria-label="Presentación" aria-live="polite"></section>'+complementos(s)+'</article>'
}
// Los totales aparecen solo por indicación de Jorge. Actualizar únicamente la
// lámina, sin rehacer el campo que el participante pueda estar utilizando.
function actualizarLamina(){
 const zona=$('#laminaGrupo')
 if(!zona){encuadrar(null);return}
 const actual=step.uid===live().uid
 const recuentos=actual&&room.recuentos
 const oculta=actual&&room.negro
 const huella=JSON.stringify([step.uid,oculta,recuentos])
 if(zona.dataset.estado===huella)return
 zona.dataset.estado=huella
 if(oculta){
  encuadrar(null)
  zona.innerHTML=compartida(step)?'<div class="sin-lamina">'+icon('Monitor',26)+'<span>Presentación en pausa</span></div>':''
  return
 }
 if(!compartida(step)&&!recuentos){encuadrar(null);zona.replaceChildren();return}
 zona.innerHTML='<div class="pantalla" data-uid="'+esc(step.uid)+'">'+componer(step,recuentos)+'</div>'
 encuadrar(zona.firstElementChild)
}
function answers(k){
 const t=book.campos[k]
 const repeated=book.elecciones['repetido-'+k]==='si'
 return `<details class="answer"><summary>${icon('NotebookPen',17)}<span>${esc(book.titulos[k]||'Mi registro')}${repeated?' · Repetición confirmada':trial()===k?' · Para repetir':''}</span>${icon('ChevronDown',16)}</summary><p class="pre" data-ref="${k}">${esc(t||'Aún no tienes una respuesta guardada.')}</p>${btn('editRef','Editar en Bitácora','PencilLine','outline small','data-refkey="'+k+'"')}</details>`
}
function refs(s){
 const ks=s.recupera?.filter(k=>book.titulos[k]&&k!==field(s)&&!s.camposJuntos?.includes(k))||[]
 if(!ks.length)return ''
 if(s.id==='M8.05'&&ks.includes('B2.ambos')){
  const grupos=[
   ['Decisión y evidencia del lunes',k=>k.startsWith('B1.')],
   ['Sistema, señal y otra explicación',k=>['B2.bucle','B2.senal','B2.rival'].includes(k)],
   ['Dos futuros y acción común',k=>k.startsWith('B2.futuro')||k==='B2.ambos'],
   ['Prueba y seguimiento',k=>k==='B2.retroceso'||k==='B2.ensayo'],
   ['Ensayos del asistente',k=>k.startsWith('B3.')]
  ]
  return '<div class="refs apoyo-defensa"><div class="eyebrow">Volver a lo escrito</div>'+grupos.map(([titulo,pertenece])=>{
   const campos=ks.filter(pertenece)
   if(!campos.length)return ''
   return '<details><summary>'+esc(titulo)+icon('ChevronDown',16)+'</summary>'+campos.map(answers).join('')+'</details>'
  }).join('')+'</div>'
 }
 return `<div class="refs"><div class="eyebrow">Volver a lo escrito</div>${ks.map(answers).join('')}</div>`
}
function choices(s,picked=book.elecciones[s.uid]){
 return s.opciones?`<div class="choices">${s.opciones.map((op,n)=>`<button data-act="option" data-op="${n}" aria-pressed="${op===picked}"><span>${String.fromCharCode(65+n)}</span><b>${esc(s.id==='L5.01'&&op.length===1?'Comprar al proveedor '+op:op.replace(/^[ABC] · /,''))}</b>${icon(op===picked?'CircleCheck':'Circle',22)}</button>`).join('')}</div>`:''
}
function reading(s,resource=false){
 const cr=s.tipo==='cambio'
 let text=cr?(route()==='Caso propio'?s.casoPropio:route()?s.lectura:''):s.lectura
 // Las versiones anteriores incluían en la misma ficha las dos rutas.
 if(!resource&&text?.includes('\n\n')&&byChoice('M7.01')==='Demostración completa'){
  if(s.uid==='M7.01/1.4')text='Los tres reportes de Hotel Norte están preparados. Verás uno por vez.'
  if(s.consulta==='C12')text='Si sigues la simulación de Jorge, quédate aquí. Solo copia el bloque completo si vas a probarlo en una conversación nueva de Gemini Enterprise.'
 }
 if(!text&&!s.fuentes)return ''
 const criteria=s.id==='M8.05'
 let body=paragraphs(text)
 if(!resource&&(s.uid==='L6.01/1.3'||s.id==='L7.02'||criteria)){
  const [headline,...items]=(text||'').split('\n\n')
  body=paragraphs(headline)+'<div class="evidence">'+items.map((t,n)=>{
   const [h,...part]=t.split(criteria?' · ':'\n')
   return '<article><h4>'+esc(h)+'</h4>'+paragraphs(part.join('\n'))+'</article>'
  }).join('')+'</div>'
 }
 return `<section class="passage ${criteria?'criteria':''}">${s.ficha?`<div class="eyebrow">${icon('BookOpen',16)} ${esc(s.ficha)} · ${esc(fname[s.ficha])}</div>`:''}${body}${(s.fuentes||[]).map(link=>`<a target="_blank" rel="noreferrer" href="${esc(link.url)}">${esc(link.titulo)} ${icon('ArrowUpRight',15)}</a>`).join('')}</section>`
}
// Cada ruta recupera su encargo, sus tres apuntes y su elección de repetición.
// Los cuatro campos canónicos siguen conteniendo solo la ruta activa.
function cambiarEnsayo(s,origen,destino){
 const desde=s.opciones.indexOf(origen),hasta=s.opciones.indexOf(destino)
 const seleccion=rows().find(x=>x.id==='M7.05'&&x.opciones)?.uid
 function cambiar(obj,k){
  const saliente='ruta-'+desde+'-'+k,entrante='ruta-'+hasta+'-'+k
  if(obj[k])book.borradores[saliente]=obj[k]
  if(book.borradores[entrante])obj[k]=book.borradores[entrante]
  else if(obj===book.campos)obj[k]=''
  else delete obj[k]
  delete book.borradores[entrante]
 }
 cambiar(book.campos,'B3.encargo')
 for(const k of trials){
  cambiar(book.campos,k)
  cambiar(book.elecciones,'repetido-'+k)
 }
 if(seleccion)cambiar(book.elecciones,seleccion)
}
// Volver a guardar C11 redefine la base. La corrección de M7.06, en cambio,
// solo modifica el encargo de la cuarta conversación.
function guardarEncargo(texto){
 const {index}=queryInfo(step),b=book.borradores,base='baseC12-'+index
 if(b[base]&&(b[base]!==texto.trim()||book.campos['B3.encargo'].trim()!==texto.trim())){
  for(const s of rows().filter(x=>x.consulta==='C12')){
   const key=s.id+'-'+index,prefijo='inicial-'+key,anterior=b[prefijo]||b[base]
   if(b[key]?.startsWith(anterior))b[key]=texto.trim()+b[key].slice(anterior.length)
   else if(b[key]){b['anterior-'+key]=b[key];delete b[key]}
   delete b[prefijo]
   delete b['antes-'+index+'-'+s.escribe]
   delete book.elecciones['repetido-'+s.escribe]
  }
  delete b[base]
 }
 book.campos['B3.encargo']=texto
}
function trialQuery(){
 const k=trial();if(!k)return null
 const s=rows().find(x=>x.escribe===k&&x.consulta==='C12')
 if(!s)return null
 const q=queryInfo(s),original=q.text,base=book.borradores['inicial-'+q.key]||''
 const cut=base&&original.startsWith(base)?base.length:original.indexOf('\n\n')
 const antes='antes-'+q.index+'-'+k
 if(book.borradores[antes]===undefined){
  book.borradores[antes]=book.campos[k]
  save(false)
 }
 return {key:'Repetir'+k,text:book.campos['B3.encargo']+(cut>=0?original.slice(cut):'\n\n'+original),base,antes}
}
// Las tres entradas de C12 comparten una versión de la instrucción.
// El borrador de cada prueba y su versión original se recuperan por separado.
function queryInfo(s){
 const c=s.consulta
 const chosen=c==='C11'||c==='C12'?byChoice('M7.01'):book.variantes[c]||
  (s.lunesVivo&&c==='C06'?casoInicial(rows().find(x=>x.preguntaHotel)):'')
 const index=Math.max(0,s.variantes.findIndex(x=>x.nombre===chosen))
 const key=(c==='C12'?s.id:c)+'-'+index
 let text=s.variantes[index].texto
 if(c==='C12'){
  const split=text.indexOf('\n\n')
  const saved=book.campos['B3.encargo']?.trim()
  const prefix='inicial-'+key, common='baseC12-'+index
  const original=book.borradores[common]||book.borradores['inicial-M7.02-'+index]||saved||text.slice(0,split)
  const n=trials.indexOf(s.escribe)+1
  const input=index===0&&book.borradores['entrada-'+n]?.trim()
  if(!book.borradores[prefix]&&(saved||index===1)){
   book.borradores[common]=original
   book.borradores[prefix]=original
   save(false)
  }
  text=(book.borradores[prefix]||original)+'\n\n'+(input||text.slice(split+2))
 }
 return {key,text:book.borradores[key]??text,index}
}
function query(s){
 const repeat=s.tipo==='repetir'
 if(!repeat&&!s.consulta)return ''
 if(closed())return '<div class="passage">La defensa se hace sin el asistente de IA. Revisa tus comprobaciones en la bitácora.</div>'
 if((repeat||['C11','C12'].includes(s.consulta))&&!byChoice('M7.01'))return ''
 if(s.consulta==='C12'&&!book.campos['B3.encargo'].trim())return '<section class="passage"><p>En C11, revisa esta ruta y pulsa «Usar en mi encargo». Luego vuelve al grupo.</p>'+btn('go','Volver a C11','PencilLine','outline small','data-uid="M7.01/1.3"')+'</section>'
 if(repeat&&trial()&&!book.campos['B3.encargo'].trim())return '<section class="passage"><p>Antes de repetir, revisa la instrucción que quieres probar.</p>'+btn('go','Revisar mi instrucción','PencilLine','outline small','data-uid="M7.06/1.1"')+'</section>'
 const q=repeat?trialQuery():queryInfo(s)
 if(!q)return ''
 const variants=!repeat&&!['C11','C12'].includes(s.consulta)&&s.variantes.length>1
 return `<section class="query"><div class="eyebrow">${icon('MessagesSquare',18)} ${repeat?'Repetición controlada':esc(s.consulta)+' · Consulta'}</div>
 ${s.sinCuenta?`<details class="guia-consulta"><summary>${icon('Lightbulb',17)} Seguir la demostración de Jorge ${icon('ChevronDown',16)}</summary><p>${esc(s.sinCuenta)}</p></details>`:''}
 ${variants?`<div class="tabs">${s.variantes.map((v,i)=>btn('variant',v.nombre,'',i===q.index?'dark small':'outline small','data-index="'+i+'" aria-pressed="'+(i===q.index)+'"')).join('')}</div>`:''}
 ${['C01','C03'].includes(s.consulta)?`<div class="acceso-ia">${accesoIA(true)}</div>`:''}
 <p>${repeat?'Conserva la entrada que probaste y revisa la única regla que cambió.':s.consulta==='C01'?'Si más adelante quieres contrastar el resumen, selecciona solo el ejemplo ficticio o público.':s.consulta==='C11'||s.uid==='M4b.01/1.1'?'Prepara el texto aquí. Espera la indicación de Jorge antes de hacer una consulta.':s.lunesVivo&&s.consulta==='C06'?'Edita los corchetes aquí. Copia a Gemini Enterprise solo información pública o ficticia, sin datos personales.':'Para usar Gemini Enterprise, selecciona solo texto público sin datos personales o un ejemplo ficticio.'}</p>
 ${s.consulta==='C11'?'<p>El borrador se guarda aparte. Usa «Usar en mi encargo» para llevar la instrucción a la bitácora.</p>':''}
 ${s.consulta==='C06'&&!s.lunesVivo&&q.index===1?'<p>Ejemplo completo. Si cambias la ruta o la postura del hotel, ajusta también la pregunta y la objeción.</p>':''}
 ${s.consulta==='C12'?'<p>Se conserva la instrucción inicial para las tres pruebas. Comprueba la entrada de este ensayo antes de copiar.</p>':''}
 ${s.consulta==='C09'&&q.index===1?btn('insert','Usar mis apuntes aquí','NotebookPen','outline small'):''}
 <textarea data-draft="${q.key}" aria-label="Texto de la consulta" rows="9" id="borrador" ${repeat?'readonly':''}>${esc(q.text)}</textarea>
 <div class="actions">${btn('copy','Copiar selección','Copy','primary small')}${btn('all','Seleccionar todo','','soft small')}${s.consulta==='C11'?btn('instruction','Usar en mi encargo','Check','outline small'):''}</div>
 <small>Copiar guarda el texto en el portapapeles. La página no envía nada a la IA ni a Zoom.</small></section>`
}
function appendix(s){
 if(!s.apoyo?.length)return ''
 if(s.seccion)return '<details class="support"><summary>'+icon('Lightbulb',19)+'Una pista opcional <span>'+icon('ChevronDown')+'</span></summary><p>'+esc(s.apoyo[0])+'</p></details>'
 if(s.uid==='L2.02/1.1')s={...s,apoyo:['¿Qué semana quedó fuera del ajuste del pronóstico?',s.apoyo[1]]}
 return `<details class="support"><summary>${icon('Lightbulb',19)} Apoyo y reto <span>${icon('ChevronDown')}</span></summary><p>${esc(s.apoyo[0])}</p><h4>Si terminaste antes</h4><p>${esc(s.apoyo[1])}</p></details>`
}
// Una consigna de trabajo. Los detalles que solo repiten el enunciado
// siguen disponibles en la ficha. Conservar los originales y los estímulos.
const consignas={
 'L1.04/1.1':'',
 'L2.02/1.1':'Elige una semana en privado. Si quieres explicar tu elección, pide la palabra en Zoom.',
 'L8.04/1.1':'Indica título, fecha y sección. Cita el dato o el pasaje y aclara si usaste una simulación o queda una fuente pendiente.',
 'L8.04/1.2':'Incluye lo que pediste y la operación con unidades o el pasaje que cotejaste. Si trabajaste sin IA, explica cómo lo verificaste.',
 'M3.02/1.1':'Relee la relación que te dejó dudas. Registra un hecho que pueda afectarla, quién lo documentó, dónde y cuándo.',
 'M5.08/1.1':'Al final de tu prueba, anota el puesto de la persona que podría aclarar lo que tus registros dejan abierto.'
}
const sinCartela=new Set(['L1.03/1.1','L8.04/1.1','L8.04/1.2','L8.04/1.3','M3.02/1.1','M3.02/1.2','M3.04/1.1'])
const ampliar=new Set(['L2.01/1.1','L2.02/1.1','L2.02/1.2','L2.03/1.1','M3.02/1.1','M4b.06/1.1','M5.01/1.1'])
function consigna(s){
 const texto=s.seccion?s.individual:(consignas[s.uid]??s.individual)
 return texto?paragraphs(texto):''
}

function detail(s){
 if(sinCartela.has(s.uid)||s.consulta==='C01')return ''
 if(s.fichaDecision||s.id==='M8.05'&&s.recupera?.includes('B2.ambos'))return ''
 if(s.tipo==='cambio')return ''
 if(s.id==='M8.03')return '<h3>Actividad de 20 minutos para tus estudiantes</h3><div class="timebar">'+s.detalle.split(' / ').map(t=>'<div><b>'+esc(t.split(' ')[0])+' min</b> '+esc(t.split(' ').slice(1).join(' '))+'</div>').join('')+'</div>'
 if(s.uid==='M2.02/1.2')return flow(s.detalle)+'<p>'+esc(s.proyeccion)+'</p>'
 const t=[s.proyeccion,['L2.10','L7.02'].includes(s.id)&&s.lectura?'':s.detalle].filter((v,i)=>v&&v!==s.titulo&&!s.lectura?.includes(v)&&!s.individual.includes(v)&&!(i===1&&s.opciones?.length&&s.opciones.every(k=>v.includes(k))))
 return t.length?`<div class="exhibit">${t.map(v=>paragraphs(v)).join('')}</div>`:''
}
function controls(s){
 if(s.fichaDecision)return '<div class="actions">'+btn('export','Exportar copia editable','Download','primary')+'</div>'+accesoFicha()
 if(s.uid==='M8.10/1.1'&&s.recupera?.includes('B2.ambos'))return ''
 if(s.id==='M1.01'&&s.accesoCopia){
  if(s.accesoCopia==='leido')return ''
  return '<div class="actions">'+btn('verificar','Comprobar mi copia','CheckCheck','primary')+btn('export','Exportar copia editable','Download','outline')+btn('import','Recuperar copia','Upload','outline')+'</div>'
 }
 if(s.id==='M7.07'||s.id==='L9.03'||s.id==='M8.10'||s.id==='M1.01'||s.tipo==='intervalo')return `<div class="actions">${btn('export','Exportar copia editable','Download','outline')}${btn('import','Recuperar copia','Upload','outline')}${s.id==='M8.10'?btn('print','Leer o imprimir','Printer','outline'):''}</div>`
 return ''
}
function routes(s){
 const id=s.tipo==='cambio'?'M8.01':s.tipo==='repetir'?(byChoice('M7.01')?'M7.05':'M7.01'):['C11','C12'].includes(s.consulta)||s.uid==='M7.01/1.4'?'M7.01':null
 if(!id)return ''
 const choice=rows().find(x=>x.id===id&&x.opciones)
 if(!choice)return ''
 const picked=byChoice(id),label=id==='M8.01'?'Elige tu caso para ver qué cambió':id==='M7.05'?'Elige el ensayo que vas a repetir':'Selecciona la instrucción que vas a probar'
 return (!picked?'<p>'+label+'.</p>':'')+`<div class="tabs" role="group" aria-label="${label}">${choice.opciones.map((op,i)=>btn('chooseRoute',op,'',op===picked?'dark small':'outline small','aria-pressed="'+(op===picked)+'" data-id="'+id+'" data-index="'+i+'"')).join('')}</div>`
}
function inputsForTrial(){
 if(byChoice('M7.01')!=='Mi instrucción')return ''
 return ['Comprobable','Con información incompleta','Con dos conceptos distintos'].map((label,i)=>
  `<div class="editor"><label for="entrada-${i+1}">Entrada ${i+1} · ${label}</label><textarea id="entrada-${i+1}" rows="3" data-draft="entrada-${i+1}">${esc(book.borradores['entrada-'+(i+1)]||'')}</textarea><div data-save>${status()}</div></div>`).join('')
}
function canalAula(s){
 if(!s.participacion)return ''
 const ic={turno:'Users',defensa:'Users',manos:'Users',chat:'MessagesSquare',copia:'Archive',privado:'LockKeyhole',sondeo:'ListChecks',ia:'MousePointer2',escucha:'Monitor',pausa:'Pause'}
 return `<details class="canal-aula" data-canal="${esc(s.canal)}"><summary>${icon(ic[s.canal],16)}<span>${esc(s.participacion.nombre)}</span>${icon('ChevronDown',15)}</summary><p>${esc(s.participacion.apoyo)}</p></details>`
}
function activity(s){
 if(s.lunesVivo)return tareaLunes(s,{rows:rows(),choices,reading,query,refs,appendix})
 if(s.mostrarApuntes){
  const notas=s.recupera.map((k,i)=>{
   const previo=rows().find(x=>x.escribe===k),respuesta=book.campos[k]||''
   const cuerpo=respuesta.trim()?'<p class="pre" data-ref="'+esc(k)+'">'+esc(respuesta)+'</p>':
    '<p>Sin respuesta</p>'+(previo?btn('go','Completar','PencilLine','outline small','data-uid="'+esc(previo.uid)+'"'):'')
   return '<section class="inicioDecision"><h2>'+(i?'La pregunta que investigas':'Tu primera respuesta y su motivo')+'</h2>'+cuerpo+'</section>'
  })
  return '<article class="work" data-step="'+esc(s.id)+'"><div class="intro"><h1>'+esc(s.titulo)+'</h1>'+paragraphs(s.individual)+'</div><div class="releerApuntes">'+notas.join('')+'</div></article>'
 }
 let editor='',routeUI=''
 const k=field(s)
 if(k)editor=inputField(k,false,'',s.inicioFrase)
 if(k&&book.titulos[k]===s.titulo)editor=editor.replace('<label for="resp"','<label class="solo-lector" for="resp"')
 if(s.nota&&!(s.seccion&&s.uid==='L6.01/1.2'))editor+=inputField(s.nota,true,'nota')
 routeUI=routes(s)
 if(s.uid==='M7.01/1.4')editor+=inputsForTrial()
 if(s.tipo==='repetir'&&k&&book.campos['B3.encargo'].trim()){
  const done=book.elecciones['repetido-'+k]==='si'
  editor+=btn('confirmTrial',done?'Repetición confirmada':'Ya repetí la prueba y anoté el resultado',done?'CircleCheck':'Check','outline small','aria-pressed="'+done+'"')
 }
 if((s.id==='L1.02'||s.uid==='L1.05/1.1')&&byChoice('L1.01'))routeUI+='<p class="notice">Tu elección para Hotel Norte · '+esc(byChoice('L1.01'))+'</p>'
 if(s.usarModelo&&k==='B1.decision'){
  const primera=book.campos['B1.intuicion']
  routeUI='<section class="inicioDecision"><div class="eyebrow">Tu primera respuesta</div>'+
   (primera.trim()?'<p class="pre" data-ref="B1.intuicion">'+esc(primera)+'</p>':'<p>Vuelve a «Anterior» para anotar qué harías y por qué.</p>')+'</section>'+
   '<section class="modeloDecision"'+(book.campos[k]===s.detalle?' hidden':'')+'><div class="eyebrow">Hotel Norte</div>'+
   paragraphs(s.detalle)+btn('usarModelo',s.usarModelo,'NotebookPen','outline small',book.campos[k].trim()?'hidden':'')+'</section>'
 }
 if(s.id==='M8.10'&&s.tramo==='M8.10/3')editor+=cotejoFinal()
 const pasaje=s.consulta==='C01'?'':reading(s)
 const see=ampliar.has(s.uid)&&pasaje?'<details class="extra"><summary>Leer la ficha '+esc(s.ficha)+' '+icon('ChevronDown',16)+'</summary>'+pasaje+'</details>':pasaje
 const wide=s.id==='M8.05'||(editor&&see&&s.id.startsWith('M4b'))
 return `<article data-step="${s.id}" class="work ${wide?'double':''}">${s.id==='L7.07'||s.id==='M1.01'?'<section id="laminaGrupo" aria-live="polite" aria-label="Recuentos del comité"></section>':''}<div class="intro">
 <div class="eyebrow">${s.id==='L1.04'?'Punto de partida':esc(s.actividad)} ${s.ficha?'· '+esc(s.ficha):''}</div>
 <h1>${esc(s.titulo)}</h1>${s.id==='L1.04'?'':canalAula(s)}${consigna(s)}
 ${s.id==='L2.05'?`<div class="acceso-ia">${accesoIA()}<small>Lectura opcional · F1</small></div>`:''}</div>
 ${s.id==='L1.04'?sondeo(s,room):`<div class="columns"><section>${routeUI}${s.uid==='L2.02/1.1'?`<p class="pregunta-semana">${esc(s.proyeccion)}</p>${practica(s)}${see}`:` ${detail(s)}${choices(s)}${see}${practica(s)}`}${query(s)}${wide?'':editor}${controls(s)}</section>
 <aside>${wide?editor:''}${s.usarModelo?'':refs(s)}${appendix(s)}${s.ficha||s.consulta?btn('resources','Lecturas y consultas','BookOpen','outline'):''}</aside></div>`}
 </article>`
}
function paint(){
 remember(step)
 const s=step
 app.innerHTML=rootNav()+`<div class="frame content"><section class="meta"><div class="date"><b>Jornada 0${s.jornada==='Lunes'?1:2}</b><span></span>${day(s)}</div>
 <div class="room"><span id="live"></span></div></section>
 ${s.seccion&&!(s.lunesVivo&&s.seccion===s.titulo&&!compartida(s))?'<div class="seccion-actual">'+esc(s.seccion)+'</div>':''}
 <div id="warn" hidden></div><div id="interrupt" role="status"></div>
 ${compartida(s)?escucha(s):activity(s)}
 <div class="under">${s.tipo==='correo'?`<div class="lockline">${icon('LockKeyhole',17)} Tu trabajo se guarda en este navegador.</div><div class="actions">${btn('import','Recuperar copia','Upload','textbtn')}</div>`:`<div class="actions">${here()>0?btn('previous','Anterior','ChevronLeft','soft small'):''}${btn('timeline','Pasos de la sesión','ListChecks','soft small')}</div>${s.inicioFrase||s.usarModelo||s.presentacion||s.recordarFrase||s.mostrarApuntes||s.uid==='L1.05/1.2'?'':'<div data-save>'+status()+'</div>'}`}</div>
 <footer><span>Escuela de Negocios · UDEM</span>${btn('about','Acerca del taller','CircleHelp','textbtn small')}<span>Jorge De la Mora</span></footer></div>`
 banner()
 iniciarBucle()
 if(!s.lunesVivo&&s.id==='L6.02')matriz()
 if(saved==='Sin guardar')save(false)
}
function iconoCampo(k){
 const completo=book.campos[k].trim()&&!(rows()[0].lunesVivo&&k==='B1.vesta'&&pendienteVesta(book.campos[k]))
 return icon(completo?'CheckCheck':'PencilLine',18)
}
function notebook(target){
 const groups=['Mi decisión','Ponerla a prueba','Defender y enseñar']
 modal('Mi bitácora',`<p>Tu trabajo es privado. Los campos se abren conforme avanza la sesión.</p><div class="actions">${btn('export','Exportar copia editable','Download','outline small')}${btn('import','Recuperar copia','Upload','outline small')}${btn('print','Leer o imprimir','Printer','outline small')}</div>
 ${fichaDisponible()?accesoFicha():''}
 ${groups.map((g,i)=>{const ks=keys.filter(k=>k.startsWith('B'+(i+1))&&book.titulos[k]);return ks.length?`<h3 class="groupTitle">${g}</h3>${ks.map(k=>`<details class="notebook-item" ${target===k?'open':''}><summary>${iconoCampo(k)}${esc(book.titulos[k])}${icon('ChevronDown',17)}</summary>${inputField(k,false,k.replace('.',''))}</details>`).join('')}`:''}).join('')}
 ${!Object.keys(book.titulos).length?'<p>Tu primera anotación llegará después de elegir una postura sobre el correo.</p>':''}
 <div class="actions sticky">${btn('backfield','Volver a mi campo','CornerUpLeft','dark')}</div>`,'wide')
 if(target){
  const area=panel.querySelector('textarea[data-key="'+target+'"]')
  area?.focus();area?.scrollIntoView({block:'center'})
 }
}
function matrizOpcional(){
 const ficha=panel.querySelector('.notas-ficha')
 if(!ficha)return
 ficha.insertAdjacentHTML('beforeend','<details class="extra"><summary>Ver mi apunte de contraste '+icon('ChevronDown',16)+'</summary>'+inputField('F2.matriz',true,'Contraste')+'</details>')
 const apunte=ficha.querySelector('#respContraste')
 matriz(apunte,apunte.closest('details'))
}
function notasFicha(k){
 if(rows()[0].lunesVivo){
  if(k==='F2')return notasF2(rows())
  if(k==='F1')return '<details class="extra"><summary>Mi apunte opcional '+icon('ChevronDown',16)+'</summary>'+inputField(k,true,k)+'</details>'
 }
 return book.notas[k]?inputField(k,true,k):''
}
function resources(){
 const relevant=rows().filter(e=>e.ficha&&(e.lectura||e.fuentes||e.detalle&&e.ficha==='F2'))
 const fichas=Object.keys(fname).filter(k=>relevant.some(s=>s.ficha===k))
 const queries=closed()?[]:rows().filter((s,i)=>s.consulta&&!(s.consulta==='C09'&&s.id==='M4b.01'&&rows().some(r=>r.id==='M4b.02')))
 modal('Recursos',`<div class="acceso-ia">${accesoIA()}<small>F1 · Ejemplo opcional de Gemini Enterprise</small></div>
 <p>Las actividades se habilitan conforme avanza la sesión.</p>
 ${fichas.length?'<h3>Fichas</h3>':step.tipo==='correo'?'<p>Por ahora, vuelve al correo del hotel.</p>':'<p>Todavía no se ha abierto una lectura.</p>'}
 ${fichas.map(k=>`<details class="notebook-item"><summary>${icon('BookOpen')} ${k} · ${fname[k]}${icon('ChevronDown')}</summary>${notasFicha(k)}${relevant.filter(x=>x.ficha===k).map(x=>reading(x,true)||'<section class="passage">'+paragraphs(x.detalle)+'</section>').join('')}</details>`).join('')}
 ${queries.length?'<h3>Consultas</h3>':''}${queries.map(s=>btn('go',s.consulta+' · '+s.titulo,'MessagesSquare','rowbtn','data-go-query data-uid="'+s.uid+'"')).join('')}
 <div class="sticky">${btn('backfield','Volver a mi campo','CornerUpLeft','dark')}</div>`,'wide recorrido')
 if(rows()[0].lunesVivo&&rows().some(x=>x.id==='L6.02'))matrizOpcional()
}
function timeline(){
 const list=rows().filter(review).reverse()
 const items=list.map((s,i)=>{
  const heading=s.jornada!==list[i-1]?.jornada?'<h3>'+esc(day(s))+'</h3>':''
  const active=s.uid===step.uid
  return heading+btn('go',s.titulo,active?'CircleCheck':'ChevronRight','rowbtn','data-uid="'+s.uid+'"'+(active?' aria-current="step"':''))
 }).join('')
 modal('Pasos de la sesión',`<p>Vuelve a cualquier paso disponible o retoma el actual.</p>${btn('actual','Continuar con el grupo','ArrowRight','primary')}${items}`,'recorrido')
}
async function copy(){
 const el=$('#borrador')
 if(el.selectionStart===el.selectionEnd){el.focus();toast('Marca un fragmento o pulsa «Seleccionar todo» antes de copiar.');return}
 const text=el.value.substring(el.selectionStart,el.selectionEnd)
 try{await navigator.clipboard.writeText(text);toast('Selección copiada. Pégala tú en el asistente de IA autorizado.')}
 catch{el.focus();if(document.execCommand('copy'))toast('Selección copiada.');else toast('Usa Copiar en la selección marcada.')}
}
// El texto del encargo se guarda al empezar la respuesta, sin afectar un
// caso propio ni pedir que el docente transcriba una pregunta del taller.
document.addEventListener('input',e=>{
 if(room&&e.target.dataset.key==='B1.intuicion'&&e.target.value.trim())iniciarPregunta(rows().find(s=>s.preguntaHotel))
},true)
setupBook(recovered=>{
 if(!room)return
 if(recovered==='sincronizar'){if(step){labels(rows());paint()}return}
 if(!recovered)step=live()
 start(recovered)
 return !follow
})
document.addEventListener('input',e=>{
 const key=e.target.dataset.draft,ref=e.target.dataset.key
 if(room&&ref&&keys.includes(ref)&&panel.contains(e.target)){
  const marca=e.target.closest('.notebook-item')?.querySelector('summary svg')
  if(marca)marca.outerHTML=iconoCampo(ref)
 }
 if(ref==='B1.decision'&&step?.usarModelo){
  const modelo=app.querySelector('.modeloDecision')
  if(modelo){
   const valor=e.target.value
   modelo.hidden=valor===step.detalle
   modelo.querySelector('button').hidden=!!valor.trim()
  }
 }
 if(key){book.borradores[key]=e.target.value;book.foco=key;save()}
 if(ref)for(const node of app.querySelectorAll('[data-ref]'))if(node.dataset.ref===ref)node.textContent=(e.target.dataset.note==='1'?book.notas:book.campos)[ref]||'Aún no tienes una respuesta guardada.'
})
// Una edición en Bitácora puede cambiar a la vez el motivo, la letra elegida
// y la referencia al voto anterior. Refresca el paso al terminar la edición.
panel.addEventListener('change',e=>{
 const k=e.target.dataset.key
 if(step?.lunesVivo&&step.escribe===k&&(k==='B1.vesta'||k==='B1.camino'))paint()
})
let returnTo
document.addEventListener('focusin',e=>{
 if(app.contains(e.target)&&e.target.matches('textarea'))returnTo=e.target.dataset.key||e.target.dataset.draft
})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el||!room)return
 const a=el.dataset.act
 if(a==='miFicha'&&fichaDisponible()){
  if(!abrirFicha(book,rows().find(s=>s.preguntaHotel)?.preguntaHotel))
   toast('Permite abrir una ventana para ver la ficha. Tus apuntes siguen en la bitácora.')
  return
 }
 if(a==='caso'&&step?.preguntaHotel){
  cambiarCaso(step)
  paint()
  focusField(book.foco)
  return
 }
 if(a==='usarModelo'&&step.usarModelo&&step.escribe==='B1.decision'){
  const campo=app.querySelector('textarea[data-key="B1.decision"]')
  if(!campo||campo.value.trim()||book.campos['B1.decision'].trim())return
  campo.value=step.detalle
  campo.dispatchEvent(new Event('input',{bubbles:true}))
  campo.focus({preventScroll:true})
  campo.scrollIntoView({block:'nearest'})
  return
 }
 if(a==='actual')goto(live())
 if(a==='go'){
  goto(rows().find(x=>x.uid===el.dataset.uid))
  if(el.hasAttribute('data-go-query')){
   const extra=app.querySelector('.opcional')
   if(extra)extra.open=true
   app.querySelector('.query')?.scrollIntoView({block:'start'})
  }
 }
 if(a==='timeline')timeline()
 if(a==='notebook')notebook()
 if(a==='editRef')notebook(el.dataset.refkey)
 if(a==='confirmTrial'&&byChoice('M7.01')&&trial()){
  const k='repetido-'+trial()
  if(book.elecciones[k])delete book.elecciones[k]
  else{
   const q=trialQuery(),limpio=t=>(t||'').trim().replace(/\s+/g,' ')
   if(!q?.base||limpio(q.base)===limpio(book.campos['B3.encargo'])){
    toast('Vuelve al paso anterior y cambia una regla del encargo antes de repetir.');return
   }
   const resultado=limpio(book.campos[trial()])
   if(!resultado||resultado===limpio(book.borradores[q.antes])){
    toast('Añade el resultado de la repetición al apunte de este ensayo.');return
   }
   book.elecciones[k]='si'
  }
  save();paint()
 }
 if(a==='desdeCero')abrirGuia(rows()[0].guiaIA,el.hasAttribute('data-primera'))
 if(a==='resources')resources()
 if(a==='previous'){const prev=rows().slice(0,here()).reverse().find(review);goto(prev)}
 if(a==='backfield'){close();focusField(returnTo)}
 if(a==='read'){if(book.elecciones[step.uid]==='leido')delete book.elecciones[step.uid];else book.elecciones[step.uid]='leido';save();paint()}
 if(a==='option'||a==='chooseRoute'){
  const s=a==='option'?step:rows().find(x=>x.id===el.dataset.id&&x.opciones)
  const op=s.opciones[Number(el.dataset.op??el.dataset.index)]
  const prior=book.elecciones[s.uid]
  const cambiaRuta=s.id==='M7.01'&&prior&&prior!==op
  if(cambiaRuta&&closed()){toast('Durante la defensa se conserva la ruta que probaste.');return}
  if(cambiaRuta)cambiarEnsayo(s,prior,op)
  if(prior===op&&s.escribe==='B1.camino')return
  if(s.escribe==='B1.camino'&&book.campos[s.escribe]&&book.campos[s.escribe]!==prior&&!confirm('¿Reemplazar lo que escribiste en tu ruta por la nueva elección?'))return
  book.elecciones[s.uid]=op
  if(s.lunesVivo&&s.uid==='L6.01/1.1')book.notas['F2.origen']=op
  if(s.tipo==='voto1'||s.tipo==='voto2'){
   book.campos['B1.vesta']=marcarVoto(book.campos['B1.vesta'],s.tipo==='voto2',op[0])
  }else if(s.escribe==='B1.camino')book.campos[s.escribe]=op
  if(cambiaRuta&&step.consulta==='C12'&&!book.campos['B3.encargo'].trim()){
   save();goto(rows().find(x=>x.consulta==='C11'))
   toast('Guardamos la otra ruta. Revisa C11 y pulsa «Usar en mi encargo» antes de volver al grupo.')
   return
  }
  save();paint()
  if(s.lunesVivo&&(s.tipo==='voto1'||s.tipo==='voto2')&&$('#resp')){
   const input=$('#resp')
   const pos=s.tipo==='voto2'?input.value.search(/\nReabro si\b/i):-1
   input.focus({preventScroll:true})
   input.setSelectionRange(pos<0?input.value.length:pos,pos<0?input.value.length:pos)
   input.scrollIntoView({block:'nearest'})
  }else if(s.tipo==='voto2'&&$('#resp')){
   const pos=$('#resp').value.lastIndexOf('\nReabro si ')
   if(pos>0)$('#resp').setSelectionRange(pos,pos)
  }
 }
 if(a==='variant'){book.variantes[step.consulta]=step.variantes[+el.dataset.index].nombre;save();paint()}
 if(a==='all')$('#borrador').select()
 if(a==='copy')copy()
 if(a==='instruction'){
  const texto=$('#borrador').value
  if(!texto.trim()){toast('Completa la instrucción antes de guardarla.');return}
  if(book.campos['B3.encargo']&&!confirm('¿Sustituir la instrucción guardada por la que acabas de revisar?'))return
  guardarEncargo(texto)
  save();paint();$('#resp')?.focus()
 }
 if(a==='insert'){
  const fields=step.recupera
  if(!confirm('Se sustituirá el borrador actual por tus apuntes en este dispositivo. Revisa que solo contenga información pública o ficticia antes de copiar.'))return
  let i=0;const q=queryInfo(step),v=step.variantes[q.index].texto.replace(/\[[^\]]*\]/g,x=>book.campos[fields[i++]]||x)
  book.borradores[q.key]=v;save();paint();$('#borrador').focus()
 }
 if(a==='about')modal('Futuros Estratégicos para Negocios',`<p>IA, investigación y foresight para decisiones bajo incertidumbre.</p><h3>Lunes 14 de diciembre</h3><p>Toma una postura y comprueba la evidencia que la respalda.</p><h3>Martes 15 de diciembre</h3><p>Pon a prueba tu decisión y diseña una experiencia para tu clase.</p><p>Escuela de Negocios de la UDEM · Jorge De la Mora · 2026</p>${btn('cerrar','Volver a la sesión','ArrowRight','dark')}`)
})
let t;window.addEventListener('scroll',()=>{if(!room||restoring||panel.open)return;clearTimeout(t);t=setTimeout(()=>{book.scroll=window.scrollY;save(false)},250)})
sync('aula',receive,error=>{
 off=error?.status===401?401:true;if(room){banner();return}
 if(error?.status===425){
  app.innerHTML=`<section class="standalone sala-espera">${brand}
   <div class="eyebrow">Escuela de Negocios · UDEM</div>
   <h1>Estás en el lugar correcto</h1>
   <p>Jorge abrirá la sala desde Zoom. Deja esta pestaña abierta y la bienvenida aparecerá aquí automáticamente.</p>
   <p>Gemini Enterprise se abre aparte cuando Jorge lo indique. También puedes seguir su demostración.</p>
  </section>`
  return
 }
 const acceso=error?.status===401
 app.innerHTML=`<div class="standalone">${brand}<h1>${acceso?'Revisa el enlace de entrada':'Sin conexión con la sala'}</h1><p>${acceso?'Abre el enlace completo del chat de Zoom. Si sigue fallando, pide a Jorge que lo comparta de nuevo.':'Conserva tus textos y revisa tu conexión a internet. Esta pestaña volverá a intentarlo.'}</p>${btn('copia','Mi copia','Archive','outline')}</div>`
})
