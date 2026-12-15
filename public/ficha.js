// Vista de lectura local. No altera la copia ni entrega apuntes a la sala.
// Sin dependencias para poder incluirla en la hoja sin conexión.
export function abrirFicha(book,preguntaHotel=''){
 const ventana=window.open('','_blank')
 if(!ventana)return false
 ventana.opener=null
 const doc=ventana.document
 doc.documentElement.lang='es-MX'
 doc.title='Mi ficha de decisión · Futuros Estratégicos para Negocios'
 function agregar(padre,tipo,texto='',clase=''){
  const el=doc.createElement(tipo)
  if(clase)el.className=clase
  if(texto)el.textContent=texto
  padre.append(el)
  return el
 }
 const vista=agregar(doc.head,'meta')
 vista.name='viewport'
 vista.content='width=device-width,initial-scale=1'
 agregar(doc.head,'style',`
 :root{color-scheme:light;--tinta:#162e28;--verde:#185846;--linea:#cbd9cf;--hoja:#fffef9;--sol:#ffca44;--serif:SS,'Source Serif 4',Georgia,serif}
 *{box-sizing:border-box}
 body{margin:0;padding:0 4% 3em;background:#f4f4ed;color:var(--tinta);font:16px/1.48 DM,'DM Sans',system-ui,sans-serif}
 h1,h2,h3,p{margin:0}
 nav,main{max-width:890px;margin:auto}
 nav{padding:1.2rem 0;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.7rem}
 nav p{font-size:.88rem;max-width:30em}
 nav div{display:flex;flex-wrap:wrap;gap:.55em}
 button{cursor:pointer;color:inherit;background:none;min-height:44px;padding:.6em 1em;font-family:inherit;font-weight:650;font-size:.94rem;border:1px solid #8da595;border-radius:10px}
 button:first-child{background:var(--sol);border-color:transparent}
 button:hover{filter:brightness(.94)}
 button:focus-visible{outline:3px solid var(--verde);outline-offset:3px}
 main{background:var(--hoja);box-shadow:0 3px 14px #11271a14}
 header,article{padding:4% 5%}
 header{color:white;background:#123630}
 .marca,h2,footer{font-weight:730;text-transform:uppercase;letter-spacing:.1em;line-height:1.35;font-size:.77em}
 .marca{color:var(--sol);border-left:.42em solid;padding-left:.7em}
 h1{font:600 clamp(2rem,4.2vw,2.8rem)/1.09 var(--serif);letter-spacing:-.036em;margin:.35em 0}
 .dato{white-space:pre-wrap;overflow-wrap:anywhere;orphans:2;widows:2}
 .falta{font-style:italic;color:#58675e}
 header .falta{color:#fff4cf}
 h2{color:var(--verde);margin:1.8em 0 .6em;break-after:avoid}
 .destacado{border-left:4px solid var(--sol);background:#faf2da;padding:.85em 1.2em}
 .destacado h2{margin-top:0}
 .destacado .dato{font:500 1.15em/1.44 var(--serif)}
 .fila{border-top:1px solid var(--linea);padding:.64em 0}
 h3{color:var(--verde);font-size:.91em;line-height:1.32;break-after:avoid}
 .futuros{display:grid;grid-template-columns:1fr 1fr}
 .futuros .fila{border:0;background:#e7f1e9;padding:1em;min-width:0}
 .futuros .fila + .fila{background:#faf2da}
 .futuros h3{margin-bottom:.45em}
 .aviso{margin:1em 0;padding:1em;border:1px solid #c88430;background:#fff4cf}
 footer{color:var(--verde);border-top:1px solid var(--linea);padding-top:1.2em;margin-top:1em;font-size:.68em;letter-spacing:.07em;break-before:avoid}
 @media screen and (min-width:640px),print{
  article>.fila{display:grid;grid-template-columns:22% minmax(0,1fr);gap:2%;min-height:3.4em}
 }
 @media screen and (max-width:639px){
  .futuros{display:block}
  h3{margin-bottom:.3em}
  header,article{padding:1.2rem}
  body{padding:0 0 2em}
  nav{margin:0 1.2rem}
  button{font-size:.86rem;padding:.68em}
 }
 @page{margin:11mm}
 @media print{
  :root{print-color-adjust:exact;-webkit-print-color-adjust:exact}
  body{padding:0;background:white;font-size:9.6pt;line-height:1.24}
  main{max-width:none;background:white;box-shadow:none}
  nav{display:none}
  header{padding:9pt 12pt}
  h1{font-size:20pt;margin:.15em 0}
  article{padding:7pt 0 0}
  h2{margin:1em 0 .45em}
  .destacado,.futuros .fila{padding:6pt 9pt}
  article>.fila{min-height:2.36em;padding-block:3.5pt}
  h3{line-height:1.15}
  .destacado .dato{line-height:1.30}
  .fila,.destacado,.futuros{break-inside:avoid}
  .extensa,article>.fila.extensa{display:block;break-inside:auto}
  article>.fila.extensa h3{margin-bottom:.3em}
  .futuros.extensa .fila{break-inside:auto}
  footer{margin-top:.4em;padding-top:.6em}
 }`)
 const nav=agregar(doc.body,'nav')
 agregar(nav,'p','Vista privada de tu bitácora. Si modificas tus apuntes, vuelve a abrir la ficha para ver los cambios.')
 const botones=agregar(nav,'div')
 agregar(botones,'button','Imprimir / Guardar PDF').addEventListener('click',()=>ventana.print())
 agregar(botones,'button','Cerrar').addEventListener('click',()=>ventana.close())

 const valor=k=>book.campos[k]?.trim()||''
 const caso=book.elecciones?.['M8.01/2.1']
 const inicio=book.variantes?.['L1.02']
 const pregunta=valor('B1.decision')
 // La hoja sin conexión puede no tener la pregunta de la sala.
 const origen=pregunta&&preguntaHotel?(pregunta===preguntaHotel.trim()?'Hotel Norte':'Caso propio'):(inicio==='Mi caso'?'Caso propio':inicio)
 const ruta=['Hotel Norte','Caso propio'].includes(caso)?caso:''
 const conflicto=ruta&&origen&&ruta!==origen
 function largo(t){return t.length>430||t.split('\n').length>6}
 function dato(padre,k){
  const t=valor(k)
  const p=agregar(padre,'p',t||'Sin apunte',t?'dato':'dato falta')
  p.dataset.campo=k
  // Las selecciones del taller crean una línea aunque falte la idea.
  if(/^Familia · (Crecimiento|Colapso|Disciplina|Transformación)$/.test(t)&&k.startsWith('B2.futuro')){
   agregar(padre,'p','Regla por describir','falta')
  }
  if(k==='B2.ambos'&&/^Herramienta · [^\n]+$/.test(t))agregar(padre,'p','Acción común pendiente','falta')
  if(largo(t))padre.classList.add('extensa')
 }
 function fila(k,titulo,padre=articulo){
  const bloque=agregar(padre,'section','','fila')
  agregar(bloque,'h3',titulo)
  dato(bloque,k)
 }
 const hoja=agregar(doc.body,'main')
 const cabecera=agregar(hoja,'header')
 agregar(cabecera,'p','Business Futures Brief'+(ruta?'  /  '+ruta:''),'marca')
 agregar(cabecera,'h1','Mi decisión y cuándo la revisaría')
 if(!conflicto)dato(cabecera,'B1.decision')
 const articulo=agregar(hoja,'article')
 const defensa=agregar(articulo,'section','','destacado')
 agregar(defensa,'h2','Mi defensa del martes')
 dato(defensa,'B3.final')
 if(conflicto){
  agregar(articulo,'p','El caso elegido para la defensa difiere del que aparece el lunes. Dejé aparte los antecedentes. Revisa tu caso y vuelve a abrir esta ficha. Tus apuntes siguen en la bitácora.','aviso')
 }else{
  agregar(articulo,'h2','01   /   Investigar')
  fila('B1.primera','Propuesta del lunes')
  fila('B1.fuente','Fuente original')
  fila('B1.verifica','Qué comprobé')
  fila('B1.supuesto','Mi supuesto')
  agregar(articulo,'h2','02   /   Interpretar')
  fila('B2.bucle','Sistema y demora')
  fila('B2.senal','Señal e interpretación')
  fila('B2.rival','Otra explicación')
  agregar(articulo,'h2','03   /   Explorar futuros')
  const par=agregar(articulo,'div','','futuros')
  fila('B2.futuro1','A   /   2029',par)
  fila('B2.futuro2','B   /   2029',par)
  if(par.querySelector('.extensa'))par.classList.add('extensa')
  agregar(articulo,'h2','04   /   Decidir   ·   05   /   Monitorear')
  fila('B2.ambos','En ambos futuros')
  fila('B2.retroceso','De 2029 a mañana')
  fila('B2.ensayo','Prueba y criterio de revisión')
 }
 fila('B3.uso','Declaración de uso de IA')
 agregar(articulo,'footer','Futuros Estratégicos para Negocios   /   Escuela de Negocios · UDEM   /   Uso privado')
 return true
}
