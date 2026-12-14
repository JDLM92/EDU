import * as blob from '@vercel/blob'
import {servicio} from '../lib/acceso.js'
const principal=servicio(blob)
export default {async fetch(request){
 if(new URL(request.url).searchParams.has('temporal')){
  try{
   const {temporal}=await import('../lib/temporal.js')
   return await temporal(request)
  }catch{
   return Response.json({error:'No se pudo abrir la sala temporal.'},{status:503,headers:{'Cache-Control':'no-store'}})
  }
 }
 return principal.fetch(request)
}}
