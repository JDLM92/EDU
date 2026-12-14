// En el lunes guiado las láminas viven en Sesión. Este módulo solo interviene
// cuando hay algo que el participante puede hacer en privado.
import {btn,esc,icon,paragraphs} from './base.js'
import {book,save,inputField,status,votos} from './bitacora.js'

const desplegable=(titulo,body)=>body?'<details class="extra"><summary>'+icon('BookOpen',17)+esc(titulo)+icon('ChevronDown',16)+'</summary>'+body+'</details>':''
const apunte=(label,text,k='')=>text?.trim()?'<section class="apunte-lunes"><b>'+esc(label)+'</b><p class="pre" data-ref="'+esc(k)+'">'+esc(text)+'</p></section>':''
const hotel='Hotel Norte', propia='Mi caso'
export function casoInicial(s){
 const q=book.campos['B1.decision'].trim()
 if(q)return q===s?.preguntaHotel?.trim()?hotel:propia
 return book.variantes['L1.02']||hotel
}
export function cambiarCaso(s){
 const actual=casoInicial(s),destino=actual===hotel?propia:hotel
 // Los dos casos comparten los campos canónicos, pero cada borrador es independiente.
 const origen=actual===hotel?'respuesta-hotel':'respuesta-propia'
 const recuperar=destino===hotel?'respuesta-hotel':'respuesta-propia'
 book.borradores[origen]=book.campos['B1.intuicion']
 book.campos['B1.intuicion']=book.borradores[recuperar]||''
 delete book.borradores[recuperar]
 if(actual===propia)book.borradores['mi-pregunta']=book.campos['B1.decision']
 book.variantes['L1.02']=destino
 book.variantes.C06=destino
 book.campos['B1.decision']=destino===propia?(book.borradores['mi-pregunta']||''):s.preguntaHotel
 book.foco=destino===propia?'B1.decision':'B1.intuicion'
 save()
}
export function iniciarPregunta(s){
 if(!s||casoInicial(s)!==hotel||book.campos['B1.decision'].trim())return
 book.campos['B1.decision']=s.preguntaHotel
}
function inicio(s,rows){
 const personal=casoInicial(s)===propia
 const pregunta=personal?inputField('B1.decision',false,'Pregunta','¿Quién decide, entre qué alternativas y para cuándo?',{rows:3,label:'La pregunta de mi caso'}):''
 const frase=inputField('B1.intuicion',false,'',personal?'Yo ___ porque ___':s.inicioFrase||'Yo le respondería ___ porque ___',{rows:3,oculta:true})
 const correo=rows.find(x=>x.tipo==='correo')
 const ver=correo?desplegable('Ver correo y alternativas','<div class="passage">'+paragraphs(correo.detalle)+paragraphs(s.preguntaHotel)+'</div>'):''
 return pregunta+frase+'<div class="acciones-caso">'+(personal?'':ver)+btn('caso',personal?'Volver al hotel':'Mi caso','CornerUpLeft','textbtn small')+'</div>'
}

const frasesF2={
 inicio:'Me inclino por ___ porque ___',
 compra:'Autorizaría ___ porque ___',
 recepcion:'Compararía ___ y revisaría mi decisión si ___'
}
function nota(s){
 const f=s.apartadoF2
 const anterior=f==='compra'?apunte('Mi postura inicial',book.notas['F2.inicio'],'F2.inicio'):
  f==='recepcion'?apunte('¿Eran pruebas independientes?',book.notas['F2.origen']||book.elecciones['L6.01/1.1'],'F2.origen'):''
 const inicio=s.individual.includes('___')?'Completa la frase aquí…':s.inicioFrase||frasesF2[f]
 return anterior+inputField('F2.'+f,true,'nota',inicio,{oculta:true})
}
export function notasF2(rows){
 const campos=[]
 for(const s of rows){
  const f=s.apartadoF2
  if(f)campos.push(inputField('F2.'+f,true,'F2'+f,frasesF2[f]))
  if(s.uid==='L6.01/1.1')campos.push(apunte('Recepción · ¿Eran pruebas independientes?',book.notas['F2.origen']||book.elecciones[s.uid]))
 }
 const previa=book.notas.F2?inputField('F2',true,'previa','',{label:'Mi apunte anterior en F2'}):''
 return '<div class="notas-ficha">'+campos.join('')+previa+'</div>'
}
function voto(s,choices){
 const segunda=s.tipo==='voto2'
 const [antes,ahora]=votos(book.campos['B1.vesta'])
 const previo=segunda?apunte('Mi primer voto',antes):''
 const letra=(segunda?ahora:antes).match(/^(Antes|Ahora) · ([ABC]) porque /)?.[2]
 const opcion=s.opciones.find(op=>op.startsWith(letra+' · '))||book.elecciones[s.uid]
 const preguntas=segunda?'Mi segunda razón y cuándo reabriría el voto':'Mi primera razón'
 const campo=opcion?inputField('B1.vesta',false,'','Porque…',{ronda:segunda?2:1,label:preguntas,rows:segunda?4:3}):''
 return previo+choices(s,opcion)+campo
}
function investigacion(s){
 const pistas=['Fuente, fecha y pasaje. Esto permite afirmar…','Lo comprobé con… La operación o el pasaje muestra…','Para que esto funcione tendría que ser cierto que…']
 return s.camposJuntos.map((k,i)=>inputField(k,false,i?'Parte'+i:'',pistas[i],{rows:3})).join('')
}
export function tareaLunes(s,{rows,choices,reading,query,refs,appendix}){
 const q=s.preguntaHotel
 const propio=q&&casoInicial(s)===propia
 const titulo=propio?'Mi propia decisión':s.titulo
 const indicacion=propio?'Usa datos públicos o ficticios. Añade una sola respuesta con tu razón.':s.individual
 const votoComite=['voto1','voto2'].includes(s.tipo)
 const clase=s.id==='L9.03'
 const texto=reading(s)||(!q&&!votoComite&&!clase&&s.id!=='L9.01'&&s.consulta!=='C06'&&s.detalle?'<div class="passage">'+paragraphs(s.detalle)+'</div>':'')
 const material={
  'L4.05':'Ver el ejemplo de Jorge',
  'L5.01':'F2 · Ver las ofertas',
  'L5.02':'F2 · Ver las ofertas',
  'L5.04':'F2 · Ver costos y plazo',
  'L6.01':'F2 · Ver propuesta de Dirección',
  'L6.05':'F2 · Ver el caso de Recepción',
  'L8.01':'F4 · Ver el caso del hotel',
  'L8.04':'Ver el cálculo del hotel'
 }[s.id]||'Ver datos del caso'
 let contenido='',apoyo=''
 if(q)contenido=inicio(s,rows)
 else if(votoComite)contenido=voto(s,choices)
 else if(s.apartadoF2)contenido=nota(s)
 else if(s.camposJuntos)contenido=investigacion(s)
 else if(s.consulta)contenido=query(s)
 else if(s.opciones){
  const k=s.uid==='L6.01/1.1'?'F2.origen':s.escribe||''
  contenido=choices(s)+'<div data-save="'+esc(k)+'">'+status(k)+'</div>'
 }
 else if(s.escribe)contenido=inputField(s.escribe,false,'',s.inicioFrase,{oculta:true})
 else if(clase)contenido='<div class="actions">'+btn('export','Exportar copia editable','Download','primary')+btn('verificar','Comprobar mi copia','CheckCheck','outline')+'</div>'
 if(!q&&!clase){
  apoyo=desplegable(material,texto)
  if(s.tipo==='voto2')apoyo+=btn('resources','Consultar el expediente','BookOpen','outline small')
  if(s.camposJuntos)apoyo+=btn('resources','Consultar las fichas','BookOpen','outline small')
 }
 const previos=refs(s)
 const resumen=s.id==='L8.01'||s.id==='L9.01'
 if(resumen&&previos)contenido=previos+contenido
 else apoyo+=previos
 if(!q&&!clase)apoyo+=appendix(s)
 const id=s.id==='L7.07'?'<section id="laminaGrupo" aria-live="polite" aria-label="Recuentos del comité"></section>':''
 return '<article class="work lunes-vivo" data-step="'+esc(s.id)+'" data-uid="'+esc(s.uid)+'">'+id+
  '<div class="intro"><h1>'+esc(titulo)+'</h1>'+paragraphs(indicacion)+'</div><div class="columns"><section>'+contenido+'</section><aside>'+apoyo+'</aside></div></article>'
}
