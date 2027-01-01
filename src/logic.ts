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
// Optimized solver: row/column/box and cage state are maintained incrementally.
export function countSolutions(p:Puzzle,limit=2):number{
 if(p.givens.length!==81||limit<1)return 0;
 const values=[...p.givens],rowMask=Array(9).fill(0),colMask=Array(9).fill(0),boxMask=Array(9).fill(0);
 const cageOf=Array(81).fill(-1),cageSum=p.cages.map(c=>c.sum),cageUsed=p.cages.map(()=>0),cageRemaining=p.cages.map(c=>c.cells.length),cageCurrent=p.cages.map(()=>0);
 const fullMask=(1<<9)-1;
 for(let ci=0;ci<p.cages.length;ci++)for(const cell of p.cages[ci].cells){if(cell<0||cell>=81||cageOf[cell]!==-1)return 0;cageOf[cell]=ci;}
 for(let i=0;i<81;i++){
  const value=values[i];if(!value)continue;if(!Number.isInteger(value)||value<1||value>9)return 0;
  const bit=1<<(value-1),row=Math.floor(i/9),col=i%9,box=Math.floor(row/3)*3+Math.floor(col/3),ci=cageOf[i];
  if((rowMask[row]|colMask[col]|boxMask[box])&bit)return 0;
  rowMask[row]|=bit;colMask[col]|=bit;boxMask[box]|=bit;
  if(ci>=0){if(cageUsed[ci]&bit)return 0;cageUsed[ci]|=bit;cageCurrent[ci]+=value;cageRemaining[ci]--;}
 }
 const cageFeasible=(ci:number,added:number,bit:number):boolean=>{
  const remaining=cageRemaining[ci]-1,sum=cageCurrent[ci]+added,target=cageSum[ci];
  if(sum>target||(cageUsed[ci]&bit))return false;if(remaining===0)return sum===target;
  if(cageUsed[ci]&bit)return false;
  const used=cageUsed[ci]|bit;let min=0,max=0,need=remaining,available=0;
  for(let d=1;d<=9;d++)if(!(used&(1<<(d-1)))){available++;if(need>0){min+=d;need--;}}
  if(available<remaining)return false;
  need=remaining;for(let d=9;d>=1&&need>0;d--)if(!(used&(1<<(d-1)))){max+=d;need--;}
  return sum+min<=target&&sum+max>=target;
 };
 for(let ci=0;ci<p.cages.length;ci++){
  const remaining=cageRemaining[ci];if(remaining===0){if(cageCurrent[ci]!==cageSum[ci])return 0;continue;}
  let min=0,max=0,need=remaining,available=0;
  for(let d=1;d<=9;d++)if(!(cageUsed[ci]&(1<<(d-1)))){available++;if(need>0){min+=d;need--;}}
  if(available<remaining)return 0;need=remaining;
  for(let d=9;d>=1&&need>0;d--)if(!(cageUsed[ci]&(1<<(d-1)))){max+=d;need--;}
  if(cageCurrent[ci]+min>cageSum[ci]||cageCurrent[ci]+max<cageSum[ci])return 0;
 }
 let count=0;
 const search=():void=>{
  if(count>=limit)return;
  let best=-1,bestMask=0,bestCount=10;
  for(let i=0;i<81;i++)if(values[i]===0){
   const row=Math.floor(i/9),col=i%9,box=Math.floor(row/3)*3+Math.floor(col/3);
   let candidates=fullMask&~(rowMask[row]|colMask[col]|boxMask[box]),ci=cageOf[i],allowed=0;
   while(candidates){
    const bit=candidates&-candidates,value=32-Math.clz32(bit);
    if(ci<0||cageFeasible(ci,value,bit))allowed|=bit;
    candidates^=bit;
   }
   const size=popcount(allowed);if(!size)return;if(size<bestCount){best=i;bestMask=allowed;bestCount=size;if(size===1)break;}
  }
  if(best<0){count++;return;}
  const row=Math.floor(best/9),col=best%9,box=Math.floor(row/3)*3+Math.floor(col/3),ci=cageOf[best];
  let candidates=bestMask;
  while(candidates&&count<limit){
   const bit=candidates&-candidates,value=32-Math.clz32(bit);candidates^=bit;
   values[best]=value;rowMask[row]|=bit;colMask[col]|=bit;boxMask[box]|=bit;
   if(ci>=0){cageUsed[ci]|=bit;cageCurrent[ci]+=value;cageRemaining[ci]--;}
   search();
   if(ci>=0){cageUsed[ci]^=bit;cageCurrent[ci]-=value;cageRemaining[ci]++;}
   rowMask[row]^=bit;colMask[col]^=bit;boxMask[box]^=bit;values[best]=0;
  }
 };
 search();return count;
}
function popcount(value:number):number{let count=0;while(value){value&=value-1;count++;}return count;}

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
