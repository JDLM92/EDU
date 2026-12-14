import {$,btn,esc,modal} from './base.js'

// Los textos y el momento vigente vienen de la vista autenticada de la sala.
export function crearApertura(sala,enviar,mostrar) {
  const momentos = () => sala().estados[0].privada.saludo.momentos
  const volver = btn('volverInicio','Volver a la bienvenida','ChevronLeft','outline')
  const cancelar = btn('cerrar','Cancelar','','outline')
  function siguiente() {
    const {pausa,transcurrido,momento} = sala()
    if(pausa) return {accion:'pausa',titulo:transcurrido?'Reanudar':'Comenzar bienvenida'}
    const n = momentos().length
    if(momento === n-1) return {accion:'abrirCorreo',titulo:'Mostrar correo'}
    return {accion:'sigueIntro',titulo:'Siguiente momento'}
  }
  function conectar() {
    const {momento,pausa,version,transcurrido} = sala()
    const lista = momentos()
    const cambiar = i => {
      if(i<0 || i>=lista.length) return
      if(pausa) mostrar(i)
      else enviar({accion:'momento',momento:i,version})
    }
    const selector = $('#capitulo')
    mostrar(momento)
    selector.onchange = () => cambiar(Number(selector.value))
    $('#atrasSaludo').onclick = () => cambiar(Number(selector.value)-1)
    $('#adelanteSaludo').onclick = () => cambiar(Number(selector.value)+1)
    const guia = $('.guionPie')
    if(pausa) {
      guia.textContent = transcurrido
        ? 'Puedes revisar tus notas. Al reanudar volverás al momento '+(momento+1)+'.'
        : 'Puedes revisar los seis momentos. Al comenzar volverás al saludo inicial.'
    } else {
      guia.textContent = 'Tu guion es privado. El grupo seguirá en la bienvenida hasta que confirmes «Mostrar correo al grupo».'
    }
    const meta = $('.board .meta .date')
    const estado = pausa ? (transcurrido?'En pausa':'Antes de comenzar') : 'Momento '+(momento+1)+' de '+lista.length
    meta.insertAdjacentHTML('beforeend','<span></span><b>'+estado+'</b>')
    $('.saludo [data-parte]:not([hidden])').setAttribute('aria-live','polite')
  }
  function accion(a,e) {
    const {bienvenida,version,momento,pausa} = sala()
    if(a==='volverInicio') {
      modal('¿Volver a la bienvenida?',`<p>El grupo volverá a la espera y la proyección quedará en blanco. Tu guion volverá al saludo inicial, con el reloj detenido en cero.</p>
        <p>Se conservan los votos y las bitácoras. Después podrás recuperar los pasos ya abiertos desde Sala.</p>
        <div class="actions">${btn('confirmarInicio','Volver a la bienvenida','RotateCcw','primary','data-version="'+version+'"')}${cancelar}</div>`)
    } else if(a==='confirmarInicio') {
      enviar({accion:'bienvenida',confirmar:true,version:Number(e.target.closest('button').dataset.version)})
    } else if(bienvenida && a==='pausa') {
      enviar({accion:'pausa',version})
    } else if(bienvenida && !pausa && a==='sigueIntro') {
      if(e.detail<=1) enviar({accion:'momento',momento:momento+1,version})
    } else if(bienvenida && !pausa && a==='abrirCorreo') {
      const titulo = sala().estados[0].titulo
      modal('¿Terminaste la presentación?',`<p>El grupo verá «${esc(titulo)}» en sus dispositivos y en Proyección. Comparte en Zoom únicamente esa ventana. Las opciones seguirán ocultas.</p>
        <div class="actions">${btn('confirmarCorreo','Mostrar correo al grupo','Monitor','primary','data-version="'+version+'"')}${btn('cerrar','Seguir en la bienvenida','','outline')}</div>`)
    } else if(a==='confirmarCorreo') {
      enviar({accion:'correo',version:Number(e.target.closest('button').dataset.version)})
    } else return false
    return true
  }
  return {siguiente,conectar,volver,accion}
}
