import type {Puzzle,Difficulty,Cage} from './types';
const solution=[1,2,3,4,5,6,7,8,9,4,5,6,7,8,9,1,2,3,7,8,9,1,2,3,4,5,6,2,3,4,5,6,7,8,9,1,5,6,7,8,9,1,2,3,4,8,9,1,2,3,4,5,6,7,3,4,5,6,7,8,9,1,2,6,7,8,9,1,2,3,4,5,9,1,2,3,4,5,6,7,8];
const clueRows:number[][]=[
[0,0,3,4,5,0,7,8,9,4,5,6,7,8,0,1,0,3,7,0,0,0,2,0,4,0,0,0,0,0,0,6,7,0,0,0,5,6,7,0,0,0,0,3,0,8,0,1,2,3,4,0,0,7,0,4,0,6,7,8,9,0,2,6,0,8,0,0,0,0,4,0,0,0,2,0,4,5,6,7,8],
[0,2,0,4,5,6,7,0,9,4,5,6,0,0,0,0,0,0,0,8,0,0,0,3,0,0,0,0,0,4,5,0,7,8,0,1,5,6,7,8,9,0,2,3,0,0,9,0,0,3,4,5,6,7,0,0,0,6,7,8,0,1,2,0,7,0,0,0,2,3,0,5,0,1,2,0,0,5,0,7,8],
[0,2,0,4,0,0,0,0,9,4,5,6,0,0,9,0,2,3,7,0,9,1,0,3,4,0,6,0,0,0,0,6,0,8,9,0,0,0,7,0,9,1,2,3,0,0,0,1,2,0,0,0,0,0,0,0,5,6,0,0,9,1,2,0,0,0,9,1,2,0,4,0,9,0,0,0,4,5,0,0,0],
[0,0,3,4,5,6,0,8,0,0,0,6,7,8,9,0,0,0,0,0,0,1,2,0,4,0,0,0,0,0,5,6,7,8,0,1,5,6,0,8,9,0,0,0,0,0,9,0,0,3,0,5,0,7,0,0,0,6,0,0,0,0,0,0,7,8,9,1,2,3,4,0,0,0,2,3,4,0,6,0,0],
[0,2,0,4,0,0,0,8,0,4,0,0,0,0,9,0,0,3,7,8,0,0,0,3,4,0,0,0,0,4,0,0,0,8,0,0,0,0,0,0,0,1,2,3,4,0,9,1,2,3,0,0,6,0,3,0,0,0,0,0,0,1,2,6,7,8,0,0,0,0,4,0,9,0,2,0,0,0,6,7,0],
[1,0,0,0,0,0,0,0,0,4,0,6,0,8,9,1,0,0,0,0,9,0,2,0,0,5,0,0,3,0,5,6,0,8,0,1,0,0,7,8,0,0,0,0,0,0,0,0,2,0,0,5,6,0,0,0,5,0,7,0,0,0,2,0,7,8,0,0,2,3,0,0,9,1,0,3,4,5,0,7,0],
[0,0,3,4,0,0,7,0,0,4,5,0,0,0,9,1,2,0,0,0,0,0,0,0,0,5,0,0,3,0,5,6,0,0,0,0,0,0,0,0,0,0,2,3,4,0,0,1,0,0,0,5,0,0,3,0,0,6,0,0,0,0,0,0,7,8,0,0,2,3,0,5,0,1,0,0,0,0,0,7,8],
[0,2,3,0,0,6,0,8,0,0,0,0,0,0,9,1,0,0,0,0,0,1,0,0,4,5,0,0,0,0,5,0,0,8,9,1,0,0,7,0,0,0,2,0,4,0,9,0,0,0,0,0,6,0,3,4,5,6,0,0,9,0,0,6,0,0,0,0,0,0,0,0,0,1,0,0,4,0,0,0,8],
[1,0,0,0,0,6,0,0,0,0,5,6,0,0,0,0,0,0,7,8,9,1,0,0,0,5,0,0,0,0,5,0,0,0,0,1,0,6,7,0,0,0,2,3,0,0,9,0,0,0,0,0,0,0,3,0,0,0,7,0,0,1,0,0,7,0,0,0,2,0,0,5,0,0,0,0,0,0,6,0,8],
[1,0,0,0,0,6,0,8,0,4,0,0,0,0,0,1,0,0,0,0,9,0,2,0,0,0,0,2,0,0,0,0,0,0,0,1,5,0,7,8,9,0,0,0,0,0,0,0,0,0,0,0,6,0,0,0,0,0,7,0,0,0,2,6,0,8,0,0,0,3,0,5,0,0,0,0,4,0,6,7,0]
];
const difficulty:Difficulty[]=['Beginner','Beginner','Easy','Easy','Medium','Medium','Hard','Hard','Expert','Expert'];
// Build irregular, connected cages with 2–5 cells. Every cage is derived from
// the reference solution, and no digit is repeated inside a cage.
function buildCages(seed:number):Cage[]{
 const remaining=new Set(Array.from({length:81},(_,i)=>i)); const cages:Cage[]=[]; let id=0;
 let state=(seed+1)*7919; const rand=()=>{state=(state*48271)%2147483647;return state/2147483647;};
 const neighbours=(i:number)=>{const r=Math.floor(i/9),c=i%9;return [r>0?i-9:-1,r<8?i+9:-1,c>0?i-1:-1,c<8?i+1:-1].filter(x=>x>=0);};
 while(remaining.size){const start=Math.min(...remaining);const target=2+Math.floor(rand()*4);const cells=[start];remaining.delete(start);
  while(cells.length<target){const options=[...new Set(cells.flatMap(neighbours))].filter(i=>remaining.has(i)&&!cells.some(j=>solution[j]===solution[i]));if(!options.length)break;const next=options[Math.floor(rand()*options.length)];cells.push(next);remaining.delete(next);}
  cages.push({id:id++,cells,sum:cells.reduce((s,i)=>s+solution[i],0)});
 }
 return cages;
}
export const puzzles:Puzzle[]=clueRows.map((givens,i)=>({id:'som-'+String(i+1).padStart(2,'0'),difficulty:difficulty[i],givens,solution,cages:buildCages(i)}));
export const classicPuzzles:Puzzle[]=puzzles.map(p=>({...p,id:p.id.replace('som-','classic-'),cages:[]}));
