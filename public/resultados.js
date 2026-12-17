(() => {
  'use strict'
  // El fragmento nunca se envía al servidor. Quítalo antes de cargar los demás recursos.
  let clave = new URLSearchParams(location.hash.slice(1)).get('clave')?.trim() || ''
  if (location.hash) history.replaceState(null, '', location.pathname)
  let respuestas = [], solicitud, preguntas
  const id = nombre => document.getElementById(nombre)
  const zona = 'America/Monterrey'
  const hora = new Intl.DateTimeFormat('es-MX', {dateStyle:'medium', timeStyle:'short', timeZone:zona})
  const marca = new Intl.DateTimeFormat('sv-SE', {year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZone:zona})
  const titulos = {tema:'Tema de interés', formato:'Formato preferido', barrera:'Obstáculo principal', caso:'Decisión para practicar', cambio:'Qué cambiarían del taller'}

  function nodo(tag, texto, clase) {
    const el = document.createElement(tag)
    if (texto !== undefined) el.textContent = texto
    if (clase) el.className = clase
    return el
  }
  function estado(texto, error=false) {
    id('estado').classList.toggle('error', error)
    id('estado').textContent = texto
  }
  function vista(abiertas) {
    id('graficas').hidden = abiertas
    id('comentarios').hidden = !abiertas
    id('resumen').setAttribute('aria-pressed', String(!abiertas))
    id('abiertas').setAttribute('aria-pressed', String(abiertas))
  }
  function grafica([campo, enunciado, opciones]) {
    const listado = nodo('ol'), sinVotos = nodo('ol'), seccion = nodo('section')
    seccion.append(nodo('span',titulos[campo],'rotulo'), nodo('h3',enunciado), listado)
    const cuenta = new Map()
    for (const item of respuestas) cuenta.set(item[campo],(cuenta.get(item[campo]) || 0) + 1)
    const orden = opciones.map(([codigo, nombre]) => [nombre,cuenta.get(codigo) || 0])
    orden.sort((a,b) => b[1]-a[1])
    for (const [nombre, votos] of orden) {
      const fila = nodo('li'), valor = nodo('strong', votos), barra = nodo('div', '', 'metrica')
      const porcentaje = votos * 100 / respuestas.length
      valor.append(nodo('span', ' ' + Math.round(porcentaje) + ' %'))
      barra.style.setProperty('--porcentaje', porcentaje + '%')
      fila.append(nodo('span',nombre), valor, barra)
      ;(votos ? listado : sinVotos).append(fila)
    }
    if (sinVotos.childElementCount) {
      const ver = nodo('details')
      ver.append(nodo('summary', 'Opciones sin votos (' + sinVotos.childElementCount + ')'), sinVotos)
      seccion.append(ver)
    }
    return seccion
  }

  function pintar() {
    const total = respuestas.length
    id('total').textContent = total === 1 ? '1 respuesta' : total + ' respuestas'
    id('hora').textContent = 'Consulta del ' + hora.format(new Date()) + ' · Monterrey'
    id('vacio').hidden = !!total
    id('contenido').hidden = !total
    id('csv').disabled = !total
    id('graficas').replaceChildren()
    const panel = id('comentarios')
    panel.replaceChildren()
    if (!total) return
    for (const pregunta of preguntas) {
      if (Array.isArray(pregunta[2])) id('graficas').append(grafica(pregunta))
    }
    const abiertos = respuestas.filter(r => r.caso || r.cambio)
    panel.append(nodo('p', abiertos.length ? 'Los comentarios más recientes aparecen primero. La numeración coincide con el CSV.' : 'Aún no hay comentarios en las dos preguntas abiertas.'))
    respuestas.forEach((item, indice) => {
      if (!item.caso && !item.cambio) return
      const articulo = nodo('article'), titulo = nodo('h3','Respuesta ' + (indice + 1))
      titulo.append(nodo('time',hora.format(new Date(item.fecha))))
      articulo.append(titulo)
      for (const campo of ['caso','cambio']) {
        if (item[campo]) articulo.append(nodo('span',titulos[campo],'rotulo'),nodo('p',item[campo]))
      }
      panel.append(articulo)
    })
  }
  function celda(dato) {
    let texto = String(dato ?? '').replaceAll('\0','')
    // Presentar como texto el contenido que una hoja podría interpretar como fórmula.
    if (/^[\s\p{Cf}\p{Cc}]*[=+@\-＝＋－＠]|^[\t\r\n]/u.test(texto)) texto = "'" + texto
    return '"' + texto.replaceAll('"','""') + '"'
  }
  function descargar() {
    if (!respuestas.length) return
    const filas = [['Respuesta','Fecha y hora (Monterrey)',...preguntas.map(([,q]) => q)]]
    respuestas.forEach((r, i) => {
      const valores = preguntas.map(([campo,,op]) => Array.isArray(op) ? op.find(([k])=>k===r[campo])?.[1] ?? r[campo] : r[campo])
      filas.push([i+1, marca.format(new Date(r.fecha)), ...valores])
    })
    const texto = '\uFEFF' + filas.map(fila => fila.map(celda).join(',')).join('\r\n') + '\r\n'
    const a = nodo('a')
    const url = URL.createObjectURL(new Blob([texto], {type:'text/csv;charset=utf-8'}))
    a.href = url
    a.download = 'UDEM-encuesta-' + marca.format(new Date()).slice(0,10) + '.csv'
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(()=>URL.revokeObjectURL(url), 30000)
  }
  function mostrar(visible) {
    id('clave').type = visible ? 'text' : 'password'
    id('mostrar').textContent = visible ? 'Ocultar' : 'Mostrar'
  }
  function ocupada(valor) {
    for (const campo of ['entrar','clave','mostrar','actualizar']) id(campo).disabled = valor
    id('csv').disabled = valor || !respuestas.length
  }
  function cerrar() {
    solicitud?.abort()
    solicitud = null
    clave = ''
    respuestas = []
    id('clave').value = ''
    mostrar(false)
    ocupada(false)
    id('acceso').hidden = false
    id('panel').hidden = id('salir').hidden = true
    for (const parte of ['graficas','comentarios','total','hora']) id(parte).replaceChildren()
    vista(false)
    estado('')
  }
  async function cargar() {
    if (solicitud) return
    if (!clave) {
      estado('Escribe tu clave para continuar.', true)
      id('clave').focus()
      return
    }
    const actual = solicitud = new AbortController()
    const inicial = id('panel').hidden
    const timer = setTimeout(()=>actual.abort(), 45000)
    ocupada(true)
    estado('Consultando las respuestas…')
    try {
      const resultado = await fetch('/api/resultados', {
        method:'POST', cache:'no-store', credentials:'omit', redirect:'error',
        headers:{'Authorization':'Bearer ' + clave, 'Content-Type':'application/json'},
        body:'{}', signal:actual.signal
      })
      if (actual !== solicitud) return
      if (resultado.status===401 || resultado.status===403) {
        cerrar()
        estado('Revisa la clave de resultados e inténtalo de nuevo.', true)
        id('clave').focus()
        return
      }
      if (!resultado.ok) throw new Error()
      const datos = await resultado.json()
      if (actual !== solicitud) return
      if (!Array.isArray(datos.respuestas)) throw new Error()
      respuestas = datos.respuestas.sort((a,b) => Date.parse(b.fecha) - Date.parse(a.fecha))
      pintar()
      id('panel').hidden = id('salir').hidden = false
      id('acceso').hidden = true
      id('clave').value = ''
      mostrar(false)
      estado('')
      if (inicial) id('total').focus({preventScroll:true})
    } catch {
      if (actual !== solicitud) return
      if (inicial) {
        id('acceso').hidden = false
        mostrar(false)
        id('clave').value = clave
      }
      estado(inicial ? 'No se pudo abrir el panel. Vuelve a intentarlo en un momento.' : 'No se pudo actualizar. Sigues viendo la última consulta.',true)
    } finally {
      clearTimeout(timer)
      if (actual === solicitud) {
        solicitud = null
        ocupada(false)
      }
    }
  }
  document.addEventListener('DOMContentLoaded', async () => {
    window.addEventListener('pagehide', cerrar)
    try {
      ;({preguntas} = await import('/encuesta-datos.js'))
    } catch {
      estado('Falta cargar el cuestionario. Revisa tu conexión y vuelve a abrir el panel.',true)
      return
    }
    id('mostrar').onclick = () => mostrar(id('clave').type==='password')
    id('acceso').onsubmit = evento => {
      evento.preventDefault()
      clave = id('clave').value.trim()
      cargar()
    }
    id('salir').onclick = () => { cerrar(); id('clave').focus() }
    id('actualizar').onclick = cargar
    id('csv').onclick = descargar
    id('resumen').onclick = () => vista(false)
    id('abiertas').onclick = () => vista(true)
    window.addEventListener('hashchange', () => {
      const nueva = new URLSearchParams(location.hash.slice(1)).get('clave')?.trim()
      history.replaceState(null,'',location.pathname)
      if (!nueva) return
      cerrar()
      clave=nueva
      cargar()
    })
    if (clave) cargar()
    else id('acceso').hidden = false
  })
})()
