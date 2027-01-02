export type FutoSize=5|8;
export type FutoInequality={a:number;b:number;sign:'<'|'>'};
export type FutoPuzzle={id:string;size:FutoSize;difficulty:'Beginner'|'Easy'|'Medium'|'Hard'|'Expert';givens:number[];solution:number[];inequalities:FutoInequality[];showInApp:boolean;tags:('generated'|'default')[]};
export const FUTO_CLUES={5:{Beginner:20,Easy:18,Medium:16,Hard:14,Expert:12},8:{Beginner:48,Easy:43,Medium:38,Hard:33,Expert:28}} as const;
/** Target probability that an adjacent pair receives a visible inequality. Lower density means fewer direct hints. */
export const FUTO_INEQUALITY_DENSITY={Beginner:.90,Easy:.84,Medium:.78,Hard:.72,Expert:.66} as const;
export type FutoDifficultyAnalysis={difficulty:FutoPuzzle['difficulty'];score:number;clueCount:number;inequalityCount:number;inequalityCoverage:number;basis:'structural-heuristic'};
/** Estimates difficulty from starting clues and inequality coverage; this is a transparent heuristic, not a human-solving-technique rating. */
export function analyzeFutoshikiDifficulty(pick:Pick<FutoPuzzle,'size'|'givens'|'inequalities'>):FutoDifficultyAnalysis{
 const n=pick.size,total=n*n,maxEdges=2*n*(n-1),clueCount=pick.givens.filter(Boolean).length,inequalityCount=pick.inequalities.length;
 const inequalityCoverage=maxEdges?inequalityCount/maxEdges:0;
 const score=Math.round((.75*(total-clueCount)/total+.25*(1-inequalityCoverage))*100);
 const thresholds=n===5?[21.1,28.7,36.25,43.8]:[24.9,32.3,39.3,46.6];
 const levels:FutoPuzzle['difficulty'][]=['Beginner','Easy','Medium','Hard','Expert'];
 const index=thresholds.findIndex(limit=>score<limit);
 return{difficulty:levels[index<0?4:index],score,clueCount,inequalityCount,inequalityCoverage:Math.round(inequalityCoverage*100),basis:'structural-heuristic'};
}
function shuffled<T>(a:T[],r:()=>number):T[]{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
function rng(seed:number){let x=seed>>>0;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296;};}
function solution(size:FutoSize,r:()=>number):number[]{const rows=shuffled(Array.from({length:size},(_,i)=>i),r),cols=shuffled(Array.from({length:size},(_,i)=>i),r),symbols=shuffled(Array.from({length:size},(_,i)=>i+1),r);return rows.flatMap(row=>cols.map(col=>symbols[(row+col)%size]));}
function unique(p:FutoPuzzle,limit=2):number{
 const n=p.size,v=[...p.givens],rowMask=Array(n).fill(0),colMask=Array(n).fill(0),fullMask=(1<<n)-1;
 const neighbours=Array.from({length:n*n},()=>[] as {cell:number;lessThan:boolean}[]);
 for(const edge of p.inequalities){
  neighbours[edge.a].push({cell:edge.b,lessThan:edge.sign==='<'});
  neighbours[edge.b].push({cell:edge.a,lessThan:edge.sign==='>'});
 }
 for(let i=0;i<v.length;i++)if(v[i]){
  const value=v[i],bit=1<<(value-1),row=Math.floor(i/n),col=i%n;
  if(value<1||value>n||(rowMask[row]&bit)||(colMask[col]&bit))return 0;
  rowMask[row]|=bit;colMask[col]|=bit;
 }
 const candidatesFor=(i:number):number=>{
  const row=Math.floor(i/n),col=i%n;let mask=fullMask&~(rowMask[row]|colMask[col]);
  for(const edge of neighbours[i])if(v[edge.cell]){
   const other=v[edge.cell];
   for(let value=1;value<=n;value++)if(edge.lessThan?value>=other:value<=other)mask&=~(1<<(value-1));
  }
  return mask;
 };
 let count=0;
 const search=():void=>{
  if(count>=limit)return;
  let best=-1,bestMask=0,bestCount=n+1;
  for(let i=0;i<v.length;i++)if(!v[i]){
   const mask=candidatesFor(i);let size=0;for(let bits=mask;bits;bits&=bits-1)size++;
   if(!size)return;if(size<bestCount){best=i;bestMask=mask;bestCount=size;if(size===1)break;}
  }
  if(best<0){count++;return;}
  const row=Math.floor(best/n),col=best%n;let mask=bestMask;
  while(mask&&count<limit){
   const bit=mask&-mask,value=32-Math.clz32(bit);mask^=bit;
   v[best]=value;rowMask[row]|=bit;colMask[col]|=bit;
   search();
   rowMask[row]^=bit;colMask[col]^=bit;v[best]=0;
  }
 };
 search();return count;
}
export function validateFutoshikiPuzzle(p:FutoPuzzle):string[]{
 const errors:string[]=[],n=p.size;
 if(n!==5&&n!==8)return ['Unsupported Futoshiki size.'];
 if(p.givens.length!==n*n||p.solution.length!==n*n)return ['Grid must contain size×size cells.'];
 const validRow=(values:number[])=>values.length===n&&values.every(v=>Number.isInteger(v)&&v>=1&&v<=n)&&new Set(values).size===n;
 for(let r=0;r<n;r++)if(!validRow(p.solution.slice(r*n,(r+1)*n)))errors.push('Solution row is invalid.');
 for(let c=0;c<n;c++)if(!validRow(Array.from({length:n},(_,r)=>p.solution[r*n+c])))errors.push('Solution column is invalid.');
 for(let i=0;i<n*n;i++)if(p.givens[i]!==0&&p.givens[i]!==p.solution[i])errors.push('A starting clue conflicts with the solution.');
 const seen=new Set<string>();
 for(const edge of p.inequalities){
  if(!Number.isInteger(edge.a)||!Number.isInteger(edge.b)||edge.a<0||edge.a>=n*n||edge.b<0||edge.b>=n*n){errors.push('Inequality endpoint is out of range.');continue;}
  const ar=Math.floor(edge.a/n),ac=edge.a%n,br=Math.floor(edge.b/n),bc=edge.b%n;
  if(Math.abs(ar-br)+Math.abs(ac-bc)!==1)errors.push('Inequality cells must be adjacent.');
  const key=[Math.min(edge.a,edge.b),Math.max(edge.a,edge.b)].join(':');if(seen.has(key))errors.push('Duplicate inequality.');seen.add(key);
  if(edge.sign!=='<'&&edge.sign!=='>')errors.push('Invalid inequality sign.');
  else if(edge.sign==='<') {if(p.solution[edge.a]>=p.solution[edge.b])errors.push('Inequality conflicts with the solution.');}
  else if(p.solution[edge.a]<=p.solution[edge.b])errors.push('Inequality conflicts with the solution.');
 }
 if(errors.length===0&&unique(p)!==1)errors.push('Puzzle must have exactly one solution.');
 return errors;
}
export function generateFutoshiki(size:FutoSize,difficulty:FutoPuzzle['difficulty'],seed:number):FutoPuzzle{
 const r=rng(seed),target=FUTO_CLUES[size][difficulty],inequalityDensity=FUTO_INEQUALITY_DENSITY[difficulty];
 for(let attempt=0;attempt<400;attempt++){
  const sol=solution(size,r),ineq:FutoInequality[]=[];
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){const i=row*size+col;if(col<size-1&&r()<inequalityDensity){const j=i+1;ineq.push({a:i,b:j,sign:sol[i]<sol[j]?'<':'>'});}if(row<size-1&&r()<inequalityDensity){const j=i+size;ineq.push({a:i,b:j,sign:sol[i]<sol[j]?'<':'>'});}}
  const givens=[...sol];for(const i of shuffled(Array.from({length:size*size},(_,k)=>k),r)){if(givens.filter(Boolean).length<=target)break;const old=givens[i];givens[i]=0;const p:FutoPuzzle={id:'pending',size,difficulty,givens,solution:sol,inequalities:ineq,showInApp:true,tags:['generated']};if(unique(p)!==1)givens[i]=old;}
  if(givens.filter(Boolean).length!==target)continue;
  const p:FutoPuzzle={id:'pending',size,difficulty,givens,solution:sol,inequalities:ineq,showInApp:true,tags:['generated']};
  if(unique(p)===1)return p;
 }
 throw new Error('Unable to generate unique Futoshiki '+size+' '+difficulty+' after 400 attempts');
}
