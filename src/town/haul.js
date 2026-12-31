// Shared by the paper route and the real traffic. Both face east.
// Boxes use the same (x, depth, height) convention as the town models.
export function carrier(boat, b) {
  const cream = '#fff6db', tyre = '#23445b', gold = '#ffcb2f', red = '#ee473e';
  let out = '';
  if (boat) {
    out += b(7,18,0,45,24,8,'#105395') + b(3,16,6,54,28,5,cream) +
      b(2,15,11,56,30,4,'#0ebdc7') + b(9,19,15,16,22,12,cream) +
      b(11,41,20,11,1,6,'#18638a') + b(7,17,27,20,26,4,red) +
      b(13,23,31,7,8,7,tyre) + b(12,22,38,9,10,3,gold);
    for (const x of [30,42]) {
      out += b(x,23,15,10,15,11,'#3baeff') + b(x+2,26,26,6,8,3,cream);
    }
    out += b(12,44,6,9,3,10,'#ff6a24') + b(14,47,8,5,1,5,cream);
  } else {
    for (const x of [10,39]) out += b(x,13,0,13,7,13,tyre);
    out += b(4,17,7,51,26,8,gold) + b(32,18,15,15,24,15,'#13b28a') +
      b(34,20,19,13,23,10,'#b1fdff') + b(30,16,29,19,28,4,gold) +
      b(47,20,15,10,20,5,'#27cd99') + b(56,35,15,2,5,5,cream);
    for (const x of [7,19]) {
      out += b(x,20,14,11,19,11,red) + b(x+3,24,25,6,10,5,'#51ac33') + b(x+2,38,20,3,2,3,cream);
    }
    out += b(4,16,13,27,28,5,'#c4793a');
    for (const x of [10,39]) {
      out += b(x,40,0,13,7,13,tyre) + b(x+3,39,3,7,9,7,'#ffba3d');
    }
  }
  return out;
}
