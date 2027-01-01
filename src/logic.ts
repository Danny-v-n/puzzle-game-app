import type {Puzzle} from './types';
const full=(values:number[])=>values.length===81&&values.every(v=>Number.isInteger(v)&&v>=1&&v<=9);
function uniqueNine(values:number[]):boolean{return values.length===9&&new Set(values).size===9;}
export function isValidEntry(p:Puzzle,values:number[],index:number,value:number):boolean{
 if(index<0||index>=81||value<1||value>9||!Number.isInteger(value))return false;
 const row=Math.floor(index/9),col=index%9,box=Math.floor(row/3)*3+Math.floor(col/3);
 for(let i=0;i<9;i++){
  if(i!==index&&(values[row*9+i]===value||values[i*9+col]===value))return false;
  const r=Math.floor(box/3)*3+Math.floor(i/3),c=(box%3)*3+i%3;
  if(r*9+c!==index&&values[r*9+c]===value)return false;
 }
 const cage=p.cages.find(x=>x.cells.includes(index));
 if(cage){
  let sum=value,empty=0;const used=new Set<number>([value]);
  for(const i of cage.cells)if(i!==index&&values[i]){if(used.has(values[i]))return false;used.add(values[i]);sum+=values[i];}else if(i!==index)empty++;
  if(sum>cage.sum)return false;
  if(!empty)return sum===cage.sum;
  const available=[1,2,3,4,5,6,7,8,9].filter(n=>!used.has(n));
  if(available.length<empty)return false;
  const min=available.slice(0,empty).reduce((a,b)=>a+b,0);
  const max=available.slice(-empty).reduce((a,b)=>a+b,0);
  if(sum+min>cage.sum||sum+max<cage.sum)return false;
 }
 return true;
}
export function isSolved(p:Puzzle,values:number[]):boolean{
 if(!full(values))return false;
 for(let i=0;i<9;i++){
  if(!uniqueNine(values.slice(i*9,i*9+9)))return false;
  if(!uniqueNine(Array.from({length:9},(_,r)=>values[r*9+i])))return false;
  const br=Math.floor(i/3)*3,bc=(i%3)*3,box:number[]=[];
  for(let r=0;r<3;r++)for(let c=0;c<3;c++)box.push(values[(br+r)*9+bc+c]);
  if(!uniqueNine(box))return false;
 }
 return p.cages.every(c=>new Set(c.cells.map(i=>values[i])).size===c.cells.length&&c.cells.reduce((s,i)=>s+values[i],0)===c.sum);
}
export function countSolutions(p:Puzzle,limit=2):number{
 const values=[...p.givens];let count=0;
 const search=():void=>{
  if(count>=limit)return;
  let best=-1,bestOpts:number[]|null=null;
  for(let i=0;i<81;i++)if(values[i]===0){
   const opts:number[]=[];for(let n=1;n<=9;n++)if(isValidEntry(p,values,i,n))opts.push(n);
   if(!opts.length)return;if(bestOpts===null||opts.length<bestOpts.length){best=i;bestOpts=opts;if(opts.length===1)break;}
  }
  if(best===-1){if(isSolved(p,values))count++;return;}
  for(const n of bestOpts!){values[best]=n;search();values[best]=0;if(count>=limit)return;}
 };
 search();return count;
}
function connected(cells:number[]):boolean{
 if(!cells.length)return false;const allowed=new Set(cells),seen=new Set<number>([cells[0]]),stack=[cells[0]];
 while(stack.length){const i=stack.pop()!,r=Math.floor(i/9),c=i%9;for(const j of [r?i-9:-1,r<8?i+9:-1,c?i-1:-1,c<8?i+1:-1])if(j>=0&&allowed.has(j)&&!seen.has(j)){seen.add(j);stack.push(j);}}
 return seen.size===cells.length;
}
export function validatePuzzle(p:Puzzle):string[]{
 const errors:string[]=[];if(p.givens.length!==81||p.solution.length!==81)errors.push('Grid must contain 81 cells.');
 if(p.solution.some(v=>v<1||v>9))errors.push('Solution contains an invalid digit.');
 if(!isSolved(p,p.solution))errors.push('Reference solution violates Sudoku or cage rules.');
 const seen=new Set<number>();
 for(const cage of p.cages){if(!cage.cells.length)errors.push('Empty cage.');if(!connected(cage.cells))errors.push('Cage is not orthogonally connected.');
  for(const i of cage.cells){if(i<0||i>80||seen.has(i))errors.push('Cage cells overlap or are out of range.');seen.add(i);}
  if(cage.cells.reduce((s,i)=>s+p.solution[i],0)!==cage.sum)errors.push('Cage sum does not match solution.');
  if(new Set(cage.cells.map(i=>p.solution[i])).size!==cage.cells.length)errors.push('Repeated solution digit inside a cage.');
 }
 if(p.cages.length>0&&seen.size!==81)errors.push('Cages must cover all 81 cells.');
 for(let i=0;i<81;i++)if(p.givens[i]&&p.givens[i]!==p.solution[i])errors.push('A given conflicts with the reference solution.');
 return errors;
}
