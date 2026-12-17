import { preguntas } from './encuesta-datos.js'

const id = nombre => document.getElementById(nombre)
const form = id('encuesta')
const obligatorias = preguntas.filter(p => Array.isArray(p[2]))
function nodo(tag, texto, clase) {
  const el = document.createElement(tag)
  if (texto) el.textContent = texto
  if (clase) el.className = clase
  return el
}

for (const [i,[nombre, pregunta, respuestas]] of preguntas.entries()) {
  const grupo = nodo('fieldset', '', 'pregunta')
  grupo.id = 'grupo-' + nombre
  const titulo = nodo('legend')
  const linea = nodo('span', '', 'titulo')
  linea.append(nodo('span', String(i + 1), 'numero'), nodo('strong', pregunta))
  titulo.append(linea)
  const cont = nodo('div', '', 'contenido')
  if (Array.isArray(respuestas)) {
    for (const [valor, opcion] of respuestas) {
      const label = nodo('label', '', 'opcion')
      const radio = nodo('input')
      radio.type = 'radio'
      radio.name = nombre
      radio.value = valor
      radio.required = true
      radio.setAttribute('aria-describedby', 'error-' + nombre)
      label.append(radio, nodo('span', opcion))
      cont.append(label)
    }
    const error = nodo('p', '', 'error')
    error.id = 'error-' + nombre
    cont.append(error)
  } else {
    const ayuda = nodo('p', 'Opcional. ' + respuestas, 'ayuda')
    ayuda.id = 'info-' + nombre
    const campo = nodo('textarea')
    campo.name = nombre
    campo.rows = 3
    campo.maxLength = 700
    campo.setAttribute('aria-label', pregunta)
    campo.setAttribute('aria-describedby', ayuda.id)
    const cuenta = nodo('p', '0 / 700', 'contador')
    campo.addEventListener('input', () => { cuenta.textContent = campo.value.length + ' / 700' })
    cont.append(ayuda, campo, cuenta)
  }
  grupo.append(titulo, cont)
  id('preguntas').append(grupo)
}

function validar(mostrar = false) {
  const faltan = []
  for (const [key] of obligatorias) {
    const grupo = id('grupo-' + key)
    const omitida = !form.elements.namedItem(key).value
    if (omitida) faltan.push(grupo)
    if (!omitida || mostrar) {
      grupo.classList.toggle('invalida', omitida)
      id('error-' + key).textContent = omitida ? 'Elige una opción.' : ''
    }
  }
  id('progreso').textContent = faltan.length ? (faltan.length === 1 ? 'Falta elegir 1 opción' : 'Faltan ' + faltan.length + ' elecciones') : 'Todo listo para enviar'
  return faltan[0]
}
let enviando = false
let intento
form.addEventListener('change', () => {
  validar()
  id('aviso').textContent = ''
})
function gracias() {
  form.reset()
  id('cuestionario').hidden = true
  id('gracias').hidden = false
  id('gracias').focus({preventScroll:true})
  window.scrollTo(0,0)
}
form.addEventListener('submit', async evento => {
  evento.preventDefault()
  if (enviando) return
  const falta = validar(true)
  if (falta) {
    falta.scrollIntoView({block:'start'})
    falta.querySelector('input').focus({preventScroll:true})
    return
  }
  const datos = Object.fromEntries(new FormData(form))
  if (!intento) intento = crypto.randomUUID()
  const boton = form.querySelector('button')
  const controle = new AbortController()
  const tiempo = setTimeout(() => controle.abort(), 32000)
  enviando = true
  for (const campo of form.elements) campo.disabled = true
  id('aviso').textContent = ''
  boton.querySelector('span').textContent = 'Guardando…'
  try {
    const r = await fetch('/api/encuesta', {
      method:'POST', headers:{'Content-Type':'application/json'}, credentials:'omit',
      body:JSON.stringify({...datos, id:intento}), redirect:'error', cache:'no-store', signal:controle.signal
    })
    const valor = await r.json()
    if (!r.ok || valor.guardada !== true) {
      id('aviso').textContent = r.status === 409 ? 'La respuesta anterior ya quedó registrada y no se reemplazó.' :
        r.status === 400 ? 'Revisa tus respuestas y vuelve a intentarlo.' :
        'No pudimos confirmar el envío. Conservamos tus respuestas en esta página. Inténtalo de nuevo en un momento.'
      return
    }
    try { sessionStorage.setItem('udem.encuesta.negocios.dic26.enviada', '1') } catch {}
    gracias()
  } catch {
    id('aviso').textContent = 'No se pudo confirmar el envío. Revisa tu conexión y vuelve a pulsar Enviar respuestas.'
  } finally {
    clearTimeout(tiempo)
    enviando = false
    for (const campo of form.elements) campo.disabled = false
    boton.querySelector('span').textContent = 'Enviar respuestas'
  }
})
id('inicio').hidden = true
form.hidden = false
validar()
try { if (sessionStorage.getItem('udem.encuesta.negocios.dic26.enviada')) gracias() } catch {}
