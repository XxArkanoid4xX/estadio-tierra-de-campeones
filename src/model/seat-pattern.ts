import type { Seat } from '../data/seats.ts';

// Las fotografías aéreas de CCI muestran IQUIQUE en la parte central de Andes.
// La trama es una interpretación visual y conserva la disponibilidad simulada.
const glyphs:Record<string,string[]>={
  I:['111','010','010','010','010','010','111'],
  Q:['01110','10001','10001','10001','10101','10010','01101'],
  U:['10001','10001','10001','10001','10001','10001','01110'],
  E:['11111','10000','10000','11110','10000','10000','11111'],
};
const lettering=Array.from({length:7},(_,row)=>Array.from('IQUIQUE',c=>glyphs[c][row]).join('0'));

export function hasAndesLettering(seat:Seat) {
  if(seat.sector!=='andes'||seat.row<9||seat.row>15)return false;
  const column=Math.floor((seat.station-16.3)/1.45);
  return lettering[15-seat.row][column]==='1';
}
