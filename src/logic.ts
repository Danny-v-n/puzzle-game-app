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
 const cageOf=Array(81).fill(-1),cageUsed=p.cages.map(()=>0),cageRemaining=p.cages.map(c=>c.cells.length);
 const fullMask=(1<<9)-1;
 const pop=(mask:number):number=>{let n=0;while(mask){mask&=mask-1;n++;}return n;};
 const cageOptions=p.cages.map(cage=>{
  const options:number[]=[];
  for(let mask=1;mask<=fullMask;mask++){
   if(pop(mask)!==cage.cells.length)continue;
   let sum=0;for(let d=1;d<=9;d++)if(mask&(1<<(d-1)))sum+=d;
   if(sum===cage.sum)options.push(mask);
  }
  return options;
 });
 for(let ci=0;ci<p.cages.length;ci++){
  if(!cageOptions[ci].length)return 0;
  for(const cell of p.cages[ci].cells){if(cell<0||cell>=81||cageOf[cell]!==-1)return 0;cageOf[cell]=ci;}
 }
 for(let i=0;i<81;i++){
  const value=values[i];if(!value)continue;if(!Number.isInteger(value)||value<1||value>9)return 0;
  const bit=1<<(value-1),row=Math.floor(i/9),col=i%9,box=Math.floor(row/3)*3+Math.floor(col/3),ci=cageOf[i];
  if((rowMask[row]|colMask[col]|boxMask[box])&bit)return 0;
  rowMask[row]|=bit;colMask[col]|=bit;boxMask[box]|=bit;
  if(ci>=0){if(cageUsed[ci]&bit)return 0;cageUsed[ci]|=bit;cageRemaining[ci]--;}
 }
 const cageFeasible=(ci:number,bit:number):boolean=>{
  const used=cageUsed[ci]|bit;
  return cageOptions[ci].some(mask=>(mask&used)===used&&pop(mask&~used)===cageRemaining[ci]-1);
 };
 for(let ci=0;ci<p.cages.length;ci++){
  if(cageRemaining[ci]<0)return 0;
  if(!cageOptions[ci].some(mask=>(mask&cageUsed[ci])===cageUsed[ci]&&pop(mask&~cageUsed[ci])===cageRemaining[ci]))return 0;
 }
 let count=0;
 const search=():void=>{
  if(count>=limit)return;
  let best=-1,bestMask=0,bestCount=10;
  for(let i=0;i<81;i++)if(values[i]===0){
   const row=Math.floor(i/9),col=i%9,box=Math.floor(row/3)*3+Math.floor(col/3),ci=cageOf[i];
   let candidates=fullMask&~(rowMask[row]|colMask[col]|boxMask[box]),allowed=0;
   while(candidates){
    const bit=candidates&-candidates;candidates^=bit;
    if(ci<0||cageFeasible(ci,bit))allowed|=bit;
   }
   const size=pop(allowed);if(!size)return;
   if(size<bestCount){best=i;bestMask=allowed;bestCount=size;if(size===1)break;}
  }
  if(best<0){count++;return;}
  const row=Math.floor(best/9),col=best%9,box=Math.floor(row/3)*3+Math.floor(col/3),ci=cageOf[best];
  let candidates=bestMask;
  while(candidates&&count<limit){
   const bit=candidates&-candidates,value=32-Math.clz32(bit);candidates^=bit;
   values[best]=value;rowMask[row]|=bit;colMask[col]|=bit;boxMask[box]|=bit;
   if(ci>=0){cageUsed[ci]|=bit;cageRemaining[ci]--;}
   search();
   if(ci>=0){cageUsed[ci]^=bit;cageRemaining[ci]++;}
   rowMask[row]^=bit;colMask[col]^=bit;boxMask[box]^=bit;values[best]=0;
  }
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

export function isLogicallySolvable(p:Puzzle):boolean{
 const values=[...p.givens],units:number[][]=[];
 for(let n=0;n<9;n++){
  units.push(Array.from({length:9},(_,i)=>n*9+i),Array.from({length:9},(_,i)=>i*9+n));
  const br=Math.floor(n/3)*3,bc=(n%3)*3;
  units.push(Array.from({length:9},(_,i)=>(br+Math.floor(i/3))*9+bc+i%3));
 }
 for(let pass=0;pass<82;pass++){
  const candidates=values.map((v,i)=>v?[v]:[1,2,3,4,5,6,7,8,9].filter(d=>isValidEntry(p,values,i,d)));
  if(candidates.some((c,i)=>!values[i]&&!c.length))return false;
  let next=-1,digit=0;
  for(let i=0;i<81;i++)if(!values[i]&&candidates[i].length===1){next=i;digit=candidates[i][0];break;}
  if(next<0){
   for(const unit of units){
    for(let d=1;d<=9;d++){
     const spots=unit.filter(i=>!values[i]&&candidates[i].includes(d));
     if(spots.length===1){next=spots[0];digit=d;break;}
    }
    if(next>=0)break;
   }
  }
  if(next<0){
   for(const cage of p.cages){
    const empty=cage.cells.filter(i=>!values[i]);
    if(empty.length===1){
     const remaining=cage.sum-cage.cells.reduce((sum,i)=>sum+(values[i]||0),0);
     if(remaining>=1&&remaining<=9&&candidates[empty[0]].includes(remaining)){next=empty[0];digit=remaining;break;}
    }
   }
  }
  if(next<0)return isSolved(p,values);
  values[next]=digit;
  if(isSolved(p,values))return true;
 }
 return isSolved(p,values);
}
