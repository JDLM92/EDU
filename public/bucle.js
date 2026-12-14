// Un solo borrador en la copia editable. El apunte escrito cambia al incorporarlo.
import {book,save} from './bitacora.js'
import {toast} from './base.js'

const clave = 'trazo-B2.bucle'
function leerBorrador() {
  const datos = book.borradores[clave]
  if (!datos) return
  try {
    const t = JSON.parse(datos)
    if (![3,4].includes(t.n) || typeof t.origen!=='string' || !Array.isArray(t.filas) || t.filas.length!==4) return
    if (t.filas.every(f=>typeof f.nombre==='string' && ['+','−'].includes(f.signo) &&
        typeof f.demora==='boolean' && typeof f.duda==='boolean')) return t
  } catch { /* Una copia anterior o incompleta puede conservar solo el apunte. */ }
}

// Si la copia se actualiza en otra pestaña, dejar que la bitácora la valide primero.
for (const evento of ['storage','pageshow']) {
  window.addEventListener(evento,()=>queueMicrotask(()=>{
    document.querySelector('.trazo-abrir')?.dispatchEvent(new Event('actualizar-bucle'))
  }))
}

export function iniciarBucle() {
  const resp = document.querySelector('#resp[data-key="B2.bucle"]')
  const editor = resp?.closest('.editor')
  if (!editor || editor.querySelector('.trazo-abrir')) return

  const abrir = document.createElement('button')
  abrir.type = 'button'
  abrir.className = 'outline small trazo-abrir'
  abrir.textContent = 'Trazar mi bucle'
  abrir.setAttribute('aria-expanded', 'false')
  abrir.style.marginTop = '12px'
  const aviso = document.createElement('div')
  aviso.className = 'trazo-estado'
  aviso.setAttribute('role','status')
  aviso.style.cssText = 'margin-top:8px;font-size:14px;overflow-wrap:anywhere'
  editor.append(abrir,aviso)
  let panel
  let ultimo = book.borradores[clave]
  function mostrarEstado() {
    ultimo = book.borradores[clave]
    const pendiente = Boolean(leerBorrador())
    aviso.hidden = !pendiente
    const texto = pendiente ? 'Dibujo pendiente. Puedes retomarlo aquí o en la copia editable. Incorpóralo para incluirlo en tu apunte.' : ''
    if (aviso.textContent!==texto) aviso.textContent = texto
    abrir.setAttribute('aria-expanded', String(Boolean(panel)))
    abrir.textContent = panel ? 'Ocultar mi bucle' : pendiente ? 'Retomar mi bucle' : 'Trazar mi bucle'
  }
  function cerrar() {
    panel?.remove()
    panel = null
    abrir.removeAttribute('aria-controls')
    mostrarEstado()
  }
  function mostrar() {
    panel = crearPanel(resp, mostrarEstado, () => {
      cerrar()
      resp.focus()
    })
    aviso.after(panel)
    abrir.setAttribute('aria-controls', panel.id)
    mostrarEstado()
  }
  abrir.addEventListener('click', () => panel ? cerrar() : mostrar())
  abrir.addEventListener('actualizar-bucle',()=>{
    if (ultimo === book.borradores[clave]) return
    const abierto = Boolean(panel)
    cerrar()
    if (abierto) mostrar()
  })
  mostrarEstado()
}

function leerTrazo(texto) {
  const linea = texto.split('\n').reverse().find(l => l.startsWith('Bucle · '))
  if (!linea) return
  const partes = linea.slice('Bucle · '.length).split(/ → \(([+−](?:, con demora)?(?:, por verificar)?)\) /)
  const n = (partes.length - 1) / 2
  if (![3,4].includes(n) || partes[0] !== partes.at(-1)) return
  return {linea, n, partes}
}

function crearPanel(resp, mostrarEstado, terminar) {
  const borrador = leerBorrador()
  const previo = leerTrazo(resp.value)
  const origen = borrador?.origen ?? previo?.linea ?? ''
  const panel = document.createElement('section')
  panel.id = 'trazo-panel'
  panel.className = 'trazo-panel'
  panel.setAttribute('aria-label', 'Diagrama editable del bucle')
  panel.innerHTML = `
    <style>
    .trazo-panel{margin-top:14px;min-width:0;color:var(--ink,#192b26);font-size:15px;line-height:1.45;overflow-wrap:anywhere}
    .trazo-panel svg{display:block;width:100%;max-width:345px;margin:4px auto}
    .trazo-panel .trazo-paso{border-top:1px solid #c2cabc;padding:11px 0}
    .trazo-panel .trazo-linea{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap}
    .editor .trazo-panel label{display:flex;align-items:center;gap:6px;font-size:14px;margin:0;min-width:0}
    .trazo-panel input[type=text],.trazo-panel select{font:inherit;min-width:0;padding:8px;border-radius:7px;box-sizing:border-box}
    .trazo-panel input[type=text]{flex:1;width:0;font-size:16px}
    .trazo-panel select{width:auto;min-height:36px;padding:5px 7px}
    .trazo-panel input[type=checkbox]{margin:0;width:18px;height:18px;accent-color:#234c3b;flex:none}
    .trazo-panel .trazo-signos{margin-top:7px;gap:4px 12px}
    .trazo-panel .trazo-signos label{cursor:pointer;min-height:34px}
    .trazo-panel .trazo-num{display:grid;place-items:center;flex:none;width:27px;height:27px;border-radius:50%;background:#214739;color:white}
    .trazo-panel .trazo-nota{font-size:14px;line-height:1.5;margin:9px 0}
    .trazo-panel .trazo-texto{padding:10px;border-radius:8px;background:#fffdf6;margin:5px 0 10px}
    .trazo-panel button{width:100%;white-space:normal}
    @media print{.trazo-panel,.trazo-abrir{display:none}}
    </style>
    <label>Variables en el bucle <select class="trazo-cantidad"><option>3</option><option>4</option></select></label>
    <div class="trazo-nota">Si una variable sube, marca + si la siguiente sube y − si baja. Mantén lo demás igual. La última flecha vuelve al inicio.</div>
    <svg viewBox="0 0 290 210" aria-hidden="true"></svg>
    <div class="trazo-nota">Ⅱ indica una demora. El signo ? señala una relación por verificar.</div>
    <div class="trazo-pasos"></div>
    <div class="trazo-texto"></div>
    <div class="trazo-nota">Al incorporar, el recorrido se añade a tu apunte sin borrar el texto libre.</div>
    <button type="button" class="primary small">Incorporar a mi apunte</button>`
  const cantidad = panel.querySelector('.trazo-cantidad')
  const lienzo = panel.querySelector('svg')
  const vista = panel.querySelector('.trazo-texto')
  cantidad.value = String(borrador?.n || previo?.n || 3)
  const filas = Array.from({length:4}, (_, i) => {
    const fila = document.createElement('div')
    fila.className = 'trazo-paso'
    fila.innerHTML = `
      <label><span class="trazo-num">${i+1}</span><input type="text" autocomplete="off" required placeholder="Variable ${i+1}" aria-label="Variable ${i+1}"></label>
      <div class="trazo-linea trazo-signos">
        <label><span></span><select><option value="+">+</option><option value="−">−</option></select></label>
        <label><input type="checkbox">Demora</label>
        <label><input type="checkbox">Por verificar</label>
      </div>`
    panel.querySelector('.trazo-pasos').append(fila)
    const [campo, demora, duda] = fila.querySelectorAll('input')
    const signo = fila.querySelector('select')
    if (borrador) {
      const f = borrador.filas[i]
      campo.value = f.nombre
      signo.value = f.signo
      demora.checked = f.demora
      duda.checked = f.duda
    } else if (previo && i < previo.n) {
      campo.value = previo.partes[2*i]
      const marcas = previo.partes[2*i+1]
      signo.value = marcas[0]
      demora.checked = marcas.includes('demora')
      duda.checked = marcas.includes('verificar')
    }
    campo.oninput = () => campo.setCustomValidity('')
    return {fila, campo, demora, duda, signo}
  })

  function dibujar() {
    const n = Number(cantidad.value)
    filas[3].fila.hidden = n === 3
    const puntos = n === 3 ? [[145,28],[236,181],[54,181]] : [[54,28],[236,28],[236,181],[54,181]]
    const cadena = []
    let svg = ''
    for (let i = 0; i < n; i++) {
      const {fila, campo, demora, duda, signo} = filas[i]
      const j = (i+1)%n
      const etiqueta = 'de la variable ' + (i+1) + ' a la ' + (j+1)
      fila.querySelector('.trazo-signos span').textContent = (i+1)+' → '+(j+1)
      signo.setAttribute('aria-label','Signo '+etiqueta)
      demora.setAttribute('aria-label','Demora '+etiqueta)
      duda.setAttribute('aria-label','Por verificar '+etiqueta)
      const marcas = [signo.value]
      if (demora.checked) marcas.push('con demora')
      if (duda.checked) marcas.push('por verificar')
      cadena.push(campo.value.trim() || 'Variable '+(i+1), ' → ('+marcas.join(', ')+') ')
      const [x,y] = puntos[i], [a,b] = puntos[j]
      const mitadX = (x+a)/2, mitadY = (y+b)/2
      const distancia = Math.hypot(a-x,b-y)
      const borde = y === b ? 50 : n === 3 ? 30 : 26
      const largo = distancia - borde*2
      const angulo = Math.atan2(b-y,a-x)*180/Math.PI
      const marca = signo.value + (demora.checked?' Ⅱ':'') + (duda.checked?' ?':'')
      svg += `<g transform="translate(${x} ${y}) rotate(${angulo}) translate(${borde} 0)" fill="#214739">
        <path d="M0 0 H${largo-3}" stroke="#214739" stroke-width="2.5"/>
        <path d="M${largo} 0 l-10 -6 v12 Z"/></g>
        <rect x="${mitadX-24}" y="${mitadY-12}" width="48" height="24" rx="9" fill="#ffedb8"/>
        <text x="${mitadX}" y="${mitadY+6}" font-size="18">${marca}</text>
        <rect x="${x-49}" y="${y-23}" width="98" height="46" rx="11" fill="#214739"/>
        <text x="${x}" y="${y-4}" fill="white" font-size="15">${i+1}</text>
        <text class="trazo-nombre" x="${x}" y="${y+14}" fill="white" font-size="14"></text>`
    }
    lienzo.innerHTML = '<g fill="#192b26" font-weight="650" text-anchor="middle">'+svg+'</g>'
    lienzo.querySelectorAll('.trazo-nombre').forEach((texto,i) => {
      const nombre = Array.from(cadena[2*i])
      texto.textContent = nombre.length > 10 ? nombre.slice(0,9).join('')+'…' : nombre.join('')
      if (texto.getComputedTextLength()>89) {
        texto.setAttribute('lengthAdjust','spacingAndGlyphs')
        texto.setAttribute('textLength','89')
      }
    })
    vista.textContent = 'Bucle · '+cadena.join('')+cadena[0]
  }

  panel.addEventListener('input',()=>{
    dibujar()
    book.borradores[clave] = JSON.stringify({
      n:Number(cantidad.value), origen,
      filas:filas.map(({campo,signo,demora,duda})=>({
        nombre:campo.value, signo:signo.value, demora:demora.checked, duda:duda.checked
      }))
    })
    save()
    mostrarEstado()
  })
  dibujar()
  panel.querySelector('button').onclick = () => {
    for (const {campo} of filas.slice(0,Number(cantidad.value))) {
      if (!campo.value.trim()) {
        campo.setCustomValidity('Escribe una variable para cerrar el bucle.')
        campo.reportValidity()
        return
      }
    }
    dibujar()
    const lineas = resp.value.split('\n')
    const i = origen ? lineas.lastIndexOf(origen) : -1
    if (i >= 0) {
      lineas[i] = vista.textContent
      resp.value = lineas.join('\n')
    } else if (!lineas.includes(vista.textContent)) {
      resp.value += (resp.value && !resp.value.endsWith('\n') ? '\n' : '') + vista.textContent
      if (origen) toast('Se conservó el texto que modificaste y se añadió el nuevo dibujo.')
    }
    delete book.borradores[clave]
    resp.dispatchEvent(new Event('input', {bubbles:true}))
    terminar()
  }
  return panel
}
