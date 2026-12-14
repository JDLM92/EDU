// El archivo privado de esta edición ya incluye la consola y los textos originales.
// Conectar su lector al control de sala al abrirlo evita redistribuir las claves.
// Solo se adapta el módulo de facilitación, nunca las cadenas del guion del mapa.
export function integrarApertura(script) {
  const sustituir = (inicio, fin, nuevo) => {
    const a = script.indexOf(inicio)
    const b = fin ? script.indexOf(fin, a + inicio.length) : a + inicio.length
    if (a < 0 || b < 0 || script.lastIndexOf(inicio) !== a) {
      throw new Error('Revisar compatibilidad de la consola con la apertura')
    }
    script = script.slice(0,a) + nuevo + script.slice(b)
  }
  sustituir('let parte=-1', null, `let parte=-1
const apertura=crearApertura(()=>room,send,mostrarParte)`)
  sustituir("const accion=room.pausa?'pausa':'correo'", ' return `<div class="meta">',
    'const {accion,titulo}=apertura.siguiente()\n')
  sustituir("btn('prev','Regresar','ChevronLeft','outline',room.indice===0?'disabled':'')", null,
    "room.indice===0?apertura.volver:btn('prev','Regresar','ChevronLeft','outline')")
  sustituir('if(room.pausa&&room.transcurrido===0)parte=0', ' }else parte=-1',
    'apertura.conectar()\n')
  sustituir("if(a==='correo')send({accion:'correo'})", null,
    "if(apertura.accion(a,e))return")
  sustituir("${btn('exit','Cerrar acceso privado'", null,
    "${room.bienvenida?'':apertura.volver}${btn('exit','Cerrar acceso privado'")
  sustituir("${room.estados.slice(0,room.maximo+1)", null,
    '${apertura.volver}${room.estados.slice(0,room.maximo+1)')
  sustituir("['ir','correo','reiniciar']", null, "['ir','correo','reiniciar','bienvenida','momento']")
  return "import {crearApertura} from './apertura.js'\n" + script
}
