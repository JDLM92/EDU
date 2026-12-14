import {btn,esc,icon,modal,panel} from './base.js'

// La guía es una lectura local. Ningún botón crea una cuenta ni inicia una consulta.
export function accesoIA(primera=false){
 return btn('desdeCero',primera?'Mi primera conversación':'IA desde cero','BookOpen','outline small',
  primera?'data-primera="1"':'')
}
function conversacion(tema){
 if(!tema.muestra)return ''
 return `<section class="muestra-ia" aria-label="Conversación simulada">
   <div class="eyebrow">Ejemplo simulado</div>
   ${tema.muestra.map(m=>`<div><b>${esc(m.nombre)}</b><p>${esc(m.texto)}</p></div>`).join('')}
  </section>
  <ol class="pasos-ia">${tema.pasos.map(p=>`<li><b>${esc(p.nombre)}</b><p>${esc(p.texto)}</p></li>`).join('')}</ol>`
}
export function abrirGuia(temas,primera){
 const items=temas.map((t,i)=>`<details class="tema-ia" name="concepto-ia" ${(primera?i===6:i===0)?'open':''}>
  <summary><span class="n-tema">${i+1}</span>${esc(t.titulo)}${icon('ChevronDown',17)}</summary>
  <div class="tema-cuerpo">
   <p>${esc(t.idea)}</p>
   <p class="ejemplo-ia">${esc(t.ejemplo)}</p>
   ${conversacion(t)}
   <p class="prueba-ia">${esc(t.prueba)}</p>
   <a href="${esc(t.url)}" target="_blank" rel="noreferrer">${esc(t.fuente)}${icon('ArrowUpRight',16)}<small>Abre una lectura externa en otra pestaña</small></a>
  </div>
 </details>`).join('')
 modal('IA desde cero',`<div class="guia-ia"><div class="eyebrow">F1 · Lectura opcional</div>
  <p>Usamos Gemini Enterprise con la cuenta de la UDEM. Para ver un ejemplo sin salir del taller, abre «Mi primera conversación».</p>
  ${items}</div>
  <div class="sticky actions">${btn('backfield','Volver a mi campo','CornerUpLeft','dark')}${btn('resources','Recursos','BookOpen','soft small')}</div>`,'wide recorrido')
 const first=panel.querySelector('.tema-ia[open] summary')
 first.focus({preventScroll:true})
 if(primera)first.scrollIntoView({block:'start'})
 else panel.scrollTop=0
 // En pantallas pequeñas, al colapsarse el tema anterior, conserva el título visible.
 panel.querySelectorAll('.tema-ia').forEach(d=>d.addEventListener('toggle',()=>{
  if(d.open&&d.contains(document.activeElement))d.querySelector('summary').scrollIntoView({block:'nearest'})
 }))
}
