// Apuntes individuales de práctica. Usan la misma copia local que las elecciones.
// Los datos del ejercicio y las soluciones pertenecen al paso que Jorge libera.
import {esc, icon} from './base.js'
import {book, save, status} from './bitacora.js'

const campo = (nombre, etiqueta) => ({nombre, etiqueta})
const elegir = (nombre, etiqueta, opciones) => ({nombre, etiqueta, opciones})
const par = (titulo, ...campos) => ({titulo, campos})
const signo = () => elegir('signo', 'Signo de la relación', ['Positivo (+)', 'Negativo (−)'])
const saldo = () => campo('importe', 'Mi estimación con signo, en MXN por día')
const familias = ['Crecimiento', 'Colapso', 'Disciplina', 'Transformación']
const vinculadas = {
 'M4a.07/1.1': {campo:'B2.futuro1', otro:'B2.futuro2', nombre:'Familia', titulo:'Familia del primer futuro', opciones:familias},
 'M4a.07/1.2': {campo:'B2.futuro2', otro:'B2.futuro1', nombre:'Familia', titulo:'Familia del segundo futuro', opciones:familias},
 'M5.01/1.1': {campo:'B2.ambos', nombre:'Herramienta', titulo:'Herramienta para mi decisión',
   opciones:['Jobs to Be Done', 'Business Model Canvas', 'Piloto Lean Startup', 'Análisis de sensibilidad']}
}

// La línea de selección forma parte de la respuesta imprimible y de la copia editable.
// Solo se reemplaza esa línea, sin reconstruir la regla ni la acción común.
function elegida(f, texto) {
 const lineas=(texto||'').split('\n')
 return f.opciones.find(op=>lineas.includes(f.nombre+' · '+op))
}
function avisoFamilia(usada){
 return usada?'Ya elegiste '+usada+' en el otro futuro. ':''
}
function vinculada(uid,f) {
 const actual=elegida(f,book.campos[f.campo])
 const usada=f.otro&&elegida(f,book.campos[f.otro])
 return '<section class="practica practica-vinculada" aria-label="Elección privada"><fieldset><legend>'+esc(f.titulo)+'</legend>'+
   '<div class="practica-opciones">'+f.opciones.map(op=>
    '<label><input type="radio" name="'+esc(uid)+'" data-vinculada="'+esc(uid)+'" value="'+esc(op)+'"'+
    (op===actual?' checked':'')+(op===usada?' disabled':'')+'><span>'+esc(op)+'</span></label>'
   ).join('')+'</div></fieldset><small><span data-otra-familia>'+esc(avisoFamilia(usada))+'</span>'+
   'Tu elección se añade al apunte sin borrar lo que escribiste.</small></section>'
}

const practicas = {
 'L2.01/1.1': [
    elegir('a', 'Factura A', ['Aceptar', 'Devolver']),
    elegir('b', 'Factura B', ['Aceptar', 'Devolver'])
 ],
 'L2.02/1.1': [elegir('semana', 'Semana para evaluar', ['Semana A', 'Semana B'])],
 'L2.02/1.2': [campo('error', 'Mi cálculo y su unidad')],
 'L2.03/1.1': [
    par('Descanso entre turnos', campo('a', 'Plan A · horas y minutos'), campo('b', 'Plan B · horas y minutos')),
    elegir('plan', 'Plan que elegiría', ['Plan A', 'Plan B'])
 ],
 'L2.04/1.1': [campo('resumen', 'Mi versión de la cláusula de cancelación')],
 'L2.04/1.2': [campo('correo', 'Mi respuesta al correo del cliente')],
 'L2.06/1.1': [campo('revision', 'En qué paso me detendría y quién autoriza el envío')],
 'L2.09/1.1': [campo('promesa', 'Una promesa arriesgada para la junta')],
 'L2.11/1.1': [campo('correccion', 'La afirmación que sí puedo respaldar')],
 'L3.02/1.1': [campo('resta', 'Mi operación con unidad y tarea medida')],
 'L3.07/1.1': [
    par('Red mexicana', campo('red-n', 'Numerador'), campo('red-d', 'Denominador')),
    par('Una tienda', campo('tienda-n', 'Numerador'), campo('tienda-d', 'Denominador'))
 ],
 'L4.01/1.1': [
    elegir('fuente', 'Fuente que consultaría', ['EMIS', 'Euromonitor - Passport']),
    campo('dato', 'Dato que buscaría para mi tienda')
 ],
 'L5.03/1.1': [elegir('pronostico', 'Menor costo de entrega', ['Proveedor A', 'Proveedor B', 'Empate'])],
 'L7.04/1.1': [campo('costo', 'Costo de la demora para mi opción')],
 'L7.05/1.1': [campo('accion', 'Qué haría si otro parque capta al cliente')],
 'L8.03/1.1': [campo('contraste', 'Mi estimación para el hotel o el dato que verificaré en mi caso')],
 'M1.03/1.2': [campo('registro', 'Dato de caja que me falta para evaluar la inversión')],
 'M2.01/1.1': [signo()],
 'M2.01/1.2': [signo()],
 'M2.03/1.2': [campo('relacion', 'Flecha que falta para cerrar el recorrido'), signo()],
 'M4a.04/1.1': [campo('compromiso', 'Compromiso que seguiría pagando')],
 'M5.03/1.1': [saldo()],
 'M5.04/1.1': [saldo()],
 'M5.05/1.1': [campo('importe', 'Cambio en la contribución diaria, en MXN')],
 'M5.06/1.1': [saldo()]
}

// Volver a mostrar únicamente lo que escribió la persona antes del contraste.
const comparaciones = {
 'L2.02/1.3': ['L2.02/1.2-error', 'Mi cálculo'],
 'L3.02/1.2': ['L3.02/1.1-resta', 'Mi operación'],
 'M5.03/1.2': ['M5.03/1.1-importe', 'Mi estimación en MXN por día'],
 'M5.04/1.2': ['M5.04/1.1-importe', 'Mi estimación en MXN por día'],
 'M5.05/1.2': ['M5.05/1.1-importe', 'El cambio que estimé en MXN por día'],
 'M5.06/1.2': ['M5.06/1.1-importe', 'Mi estimación en MXN por día']
}

function fila(uid, f) {
 if(f.campos) {
   return '<fieldset class="practica-par"><legend>'+esc(f.titulo)+'</legend><div>'+
     f.campos.map(x=>fila(uid, x)).join('')+'</div></fieldset>'
 }
 const clave=uid+'-'+f.nombre
 const valor=book.elecciones[clave]??''
 const attr=' data-practica="'+esc(clave)+'" autocomplete="off"'
 if(f.opciones) {
   return '<fieldset><legend>'+esc(f.etiqueta)+'</legend><div class="practica-opciones">'+
      f.opciones.map(op=>'<label><input type="radio" name="'+esc(clave)+'"'+attr+' value="'+esc(op)+'"'+
        (valor===op?' checked':'')+'><span>'+esc(op)+'</span></label>').join('')+'</div></fieldset>'
 }
 // Texto libre también para cantidades. Admite signos, separadores locales, unidades y cero.
 return '<label class="practica-campo">'+esc(f.etiqueta)+'<input type="text"'+attr+' value="'+esc(valor)+'"></label>'
}

export function practica(s) {
 if(s?.etiquetaPractica&&s.presentacion==='practica'){
   const clave=s.uid+'-revision'
   const valor=book.elecciones[clave]||''
   return '<section class="practica control-correo" aria-label="Práctica privada"><label for="controlCorreo">'+esc(s.etiquetaPractica)+'</label><p>'+esc(s.individual)+'</p>'+
    '<textarea id="controlCorreo" rows="3" data-practica="'+esc(clave)+'" placeholder="'+esc(s.inicioPractica)+'">'+esc(valor)+'</textarea>'+
    '<div class="saveRow"><span data-save="'+esc(clave)+'">'+status(clave)+'</span><span>'+icon('LockKeyhole',14)+' Privado</span></div></section>'
 }
 if(s && Object.hasOwn(vinculadas,s.uid))return vinculada(s.uid,vinculadas[s.uid])
 if(!s || s.opciones || s.nota || s.escribe || s.consulta) return ''
 const uid=s.uid
 if(Object.hasOwn(comparaciones,uid)) {
   const [clave,label]=comparaciones[uid], valor=book.elecciones[clave]
   if(!valor?.trim()) return ''
   return '<p class="practica-anterior">'+icon('LockKeyhole',15)+'<span><strong>'+esc(label)+'</strong> · '+esc(valor)+'</span></p>'
 }
 if(!Object.hasOwn(practicas,uid))return ''
 return '<section class="practica" aria-label="Práctica privada"><div class="practica-titulo">'+
   icon('LockKeyhole',16)+'<span>Mi respuesta privada</span></div>'+
   practicas[uid].map(f=>fila(uid,f)).join('')+'<div data-save>'+status()+'</div></section>'
}

document.addEventListener('input', e=>{
 const el=e.target
 if(el.dataset?.vinculada && el.checked){
   const f=vinculadas[el.dataset.vinculada]
   const texto=document.querySelector('#resp[data-key="'+f.campo+'"]')
   if(!texto)return
   const previo=elegida(f,texto.value)
   const lineas=texto.value.split('\n')
   const etiqueta=f.nombre+' · '+el.value
   if(previo)lineas[lineas.indexOf(f.nombre+' · '+previo)]=etiqueta
   else lineas.unshift(etiqueta)
   texto.value=lineas.join('\n')
   texto.dispatchEvent(new Event('input',{bubbles:true}))
   return
 }
 if(el.matches?.('textarea[data-key]')){
   const radios=document.querySelectorAll('input[data-vinculada]')
   if(!radios.length)return
   const f=vinculadas[radios[0].dataset.vinculada]
   if(el.dataset.key===f.campo){
     const op=elegida(f,el.value)
     for(const radio of radios)radio.checked=radio.value===op
   } else if(el.dataset.key===f.otro){
     // La bitácora también permite corregir el otro futuro sin salir de esta pantalla.
     const usada=elegida(f,el.value)
     for(const radio of radios)radio.disabled=radio.value===usada
     document.querySelector('[data-otra-familia]').textContent=avisoFamilia(usada)
   }
   return
 }
 if(!el.matches?.('.practica [data-practica]'))return
 const key=el.dataset.practica
 if(el.type==='radio'&&!el.checked)return
 if(el.value==='')delete book.elecciones[key]
 else book.elecciones[key]=el.value
 save()
})
