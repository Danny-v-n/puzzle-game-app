import type {Puzzle} from './types';

export function isValidEntry(p:Puzzle, values:number[], index:number, value:number):boolean {
  if(index<0||index>=81||value<1||value>9)return false;
  const row=Math.floor(index/9), col=index%9, box=Math.floor(row/3)*3+Math.floor(col/3);
  for(let i=0;i<9;i++){
    if(i!==index&&(values[row*9+i]===value||values[i*9+col]===value))return false;
    const r=Math.floor(box/3)*3+Math.floor(i/3),c=(box%3)*3+i%3;
    if(r*9+c!==index&&values[r*9+c]===value)return false;
  }
  const cage=p.cages.find(x=>x.cells.includes(index));
  if(cage){
    let sum=value, empty=0;
    for(const i of cage.cells)if(i!==index){if(values[i]===value)return false;if(values[i])sum+=values[i];else empty++;}
    if(sum>cage.sum||(!empty&&sum!==cage.sum))return false;
    if(empty){const remaining=cage.sum-sum;if(remaining<empty||remaining>empty*9)return false;}
  }
  return true;
}
export function isSolved(p:Puzzle,values:number[]):boolean {
  if(values.length!==81||values.some((v,i)=>v!==p.solution[i]))return false;
  return p.cages.every(c=>c.cells.reduce((s,i)=>s+values[i],0)===c.sum);
}
export function countSolutions(p:Puzzle,limit=2):number {
  const values=[...p.givens], cageOf=Array(81).fill(-1) as number[];
  p.cages.forEach((c,ci)=>c.cells.forEach(i=>cageOf[i]=ci));
  if(cageOf.some(x=>x<0))return 0;
  let count=0;
  const search=():void=>{
    if(count>=limit)return;
    let best=-1,bestOpts:number[]|null=null;
    for(let i=0;i<81;i++)if(values[i]===0){
      const opts:number[]=[];
      for(let n=1;n<=9;n++)if(isValidEntry(p,values,i,n))opts.push(n);
      if(!opts.length)return;
      if(bestOpts===null||opts.length<bestOpts.length){best=i;bestOpts=opts;if(opts.length===1)break;}
    }
    if(best===-1){if(isSolved(p,values))count++;return;}
    for(const n of bestOpts!){values[best]=n;search();values[best]=0;if(count>=limit)return;}
  };
  search();return count;
}
export function validatePuzzle(p:Puzzle):string[] {
  const errors:string[]=[];
  if(p.givens.length!==81||p.solution.length!==81)errors.push('Grid must contain 81 cells.');
  if(p.solution.some(v=>v<1||v>9))errors.push('Solution contains an invalid digit.');
  if(!isSolved(p,p.solution))errors.push('Reference solution violates Sudoku or cage rules.');
  const seen=new Set<number>();
  for(const cage of p.cages){
    if(!cage.cells.length)errors.push('Empty cage.');
    for(const i of cage.cells){if(i<0||i>80||seen.has(i))errors.push('Cage cells overlap or are out of range.');seen.add(i);}
    if(cage.cells.reduce((s,i)=>s+p.solution[i],0)!==cage.sum)errors.push('Cage sum does not match solution.');
    if(new Set(cage.cells.map(i=>p.solution[i])).size!==cage.cells.length)errors.push('Repeated solution digit inside a cage.');
  }
  if(seen.size!==81)errors.push('Cages must cover all 81 cells.');
  for(let i=0;i<81;i++)if(p.givens[i]&&p.givens[i]!==p.solution[i])errors.push('A given conflicts with the reference solution.');
  return errors;
}