export type FutoSize=5|8;
export type FutoInequality={a:number;b:number;sign:'<'|'>'};
export type FutoPuzzle={id:string;size:FutoSize;difficulty:'Beginner'|'Easy'|'Medium'|'Hard'|'Expert';givens:number[];solution:number[];inequalities:FutoInequality[];showInApp:boolean;tags:('generated'|'default')[]};
export const FUTO_CLUES={5:{Beginner:20,Easy:18,Medium:16,Hard:14,Expert:12},8:{Beginner:48,Easy:43,Medium:38,Hard:33,Expert:28}} as const;
function shuffled<T>(a:T[],r:()=>number):T[]{const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
function rng(seed:number){let x=seed>>>0;return()=>{x=(x*1664525+1013904223)>>>0;return x/4294967296;};}
function solution(size:FutoSize,r:()=>number):number[]{const rows=shuffled(Array.from({length:size},(_,i)=>i),r),cols=shuffled(Array.from({length:size},(_,i)=>i),r),symbols=shuffled(Array.from({length:size},(_,i)=>i+1),r);return rows.flatMap(row=>cols.map(col=>symbols[(row+col)%size]));}
function unique(p:FutoPuzzle,limit=2):number{
 const n=p.size,v=[...p.givens];let count=0;
 const valid=(i:number,x:number)=>{const row=Math.floor(i/n),col=i%n;for(let k=0;k<n;k++)if((k!==col&&v[row*n+k]===x)||(k!==row&&v[k*n+col]===x))return false;for(const e of p.inequalities){if(e.a===i&&v[e.b]&&(e.sign==='<'?x>=v[e.b]:x<=v[e.b]))return false;if(e.b===i&&v[e.a]&&(e.sign==='<'?v[e.a]>=x:v[e.a]<=x))return false;}return true;};
 const dfs=()=>{if(count>=limit)return;let best=-1,opts:number[]=[];for(let i=0;i<v.length;i++)if(!v[i]){const candidates=Array.from({length:n},(_,k)=>k+1).filter(x=>valid(i,x));if(!candidates.length)return;if(best<0||candidates.length<opts.length){best=i;opts=candidates;}}if(best<0){count++;return;}for(const x of opts){v[best]=x;dfs();v[best]=0;if(count>=limit)return;}};
 dfs();return count;
}
export function generateFutoshiki(size:FutoSize,difficulty:FutoPuzzle['difficulty'],seed:number):FutoPuzzle{
 const r=rng(seed),target=FUTO_CLUES[size][difficulty];
 for(let attempt=0;attempt<400;attempt++){
  const sol=solution(size,r),ineq:FutoInequality[]=[];
  for(let row=0;row<size;row++)for(let col=0;col<size;col++){const i=row*size+col;if(col<size-1&&r()<.72){const j=i+1;ineq.push({a:i,b:j,sign:sol[i]<sol[j]?'<':'>'});}if(row<size-1&&r()<.72){const j=i+size;ineq.push({a:i,b:j,sign:sol[i]<sol[j]?'<':'>'});}}
  const givens=[...sol];for(const i of shuffled(Array.from({length:size*size},(_,k)=>k),r)){if(givens.filter(Boolean).length<=target)break;const old=givens[i];givens[i]=0;const p:FutoPuzzle={id:'pending',size,difficulty,givens,solution:sol,inequalities:ineq,showInApp:true,tags:['generated']};if(unique(p)!==1)givens[i]=old;}
  if(givens.filter(Boolean).length!==target)continue;
  const p:FutoPuzzle={id:'pending',size,difficulty,givens,solution:sol,inequalities:ineq,showInApp:true,tags:['generated']};
  if(unique(p)===1)return p;
 }
 throw new Error('Unable to generate unique Futoshiki '+size+' '+difficulty+' after 400 attempts');
}
