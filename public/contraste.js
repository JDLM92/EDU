// F2 sigue siendo el único apunte. Editar una celda modifica su línea y nada más.
import {$,esc} from './base.js'

const titulo='Contraste de lecturas'
const campos=['Título','Autores','Año y tipo','Muestra','Métrica y cambio','Alcance','Ubicación']
const documentos=['NBER','QJE']
const claves=campos.flatMap(c=>documentos.map(d=>d+' · '+c))
const separador=' — '

function leer(texto){
 const lineas=texto.split('\n'),inicio=lineas.lastIndexOf(titulo),filas=new Map()
 if(inicio!==-1){
  for(let i=inicio+1;i<lineas.length;i++){
   const k=claves.find(c=>lineas[i].startsWith(c+separador))
   if(k&&!filas.has(k))filas.set(k,i)
  }
 }
 return {lineas,inicio,filas}
}

function actualizar(texto,clave,valor){
 const {lineas,inicio,filas}=leer(texto)
 const i=filas.get(clave),nueva=clave+separador+valor
 if(i!==undefined){
  if(valor!=='')lineas[i]=nueva
  else{
   lineas.splice(i,1)
   if(filas.size===1)lineas.splice(inicio,1)
  }
 }else if(valor!==''){
  if(inicio===-1)return (texto?texto+'\n':'')+titulo+'\n'+nueva
  // Respetar también las líneas libres que se hayan añadido debajo de la tabla.
  const ultima=Math.max(inicio,...filas.values())
  lineas.splice(ultima+1,0,nueva)
 }
 return lineas.join('\n')
}

function reflejar(tabla,texto){
 const {lineas,filas}=leer(texto)
 for(const celda of tabla.querySelectorAll('input[data-fila]')){
  const k=celda.dataset.fila, indice=filas.get(k)
  const valor=indice===undefined?'':lineas[indice].slice(k.length+separador.length)
  if(celda.value!==valor)celda.value=valor
 }
}

// También se puede corregir F2 desde Recursos mientras sigue abierta la matriz.
document.addEventListener('input',ev=>{
 if(!ev.target.matches?.('textarea[data-note="1"][data-key="F2"],textarea[data-note="1"][data-key="F2.matriz"]'))return
 const tabla=$('.matrix[data-ficha="F2"]')
 if(tabla&&tabla.dataset.nota===ev.target.dataset.key)reflejar(tabla,ev.target.value)
})

export function matriz(nota=$('#respnota[data-key="F2"]'),antesDe=null){
 if(!nota||$('.matrix[data-ficha="F2"]'))return
 const tabla=document.createElement('details')
 tabla.className='support matrix'
 tabla.dataset.ficha='F2'
 tabla.dataset.nota=nota.dataset.key
 tabla.innerHTML='<summary>Tabla de contraste · Opcional</summary><p>Una línea en F2 basta. Si te sirve comparar las fuentes lado a lado, usa aquí solo las filas que necesites. Se guardan en el mismo apunte.</p>'+
   '<table aria-label="Comparación de fuentes"><thead><tr><th scope="col">Dato</th><th scope="col">NBER</th><th scope="col">QJE</th></tr></thead><tbody>'+
   campos.map(c=>'<tr><th scope="row">'+esc(c)+'</th>'+documentos.map(d=>{
    const k=esc(d+' · '+c)
    return '<td><input type="text" autocomplete="off" aria-label="'+k+'" data-fila="'+k+'"></td>'
   }).join('')+'</tr>').join('')+'</tbody></table>'
 const destino=antesDe||nota.closest('.editor')
 destino.before(tabla)
 reflejar(tabla,nota.value)
 tabla.addEventListener('input',ev=>{
  const celda=ev.target
  if(!celda.matches('input[data-fila]'))return
  nota.value=actualizar(nota.value,celda.dataset.fila,celda.value)
  nota.dispatchEvent(new Event('input',{bubbles:true}))
 })
}
