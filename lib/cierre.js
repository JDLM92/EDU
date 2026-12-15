// La posición persistida conserva la numeración V7. Solo la vista y los
// movimientos del recorrido elegido usan la lista abreviada.
import {leerCierre,compatible} from './materialCierre.js'
const conservar=new Set([100,102,103,104,106,107,108,119,120,121,135])
export function conCierre(base,mapa,env,construir,exigir){
 const boton="${room.cierre?'<span class=\"badge\">Cierre corto · 13:00</span>':room.indice>=97&&room.indice<140?btn('cierre','Usar cierre corto','ListChecks','primary small'):''}"
 if(env.CLAVE_JORGE){
  base.script=base.script.replace('<div class="dock">','<div class="dock">'+boton)
    .replace("if(a==='next'||a==='prev')",`if(a==='cierre'){
   const archivo=document.createElement('input')
   archivo.type='file'
   archivo.accept='.json,application/json'
   const version=room.version
   archivo.onchange=async()=>{
    const f=archivo.files[0]
    if(!f)return
    if(f.size>15000||f.size<9500)return toast('Elige Jorge_Cierre_75_min.json.')
    try{await send({accion:'cierre',version,material:await f.text()})}
    catch{toast('Revisa el archivo de cierre.')}
   }
   archivo.click()
   return
  }
  if(a==='next'||a==='prev')`)
 }
 let cache
 function ruta(corte,material){
  if(cache?.corte===corte)return cache
  const indices=mapa.map((_,i)=>i).filter(i=>i<=corte||i<100||i>=140||conservar.has(i+1))
  const breves=leerCierre(env,material)
  const pasos=indices.map(i=>{
   const data=breves[i+1]
   if(!data)return mapa[i]
   const {privada,...comun}=data
   return {...mapa[i],...comun,privada:privada?{...mapa[i].privada,...privada}:{}}
  })
  const corto=construir(pasos)
  const reducir=s=>({...s,indice:indices.indexOf(s.indice),maximo:indices.indexOf(s.maximo)})
  cache={corte,corto,reducir,indices}
  return cache
 }
 return {...base,
  cuerpo(v,s){
   if(!Number.isInteger(s.corte))return base.cuerpo(v,s)
   const {corto,reducir}=ruta(s.corte,s.materialCierre)
   return corto.cuerpo(v,reducir(s))
  },
  ejecutar(o,s){
   if(o.accion==='cierre'){
    if(s.corte!=null||s.version!==o.version||s.indice!==o.desde||s.indice<97||s.indice>=140||s.bienvenida)
     exigir(false,'Revisa el paso actual.',409)
    exigir(compatible(o.material),'Selecciona Jorge_Cierre_75_min.json.',400)
    ruta(s.maximo,o.material)
    return {...s,corte:s.maximo,materialCierre:o.material}
   }
   if(!Number.isInteger(s.corte))return base.ejecutar(o,s)
   if(o.accion==='reiniciar'){
    const {corte,materialCierre,...limpia}=s
    return base.ejecutar({...o,desde:o.desde===undefined?undefined:ruta(corte,s.materialCierre).indices[o.desde]??-1},limpia)
   }
   const {corto,indices,reducir}=ruta(s.corte,s.materialCierre)
   const antes=reducir(s),d=corto.ejecutar(o,antes)
   if(d===antes)return s
   return {...d,indice:indices[d.indice],maximo:indices[d.maximo]}
  }
 }
}
