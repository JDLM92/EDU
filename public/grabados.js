// Estampas geométricas en tinta plana. Sin cifras, pistas ni fuentes externas.
const serie=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const rueda=(n,r,l,w,c,a=360)=>serie(n,i=>'<rect x="'+(300-w/2)+'" y="'+(300-r-l)+'" width="'+w+'" height="'+l+'" transform="rotate('+(i*a/n)+' 300 300)" fill="'+c+'"/>')
const disco=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
const tinta='#102f2c',mar='#22584f',jade='#529686',nube='#a7c8b7',sol='var(--oro,#ffbe36)',fuego='#ed633e',hoja='#f7f2e5'
const linea=(d,c,w,extra='')=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" '+extra+'/>'
const perfil=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
const arco=(x,y,r,c,w,ang=0)=>linea('M '+(x-r)+' '+y+' a '+r+' '+r+' 0 0 1 '+2*r+' 0',c,w,'transform="rotate('+ang+' '+x+' '+y+')"')
const pictos={
 amanecer:()=>rueda(32,164,114,10,sol,180)+rueda(32,164,114,10,sol,-180)+disco(300,300,145,sol)+perfil('M0 301H600V600H0Z','var(--fondo)')+serie(8,i=>linea('M'+(30+24*i)+' '+(309+i*26)+'h'+(540-48*i),i<3?sol:jade,16-i)),
 horizonte:()=>disco(300,295,248,sol)+serie(20,i=>linea('M0 '+(295+14*i)+'l600 0','var(--fondo)',3+i*.67))+perfil('M36 413L278 276l140 129 132-84 50 174-520 20Z','var(--fondo)')+serie(7,i=>linea('M'+(35+34*i)+' '+(380+21*i)+'h'+(530-68*i),'var(--trazo)',13-i)),
 decision:()=>linea('M5 509H136 Q275 509 275 359 V276 Q275 129 414 129H514',jade,57)+linea('M5 509H133 Q275 509 275 375 V360 Q275 330 318 330H500',sol,58)+linea('M5 509H516','var(--trazo)',57)+[129,330,509].map((y,i)=>perfil('M461 '+(y-79)+'l122 79 -122 79Z',[jade,sol,'var(--trazo)'][i])).join(''),
 cruz:()=>disco(285,290,247,jade)+disco(285,290,181,'var(--fondo)')+disco(285,290,115,sol)+linea('M285 9V571M5 290H566','var(--trazo)',6)+disco(285,290,24,'var(--trazo)')+linea('M304 272L535 41','var(--trazo)',20)+perfil('M413 77L486 4H578V96L505 169L511 72Z','var(--trazo)'),
 eco:()=>serie(10,i=>arco(167+i*29,300,260-i*6,[jade,sol,'var(--trazo)'][Math.floor(i/4)],13,90))+disco(131,300,69,fuego),
 bucle:()=>disco(300,300,76,sol)+arco(300,300,207,'var(--trazo)',78,-19)+arco(300,300,207,jade,161-83,161)+perfil('M387 237l124 85 74-131Z',fuego)+perfil('M215 364L82 283 22 422Z',sol),
 idea:()=>rueda(27,102,177,19,'var(--trazo)')+disco(300,300,112,sol)+disco(300,300,49,fuego),
 lente:()=>disco(248,246,225,'var(--trazo)')+disco(248,246,188,'var(--fondo)')+linea('M394 393L556 555','var(--trazo)',86)+disco(248,246,122,sol)+serie(9,i=>linea('M80 '+(196+22*i)+'h320','var(--trazo)',6)),
 puente:()=>serie(8,i=>arco(300,391,268-32*i,i<4?'var(--trazo)':jade,18))+disco(300,394,47,sol)+linea('M16 450H584','var(--trazo)',9)+linea('M16 493H584','var(--trazo)',9),
 cruce:()=>disco(217,300,200,jade)+disco(382,300,200,sol)+perfil('M300 118A200 200 0 0 0 300 482A200 200 0 0 0 300 118',tinta)+serie(7,i=>linea('M'+(275+i*9)+' 205v190',hoja,4)),
 ondas:()=>serie(28,i=>linea('M'+(35+i*19)+' 300v'+(40+Math.sin(i*.34)**2*155+i*2.7)+'m0 0V'+(300-40-Math.sin(i*.34)**2*155-i*2.7),i===13?fuego:i<13?jade:'var(--trazo)',12)),
 pluma:()=>serie(6,i=>linea('M25 '+(265+i*57)+'h'+(195+62*i),jade,9))+perfil('M99 475l55-153L452 24l98 99-297 297Z',sol)+perfil('M99 475l55-153 99 98Z','var(--trazo)')+perfil('M196 364L490 63l37 36-298 299Z',fuego)+perfil('M91 485l31-69 38 39Z',fuego),
 capas:()=>serie(4,i=>perfil('M300 '+(300-87*i)+'l285 136-285 135-285-135Z',[jade,'var(--trazo)',fuego,sol][i])),
 voz:()=>disco(306,280,230,sol)+perfil('M318 413l-167 161 39-176Z',sol)+serie(15,i=>{let h=30+Math.sin(.45*i)**2*90*(i<8?1:.55);return linea('M'+(122+i*26)+' '+(280-h)+'v'+2*h,tinta,16)}),
 // Una familia de cuatro grabados para los cambios de regla en 2029.
 crecimiento:()=>disco(211,204,161,sol)+serie(7,i=>perfil('M'+(52+i*74)+' 540v-'+(92+i*57)+'h56v'+(92+i*57)+'Z',i<4?jade:'var(--trazo)')),
 colapso:()=>disco(408,393,156,sol)+serie(7,i=>perfil('M'+(52+i*74)+' 540v-'+(463-i*69)+'h56v'+(463-i*69)+'Z',i<4?'var(--trazo)':fuego)),
 disciplina:()=>serie(6,i=>linea('M51 '+(72+90*i)+'h498','var(--trazo)',19))+disco(300,300,187,sol)+linea('M190 298l73 80 143-167',tinta,39),
 transformacion:()=>serie(3,i=>serie(3,j=>{let x=116+i*183,y=116+j*183;return i===j?perfil('M'+(x-87)+' '+y+'l87-87 87 87-87 87Z',sol):disco(x,y,77,(i+j)%2?jade:'var(--trazo)')})),
 ensayo1:()=>disco(300,300,244,sol)+serie(5,i=>linea('M108 '+(211+42*i)+'h387',tinta,13)),
 ensayo2:()=>disco(199,300,177,jade)+disco(399,300,177,sol)+linea('M300 67V533','var(--trazo)',15),
 ensayo3:()=>serie(3,i=>disco(300+155*Math.sin(2*i*Math.PI/3),300-155*Math.cos(2*i*Math.PI/3),128,[fuego,sol,jade][i]))
}
export function grabado(nombre){
 return '<svg class="figura" viewBox="0 0 600 600" aria-hidden="true" focusable="false">'+pictos[nombre]()+'</svg>'
}
export const sello='<svg aria-hidden="true" viewBox="0 0 70 43"><path d="M1 26H69M8 34H62M20 42H50" stroke="currentColor" stroke-width="3.7"/><path d="M15 24a20 20 0 0 1 40 0Z" fill="var(--sello)"/></svg>'
export const sobre='<svg aria-hidden="true" viewBox="0 0 76 52"><path d="M1 2H75V50H1Z" fill="var(--sello)"/><path d="M1 2 38 29 75 2" fill="none" stroke="currentColor" stroke-width="4"/></svg>'

// Cada verbo del recorrido tiene su propia marca geométrica.
export function operacion(i){
 const piezas=[
  disco(112,108,87,jade)+disco(112,108,61,tinta)+disco(112,108,32,sol)+linea('M166 164L233 231',hoja,31),
  serie(5,k=>perfil('M130 '+(132-k*27)+'l101 48-101 48-101-48Z',[jade,nube,hoja,sol,fuego][k])),
  serie(9,k=>disco(53+76*(k%3),52+76*Math.floor(k/3),29,[sol,sol,sol,hoja,jade,jade,hoja,jade,jade][k])),
  disco(130,128,109,nube)+linea('M59 126l49 50 91-98',tinta,30),
  linea('M24 218h210',hoja,8)+perfil('M22 196l34-81 130-110 51 61-133 108Z',sol)+perfil('M22 196l34-81 48 59Z',hoja)+perfil('M86 150L218 40l19 26-133 108Z',fuego)
 ]
 return '<svg class="accion" viewBox="0 0 260 260" aria-hidden="true">'+piezas[i]+'</svg>'
}
// Una campana de servicio por desayuno. El gráfico se compone al conocer el corte.
export function servicios(n,resultado){
 const c=resultado<0?'#ff9478':resultado===0?nube:sol
 const figura=serie(n,i=>'<g transform="translate('+(i%5*80)+' '+(Math.floor(i/5)*66)+')">'+
  disco(36,11,5,c)+perfil('M5 46a31 31 0 0 1 62 0Z',c)+linea('M0 53h72',c,4)+'</g>')
 return '<svg class="figura servicio" viewBox="0 0 400 '+Math.ceil(n/5)*66+'" aria-hidden="true">'+figura+'</svg>'
}
