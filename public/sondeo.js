import {grupo} from './base.js'
import { book, save } from './bitacora.js'
import { esc, btn, avisar } from './base.js'

// Las elecciones pertenecen a la bitácora personal. El comprobante vive aparte
// para que el archivo exportado nunca lleve la clave del dispositivo.
const clave = 'udem.sondeo.v1'
const uso = 'L1.04:uso'
const preferencia = 'L1.04:preferencia'
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
let sala, tareas, envio, aviso = ''

function generarToken() {
  // randomUUID requiere un contexto seguro. En la red local sobre HTTP
  // getRandomValues también proporciona aleatoriedad criptográfica.
  if (crypto.randomUUID) return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0,8), hex.slice(8,12), hex.slice(12,16), hex.slice(16,20), hex.slice(20)].join('-')
}

function comprobante() {
  try {
    const c = JSON.parse(localStorage.getItem(clave))
    if (c && c.sala === sala.sondeoId && typeof c.token === 'string' && uuid.test(c.token)) return c
  } catch {}
  return null
}

const abierta = () => sala?.estados?.[sala.indice]?.id === 'L1.04'
const elegida = () => /^[0-4]$/.test(book.elecciones[preferencia] ?? '') ? book.elecciones[preferencia] : ''
const confirmado = c => Number.isInteger(c?.voto) && c.voto >= 0 && c.voto < 5

function estado() {
  const c = comprobante()
  const recibida = confirmado(c) && !c.pendiente ? tareas[c.voto] : ''
  const mismo = recibida && String(c.voto) === elegida()
  const cerrado = !abierta()
  const ocupado = envio && envio.sala === sala.sondeoId
  const bloqueo = cerrado || sala.pausa || ocupado || !sala.sondeoId
  const mensaje = cerrado ? 'La votación se cerró.' :
    sala.pausa ? 'La votación está en pausa.' :
    !sala.sondeoId ? 'La votación no está disponible.' :
    ocupado ? 'Enviando tu voto…' : aviso ||
    (c?.pendiente ? 'Falta confirmar tu voto. Puedes volver a enviarlo sin duplicarlo.' :
    recibidoTexto(recibida, mismo))
  return {
    mensaje, bloqueo, error: !bloqueo && !!aviso,
    desactivar: bloqueo || elegida() === '' || mismo
  }
}

function recibidoTexto(tarea, mismo) {
  if (!tarea) return ''
  return 'Voto enviado por «' + tarea + '». ' +
    (mismo ? 'Puedes cambiar tu elección.' : 'Vuelve a enviar para cambiarlo.')
}

// Actualiza solo estos controles, sin reconstruir el formulario ni mover el foco.
function actualizar() {
  const panel = document.querySelector('[data-sondeo]')
  if (!panel) return
  const e = estado()
  panel.querySelector('select').disabled = !!e.bloqueo
  panel.querySelector('[data-act=sondeo-enviar]').disabled = !!e.desactivar
  const respuesta = panel.querySelector('[role="status"]')
  respuesta.classList.toggle('error', e.error)
  respuesta.textContent = e.mensaje
}

export function sondeo(s, room) {
  if (sala?.sondeoId !== room.sondeoId) aviso = ''
  sala = room
  tareas = s.detalle.split('\n').map(t => t.trim())
  const usos = (book.elecciones[uso] || '').split(',')
  const e = estado()
  return `<div class="sondeo" data-sondeo>
    ${btn('sondeo-ir',abierta()&&!room.pausa?'Ir a la votación':'Ver el estado de la votación','ChevronDown','outline small sondeo-ir')}
    <fieldset class="sondeo-uso" aria-describedby="sondeo-privado">
      <legend>¿En cuáles ya usaste IA?</legend>
      <p id="sondeo-privado">Marca las que quieras. Tus respuestas quedan en tu bitácora privada y no se envían.</p>
      <div class="sondeo-lista">${[...tareas,'Todavía ninguna'].map((t, i) =>
        `<label><input type="checkbox" value="${i}" ${usos.includes('5') ? (i === 5 ? 'checked' : '') : (usos.includes(String(i)) ? 'checked' : '')}><span>${esc(t)}</span></label>`
      ).join('')}</div>
    </fieldset>
    <section class="sondeo-voto" aria-labelledby="sondeo-pregunta">
      <div class="eyebrow">Voto voluntario</div>
      <h2 id="sondeo-pregunta" tabindex="-1"><label for="sondeo-tarea">¿Cuál quieres ver paso a paso?</label></h2>
      <p id="sondeo-envio">Al pulsar «Enviar voto» se envía tu elección sin tu nombre. Jorge ve solo los totales.</p>
      <div class="sondeo-accion">
        <select id="sondeo-tarea" aria-describedby="sondeo-envio sondeo-respuesta" ${e.bloqueo ? 'disabled' : ''}>
          <option value="">Elige una tarea</option>
          ${tareas.map((t,i) => `<option value="${i}" ${elegida() === String(i) ? 'selected' : ''}>${esc(t)}</option>`).join('')}
        </select>
        ${btn('sondeo-enviar', 'Enviar voto', '', 'primary', e.desactivar ? 'disabled' : '')}
      </div>
      <p id="sondeo-respuesta" role="status" aria-live="polite" class="${e.error ? 'error' : ''}">${esc(e.mensaje)}</p>
    </section>
  </div>`
}

document.addEventListener('change', ev => {
  const el = ev.target
  const panel = el.closest('[data-sondeo]')
  if (!panel) return
  if (el.type === 'checkbox') {
    const casillas = [...panel.querySelectorAll('input[type="checkbox"]')]
    if (el.checked) {
      for (const otra of casillas) {
        if (otra !== el && (otra.value === '5' || el.value === '5')) otra.checked = false
      }
    }
    book.elecciones[uso] = casillas.filter(c => c.checked).map(c => c.value).join(',')
  } else if (el.id === 'sondeo-tarea') {
    book.elecciones[preferencia] = el.value
    aviso = ''
  } else return
  save()
  actualizar()
})

async function votar() {
  if (estado().desactivar) return
  const opcion = Number(elegida())
  const id = sala.sondeoId
  let c
  try {
    c = comprobante() || { sala: id, token: generarToken() }
    // Reservar el mismo token antes del POST: si se pierde la respuesta o se
    // recarga la pestaña, reenviar la elección no suma un voto adicional.
    localStorage.setItem(clave, JSON.stringify({ ...c, pendiente: true }))
  } catch {
    aviso = 'No se envió el voto. Permite el almacenamiento de este navegador para poder reintentar.'
    actualizar()
    return
  }
  const peticion = { sala: id, control: new AbortController() }
  envio = peticion
  aviso = ''
  actualizar()
  const limite = setTimeout(() => peticion.control.abort(), 8000)
  try {
    const res = await fetch('/api/sala?vista=sondeo', {
      method: 'POST', cache: 'no-store', signal: peticion.control.signal,
      headers: { 'Content-Type': 'application/json', 'X-Grupo':grupo },
      body: JSON.stringify({ accion: 'sondeo', opcion, token: c.token })
    })
    const datos = await res.json()
    if (envio !== peticion || sala.sondeoId !== id) return
    if (!res.ok || datos?.ok !== true) {
      aviso = res.status === 409 && /límite/.test(datos?.error || '') ?
        'Se alcanzó el límite de participantes.' : 'No se confirmó tu voto. Conserva tu elección e inténtalo de nuevo.'
      return
    }
    if (comprobante()?.token === c.token) {
      try { localStorage.setItem(clave, JSON.stringify({ sala: id, token: c.token, voto: opcion })) }
      catch { aviso = 'Voto enviado. No pudimos guardar la confirmación en este navegador.' }
    }
    avisar()
  } catch {
    if (envio === peticion && sala.sondeoId === id) aviso = 'No se confirmó tu voto. Revisa la conexión y vuelve a enviarlo.'
  } finally {
    clearTimeout(limite)
    if (envio === peticion) {
      envio = null
      actualizar()
    }
  }
}

document.addEventListener('click', ev => {
  if (ev.target.closest('[data-sondeo] [data-act="sondeo-ir"]')) {
    document.querySelector('.sondeo-voto')?.scrollIntoView({block:'center'})
    const destino = document.querySelector('#sondeo-tarea:enabled') || document.querySelector('#sondeo-pregunta')
    destino?.focus({preventScroll:true})
  }
  if (ev.target.closest('[data-sondeo] [data-act="sondeo-enviar"]')) votar()
})

function olvidar() {
  envio?.control.abort()
  envio = null
  aviso = ''
  actualizar()
}

window.addEventListener('udem:borrado', () => {
  try { localStorage.removeItem(clave) } catch {}
  olvidar()
})
window.addEventListener('storage', ev => {
  if (ev.key === clave || ev.key === null) {
    if (!ev.newValue) olvidar()
    else actualizar()
  }
})
