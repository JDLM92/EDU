import {app,esc,sync} from './base.js'
import {componer,encuadrar} from './laminas.js'
document.title='Proyección · Futuros Estratégicos'
export function pintarProyeccion(room){
 const s=room.estados[0]
 if(!s?.proyeccion){encuadrar(null);app.replaceChildren();return}
 app.innerHTML='<article class="pantalla" data-uid="'+esc(s.uid)+'">'+componer(s,room.votos)+'</article>'
 encuadrar(app.firstElementChild)
}
sync('proyeccion',pintarProyeccion,()=>{encuadrar(null);app.replaceChildren()})
