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
  let sum=value,empty=0;
  for(const i of cage.cells)if(i!==index&&values[i])sum+=values[i];else if(i!==index)empty++;
  if(sum>cage.sum||sum+empty>cage.sum||sum+empty*9<cage.sum)return false;
  if(!empty&&sum!==cage.sum)return false;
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
 return p.cages.every(c=>c.cells.reduce((s,i)=>s+values[i],0)===c.sum);
}
// Optimized solver: row/column/box and cage state are maintained incrementally.
export function countSolutions(p:Puzzle,limit=2):number{
 if(p.givens.length!==81||limit<1)return 0;
 const values=[...p.givens],rowMask=Array(9).fill(0),colMask=Array(9).fill(0),boxMask=Array(9).fill(0);
 const cageOf=Array(81).fill(-1),cageSum=p.cages.map(()=>0),cageRemaining=p.cages.map(c=>c.cells.length);
 const fullMask=(1<<9)-1;
 const pop=(mask:number):number=>{let n=0;while(mask){mask&=mask-1;n++;}return n;};
 for(let ci=0;ci<p.cages.length;ci++){
  const cage=p.cages[ci];
  if(!cage.cells.length||!Number.isInteger(cage.sum))return 0;
  for(const cell of cage.cells){if(cell<0||cell>=81||cageOf[cell]!==-1)return 0;cageOf[cell]=ci;}
 }
 for(let i=0;i<81;i++){
  const value=values[i];if(!value)continue;if(!Number.isInteger(value)||value<1||value>9)return 0;
  const bit=1<<(value-1),row=Math.floor(i/9),col=i%9,box=Math.floor(row/3)*3+Math.floor(col/3),ci=cageOf[i];
  if((rowMask[row]|colMask[col]|boxMask[box])&bit)return 0;
  rowMask[row]|=bit;colMask[col]|=bit;boxMask[box]|=bit;
  if(ci>=0){cageSum[ci]+=value;cageRemaining[ci]--;}
 }
 for(let ci=0;ci<p.cages.length;ci++)if(cageRemaining[ci]<0||cageSum[ci]+cageRemaining[ci]>p.cages[ci].sum||cageSum[ci]+cageRemaining[ci]*9<p.cages[ci].sum)return 0;
 let count=0;
 const search=():void=>{
  if(count>=limit)return;
  let best=-1,bestMask=0,bestCount=10;
  for(let i=0;i<81;i++)if(values[i]===0){
   const row=Math.floor(i/9),col=i%9,box=Math.floor(row/3)*3+Math.floor(col/3),ci=cageOf[i];
   const allowed=fullMask&~(rowMask[row]|colMask[col]|boxMask[box]);
   let candidates=allowed,feasible=0;
   while(candidates){
    const bit=candidates&-candidates;candidates^=bit;
    if(ci<0){feasible|=bit;continue;}
    const v=32-Math.clz32(bit),remaining=cageRemaining[ci]-1,sum=cageSum[ci]+v,target=p.cages[ci].sum;
    if(sum<=target&&sum+remaining<=target&&sum+remaining*9>=target)feasible|=bit;
   }
   const size=pop(feasible);if(!size)return;
   if(size<bestCount){best=i;bestMask=feasible;bestCount=size;if(size===1)break;}
  }
  if(best<0){if(p.cages.every((c,ci)=>cageSum[ci]===c.sum))count++;return;}
  const row=Math.floor(best/9),col=best%9,box=Math.floor(row/3)*3+Math.floor(col/3),ci=cageOf[best];
  let candidates=bestMask;
  while(candidates&&count<limit){
   const bit=candidates&-candidates,value=32-Math.clz32(bit);candidates^=bit;
   values[best]=value;rowMask[row]|=bit;colMask[col]|=bit;boxMask[box]|=bit;
   if(ci>=0){cageSum[ci]+=value;cageRemaining[ci]--;}
   search();
   if(ci>=0){cageSum[ci]-=value;cageRemaining[ci]++;}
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

export type KillerSolveStep={technique:'cage-combination'|'naked-single'|'hidden-single'|'forcing-chain';cell:number;digit:number;detail:string};
export type KillerSolveResult={status:'solved'|'stuck'|'contradiction';values:number[];steps:KillerSolveStep[];maxForcingDepth:number};
const killerUnits=():number[][]=>{const units:number[][]=[];for(let n=0;n<9;n++){units.push(Array.from({length:9},(_,i)=>n*9+i),Array.from({length:9},(_,i)=>i*9+n));const br=Math.floor(n/3)*3,bc=(n%3)*3;units.push(Array.from({length:9},(_,i)=>(br+Math.floor(i/3))*9+bc+i%3));}return units;};
/** Candidate-based Killer Sudoku solver. It never reads Puzzle.solution. */
export function solveKillerWithTechniques(p:Puzzle,maxForcingDepth=81):KillerSolveResult{
 const units=killerUnits(),peers=Array.from({length:81},(_,cell)=>new Set(units.filter(u=>u.includes(cell)).flat()));
 const solve=(start:number[],depth:number):KillerSolveResult=>{
  const values=[...start],steps:KillerSolveStep[]=[];
  for(let rounds=0;rounds<200;rounds++){
   const candidates=values.map((v,i)=>v?[v]:[1,2,3,4,5,6,7,8,9].filter(d=>isValidEntry(p,values,i,d)));
   if(candidates.some((c,i)=>!values[i]&&!c.length))return{status:'contradiction',values,steps,maxForcingDepth:depth};
   let changed=false;
   for(const cage of p.cages){
    const empty=cage.cells.filter(i=>!values[i]);if(!empty.length)continue;
    const target=cage.sum-cage.cells.reduce((s,i)=>s+(values[i]||0),0),support=empty.map(()=>new Set<number>()),chosen:number[]=[];
    const visit=(k:number,sum:number):void=>{if(k===empty.length){if(sum===target)for(let j=0;j<chosen.length;j++)support[j].add(chosen[j]);return;}const cell=empty[k];for(const digit of candidates[cell]){if(sum+digit>target)continue;let conflict=false;for(let j=0;j<k;j++)if(chosen[j]===digit&&peers[cell].has(empty[j])){conflict=true;break;}if(!conflict){chosen.push(digit);visit(k+1,sum+digit);chosen.pop();}}};
    visit(0,0);
    if(support.some(s=>!s.size))return{status:'contradiction',values,steps,maxForcingDepth:depth};
    for(let j=0;j<empty.length;j++)if(support[j].size===1){const cell=empty[j],digit=[...support[j]][0];values[cell]=digit;steps.push({technique:'cage-combination',cell,digit,detail:'Cage combinations leave one supported digit.'});changed=true;break;}
    if(changed)break;
   }
   if(changed)continue;
   for(let i=0;i<81;i++)if(!values[i]&&candidates[i].length===1){values[i]=candidates[i][0];steps.push({technique:'naked-single',cell:i,digit:values[i],detail:'Only one candidate remains.'});changed=true;break;}
   if(changed)continue;
   for(const unit of units){for(let d=1;d<=9;d++){const spots=unit.filter(i=>!values[i]&&candidates[i].includes(d));if(spots.length===1){const cell=spots[0];values[cell]=d;steps.push({technique:'hidden-single',cell,digit:d,detail:'Only one cell in its unit can contain this digit.'});changed=true;break;}}if(changed)break;}
   if(changed)continue;
   if(isSolved(p,values))return{status:'solved',values,steps,maxForcingDepth:depth};
   if(depth<maxForcingDepth){let branch=-1,options:number[]=[];for(let i=0;i<81;i++)if(!values[i]&&candidates[i].length>1&&(!options.length||candidates[i].length<options.length)){branch=i;options=candidates[i];}
    if(branch>=0){for(const digit of options){const assumed=[...values];assumed[branch]=digit;const result=solve(assumed,depth+1);if(result.status==='contradiction'){const remaining=options.filter(x=>x!==digit);if(remaining.length===1){values[branch]=remaining[0];steps.push({technique:'forcing-chain',cell:branch,digit:remaining[0],detail:'An alternative assumption creates a contradiction.'});changed=true;break;}}else if(result.status==='solved'){return{status:'solved',values:result.values,steps:[...steps,{technique:'forcing-chain',cell:branch,digit,detail:'A contradiction-tested assumption led to a complete solution.'},...result.steps],maxForcingDepth:Math.max(depth+1,result.maxForcingDepth)};}}if(changed)continue;}
   }
   return{status:'stuck',values,steps,maxForcingDepth:depth};
  }
  return{status:isSolved(p,values)?'solved':'stuck',values,steps,maxForcingDepth:depth};
 };
 return solve([...p.givens],0);
}
