// Cuatro ilustraciones de la lámina liberada. No toman datos del dispositivo.
// Las posiciones de reposo funcionan sin animación y al imprimir.
const tinta='#102f2c', pino='#22584f', jade='#529686', menta='#a7c8b7',
      sol='#ffbe36', maiz='#ffdd84', fuego='#ed633e', rojo='#b93e21', papel='#f7f2e5'
const serie=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const disco=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const forma=(d,c)=>`<path d="${d}" fill="${c}"/>`
const linea=(d,c,w=3,extra='')=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" ${extra}/>`
const en=(x,y,arte)=>`<g transform="translate(${x} ${y})">${arte}</g>`
const motivo=(n,arte)=>`<g class="il-${n}">${arte}</g>`
const placa=(arte)=>`<svg aria-hidden="true" focusable="false" viewBox="0 0 640 640" xmlns="http://www.w3.org/2000/svg">${arte}</svg>`
function brillos(x,y,c,r){
 return en(x,y,serie(8,i=>linea(`M0 -${r+8}v-${i%2?11:20}`,c,5,`transform="rotate(${i*45})"`)))
}

// Trayecto. Los edificios y los radios se desplazan en la misma proporción
// que la bicicleta. El puesto de entrega queda a la vista al final de la ruta.
function bici(){
 const rueda=disco(0,0,54,tinta)+disco(0,0,47,papel)+
  motivo('radios',serie(6,i=>linea('M0 -47V47',jade,2,`transform="rotate(${i*30})"`))+
   linea('M0 -42a42 42 0 0 1 25 8',tinta,3))+disco(0,0,6,tinta)
 return en(315,456,
  `<ellipse cx="10" cy="54" rx="167" ry="8" fill="${menta}"/>`+
  // Pierna del lado opuesto.
  linea('M-8 -89L35 -51L31 -7',pino,21)+linea('M27 -9l22 3',tinta,11)+
  en(-77,0,rueda)+en(89,0,rueda)+
  linea('M89 0L53 -116H76M-7 0L-31 -91M-46 -91H-18',tinta,8)+
  linea('M-77 0L-23 -62L63 -80L-7 0ZM-8 0L-28 -77',fuego,7)+
  linea('M-126 -63H-43L-77 0L-115 -63',tinta,5)+
  disco(-7,0,13,tinta)+linea('M28 -9L-40 10',pino,5)+
  // Caja, cinta y etiqueta.
  motivo('carga',rect(-119,-127,67,61,fuego)+rect(-119,-127,40,61,rojo)+
    rect(-105,-127,13,28,maiz)+rect(-79,-119,27,13,papel)+
    linea('M-74 -116h17M-74 -111h9',tinta,2)+rect(-74,-78,17,7,rojo))+
  // Ciclista. Casco de dos tintas y postura de avance.
  forma('M8 -114L-34 -114Q-45 -87 -25 -83L3 -77L-34 -50L-48 -4L-30 0L-14 -37L24 -67Q34 -80 8 -114Z',tinta)+
  forma('M-47 -7L-28 -4L-9 4L-10 10H-49Z',pino)+
  forma('M-38 -108Q-31 -160 13 -171Q37 -171 39 -146L10 -97Z',pino)+
  forma('M-38 -108Q-31 -160 13 -171Q-12 -149 -12 -102Z',jade)+
  linea('M27 -150L36 -121L70 -116',rojo,14)+linea('M24 -159L32 -133',jade,21)+
  forma('M23 -168L31 -195H56L59 -180L65 -174H58L54 -162L42 -163L37 -152Z',rojo)+
  forma('M21 -176Q11 -211 42 -211Q64 -211 64 -190L31 -186L32 -169Z',tinta)+
  forma('M14 -189Q13 -216 41 -219Q54 -220 65 -198L77 -194L14 -184Z',fuego)+
  linea('M22 -201L42 -206',papel,4)+disco(49,-182,2.3,tinta))
}

function barrio(){
 const fondo=disco(400,173,119,papel)+
  linea('M-180 90H155 M61 102H233 M506 164H860 M388 175H677 M-170 210H140',papel,5)+
  serie(3,i=>en(147+i*48,157-i%2*29,forma('M-21 -9Q-9 -9 0 0Q8 -13 27 -14Q15 -12 0 6Q-8 -5 -21 -9',tinta)))+
  forma('M-420 400L-11 128 48 190 99 171 178 234 215 198 236 211 273 151 308 198 356 201 421 131 446 186 466 176 531 224 628 183 819 219 1080 295V680H-420Z',jade)+
  forma('M-420 337L5 209 157 264 208 253 352 300 418 231 471 224 624 273 830 186 1030 324V681H-420Z',pino)
 const ciudad=serie(17,i=>en(i*110-923,247+(i*41%103),
   rect(0,0,105,305,[tinta,pino,jade][i%3])+rect(0,0,29,305,pino)+
   rect(0,-5,105,6,tinta)+serie(8,j=>rect(40+j%2*30,14+Math.floor(j/2)*32,19,19,[menta,maiz,pino][(i+j*j)%3]))))
 const destino=rect(406,248,413,216,papel)+rect(398,240,424,13,rojo)+rect(406,253,413,17,maiz)+
  rect(457,326,129,138,tinta)+rect(466,332,111,132,pino)+
  forma('M466 334H568L466 434Z',jade)+linea('M561 396v25',maiz,6)+
  serie(12,i=>en(398+i*30,285,forma('M0 0h30l-9 33a15 15 0 0 1 -30 0Z',i%2?fuego:papel)))+
  rect(420,449,26,19,rojo)+forma('M432 450Q394 441 404 424Q422 416 432 450Q406 381 431 383Q448 388 435 434Q454 407 459 423Q463 435 432 450Z',pino)+
  en(520,168,forma('M-38 0A38 38 0 1 1 38 0Q38 21 0 64Q-38 21 -38 0Z',tinta)+
   disco(0,0,21,sol)+motivo('entrega',disco(0,0,37,tinta)+linea('M-19 -2L-4 13L20 -14',papel,8)+brillos(0,0,tinta,42)))
 const calzada=rect(-940,465,2000,14,jade)+rect(-940,479,2000,14,pino)+
  rect(-940,493,2000,71,papel)+rect(-940,564,2000,530,tinta)+
  serie(17,i=>rect(i*126-972,532,61,7,sol))+
  serie(25,i=>linea(`M${i*94-900} 579l-24 19h66`,pino,4))
 return fondo+motivo('calle',ciudad+destino+calzada)+motivo('ciclista',bici())
}

// Del plano sobre papel al inventario. Solo se dibujan cantidades que la
// lámina ha hecho públicas. El boceto funciona también con cifras ocultas.
function paquete(){
 return forma('M0 -45L42 -23V23L0 45L-42 23V-23Z',sol)+
   forma('M0 0L42 -23V23L0 45Z',fuego)+forma('M0 -45L42 -23L0 0L-42 -23Z',maiz)+
   forma('M-27 -31L-16 -37L26 -15V10L15 16V-9Z',rojo)+
   forma('M-35 -6L-13 6V24L-35 12Z',papel)+linea('M-31 3L-17 10M-31 8L-23 12',pino,2)
}
function inventario(detalle){
 const [hay,pedidos]=detalle.match(/\d+/g)?.map(Number)||[]
 const cuadricula=serie(37,i=>linea(`M${(i-10)*40} -400v1500M-400 ${(i-10)*40}h1500`,'#8ebdad',1.8))
 const trazo=rect(32,111,576,412,papel,15)+linea('M39 111L609 109L604 521L34 527L30 105 M34 171L612 174 M70 206L253 207 M64 472L359 473',pino,4)+
  serie(3,i=>disco(63+i*24,142,6,pino))+
  serie(10,i=>en(104+108*(i%5),283+117*Math.floor(i/5),
    linea('M-36 -36L39 -39L36 34L-33 37L-39 -38 M-28 -23L21 -24 M-24 -11L0 -12',pino,3)))+
  linea('M281 168L459 65H577M539 528L478 581H238 M374 465l7 7 18 -18',rojo,4)
 const plano=`<g transform="rotate(-6 320 320)">${trazo}</g>`
 if(!(pedidos===10&&hay>=0&&hay<=pedidos))return cuadricula+plano
 const faltante=linea('M0 -45L42 -23V23L0 45L-42 23V-23Z',rojo,4,'stroke-dasharray="6 6"')+
  linea('M-12 -12L12 12M-12 12L12 -12',rojo,7)
 const app=rect(42,124,576,412,pino,15)+rect(32,111,576,412,tinta,15)+rect(37,115,566,403,papel,12)+
  rect(37,115,566,57,tinta)+serie(3,i=>disco(65+i*26,143,7,[fuego,sol,menta][i]))+
  serie(pedidos,i=>rect(62+i*52,202,47,12,i<hay?pino:fuego))+
  serie(pedidos,i=>en(104+108*(i%5),286+116*Math.floor(i/5),i<hay?paquete():faltante))+
  rect(62,476,201,9,menta)+rect(471,476,107,9,fuego)
 const cursor=forma('M0 0L21 71L32 51L56 81L70 71L46 39H74Z',tinta)+
  linea('M0 0L21 71L32 51L56 81L70 71L46 39H74Z',papel,4)
 return cuadricula+motivo('papel',plano)+motivo('panel',app)+en(499,445,motivo('puntero',cursor))
}

// Pluma y libreta fuera del recuadro. El movimiento es una ilustración
// dibujada, sin cámara, sin captura de trazos y sin análisis del usuario.
function pluma(){
 const mesa=rect(-410,66,1500,330,jade)+
   forma('M-380 393L473 61H1110V393Z',pino)+
   linea('M-420 359L370 66M-330 366L449 69',menta,6)
 const cuerpo=rect(-21,-33,42,339,sol,10)+rect(-21,-13,42,10,tinta)+
   rect(-10,-10,7,307,maiz)+rect(9,-10,12,303,fuego)+
   rect(-21,74,42,9,maiz)+rect(-21,83,42,9,tinta)+
   linea('M16 1H31V62Q31 72 16 69',tinta,7)
 const mano=forma('M785 406L615 282Q565 219 496 222L365 206Q301 202 333 254L422 289L317 391H785Z',fuego)+
  forma('M336 249Q311 210 367 214L388 218L386 258Z',maiz)+
  forma('M640 393L478 250Q479 314 423 323L437 398Z',rojo)
 const dedos=forma('M307 294Q274 288 261 328L251 398H615L513 312Q484 272 433 286L375 309Z',fuego)+
  forma('M275 308Q306 284 346 308L334 344Q264 360 275 308Z',maiz)
 const pagina=forma('M60 397H548L685 554H138Z',pino)+
  serie(5,i=>linea(`M${160+i*10} ${420+23*i}h360`,jade,3))+
  linea('M23 412H598 M32 438L124 568H662',pino,5)
 const limite=linea('M0 394H640',papel,4,'stroke-dasharray="13 9"')+
  linea('M84 147V108H124 M511 108H551V147 M84 317V356H124 M511 356H551V317',papel,8)+
  rect(278,35,84,11,jade,6)+
  en(320,470,rect(-41,-10,82,62,sol,10)+
   linea('M-22 -9V-26a22 22 0 0 1 44 0V-9',sol,10)+disco(0,14,8,tinta)+rect(-4,13,8,22,tinta))
 return mesa+motivo('mano',mano+en(224,129,motivo('pluma',`<g transform="rotate(-34)">${cuerpo}</g>`))+dedos)+
  rect(-460,395,1500,520,tinta)+pagina+limite
}

// Un mismo estímulo pasa a los tres formatos. Las notas son trazos
// abstractos y las miniaturas se sirven desde los recursos locales.
function taller(){
 const hotel=(x,y,w,h)=>`<image x="${x}" y="${y}" width="${w}" height="${h}" href="/tinta/hotel.svg" preserveAspectRatio="xMidYMid slice"/>`
 const marca=disco(0,0,14,sol)+rect(-18,-3,36,12,papel)+
  linea('M-15 0H15M-10 6H10M-5 12H5',tinta,3)+serie(7,i=>linea('M0 -17V-23',tinta,3,`transform="rotate(${30*i-90})"`))
 const marco=rect(94,72,461,282,tinta,15)+rect(105,84,439,258,papel,7)
 const laptop=rect(40,327,343,212,tinta,12)+rect(50,337,323,192,papel,5)+
  rect(16,537,392,14,pino,6)+rect(164,537,95,7,menta,3)
 const telefono=rect(446,267,143,292,tinta,20)+rect(452,277,131,272,papel,14)+
  rect(493,272,49,12,tinta,6)+rect(494,533,45,5,tinta,2)
 const documento=en(154,139,marca)+rect(130,181,187,8,tinta)+rect(130,201,140,8,tinta)+rect(130,238,155,6,jade)+
  rect(130,255,180,6,jade)+rect(130,272,148,6,jade)+hotel(340,95,193,234)
 const movil=rect(466,300,103,10,tinta)+rect(466,325,91,6,pino)+rect(466,341,71,6,pino)+
  hotel(466,370,103,129)
 const consola=rect(64,356,69,14,sol,6)+rect(64,389,147,8,tinta)+
  serie(5,i=>rect(64,415+i*19,i%2?133:151,6,jade))+
  rect(240,386,118,121,tinta,3)+rect(247,397,53,58,papel)+hotel(300,397,50,58)+
  rect(247,469,98,6,menta)+rect(247,482,76,6,menta)+
  en(161,360,motivo('inicio',disco(0,0,14,pino)+forma('M-4 -7L7 0L-4 7Z',papel)))
 return disco(333,320,250,maiz)+brillos(60,214,tinta,11)+brillos(592,151,pino,6)+
  marco+motivo('proy',documento)+laptop+consola+telefono+motivo('movil',movil)
}

export function demostracion(tipo,detalle){
 switch(tipo){
  case 'demo-juego': return {tono:'reparto tinta',arte:placa(barrio())}
  case 'demo-boceto': return {tono:'boceto',arte:placa(inventario(detalle))}
  case 'demo-pluma': return {tono:'escritura menta',arte:placa(pluma())}
  case 'demo-taller': return {tono:'ventanas',arte:placa(taller())}
 }
}
