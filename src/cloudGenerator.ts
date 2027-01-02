export type CloudDifficulty='Beginner'|'Easy'|'Medium'|'Hard'|'Expert';
export type CloudPuzzle={id:string;name:string;size:number;rows:number[];cols:number[];difficulty:CloudDifficulty;source:'scan'|'generated';solution?:number[]};
export const CLOUD_DIFFICULTIES:Record<CloudDifficulty,{size:number;clouds:[number,number];maxRect:number}>={
 Beginner:{size:8,clouds:[2,2],maxRect:3},Easy:{size:8,clouds:[2,3],maxRect:3},Medium:{size:9,clouds:[3,3],maxRect:3},Hard:{size:10,clouds:[3,4],maxRect:3},Expert:{size:10,clouds:[4,4],maxRect:3}
};
export const importedCloudPuzzles:CloudPuzzle[]=[
 {id:'clouds-magazine-07',name:'Wolken 07',size:10,difficulty:'Medium',source:'scan',rows:[5,7,7,2,3,6,6,3,2,2],cols:[3,6,6,3,6,6,3,3,5,2]},
 {id:'clouds-magazine-08',name:'Wolken 08',size:10,difficulty:'Hard',source:'scan',rows:[0,4,4,2,2,4,2,3,8,5],cols:[2,2,3,7,4,4,4,4,2,2]}
];
function random(seed:number){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)|0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function touches(a:number[],b:number[],size:number):boolean{
 const cells=new Set(a);
 return b.some(i=>{const r=Math.floor(i/size),c=i%size;for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr=r+dr,cc=c+dc;if(rr>=0&&rr<size&&cc>=0&&cc<size&&cells.has(rr*size+cc))return true;}return false;});
}
export function validateCloudSolution(pick:Pick<CloudPuzzle,'size'|'rows'|'cols'>,solution:number[]):string[]{
 const errors:string[]=[];const n=pick.size;
 if(solution.length!==n*n||solution.some(v=>v!==0&&v!==1))return ['Solution must be a binary square grid.'];
 const rows=Array.from({length:n},(_,r)=>solution.slice(r*n,(r+1)*n).reduce((a,b)=>a+b,0));
 const cols=Array.from({length:n},(_,c)=>solution.filter((_,i)=>i%n===c).reduce((a,b)=>a+b,0));
 if(rows.some((v,i)=>v!==pick.rows[i])||cols.some((v,i)=>v!==pick.cols[i]))errors.push('Row or column totals do not match.');
 const seen=new Set<number>();
 for(let i=0;i<n*n;i++)if(solution[i]&&!seen.has(i)){
  const component:number[]=[],stack=[i];seen.add(i);
  while(stack.length){const cell=stack.pop()!,r=Math.floor(cell/n),c=cell%n;component.push(cell);
   for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;const rr=r+dr,cc=c+dc,j=rr*n+cc;if(rr>=0&&rr<n&&cc>=0&&cc<n&&solution[j]&&!seen.has(j)){seen.add(j);stack.push(j);}}
  }
  const rs=component.map(x=>Math.floor(x/n)),cs=component.map(x=>x%n),minR=Math.min(...rs),maxR=Math.max(...rs),minC=Math.min(...cs),maxC=Math.max(...cs);
  const area=(maxR-minR+1)*(maxC-minC+1);
  if(maxR-minR+1<2||maxC-minC+1<2||area!==component.length)errors.push('Every cloud must be a solid rectangle at least 2 by 2, and clouds cannot touch.');
 }
 return errors;
}
export function generateCloudPuzzle(difficulty:CloudDifficulty,seed:number):CloudPuzzle{
 const preset=CLOUD_DIFFICULTIES[difficulty],n=preset.size,rng=random(seed);
 for(let attempt=0;attempt<100;attempt++){
  const solution=Array(n*n).fill(0) as number[],rectangles:number[][]=[];
  const wanted=preset.clouds[0]+Math.floor(rng()*(preset.clouds[1]-preset.clouds[0]+1));
  for(let tries=0;tries<250&&rectangles.length<wanted;tries++){
   const h=2+Math.floor(rng()*Math.min(preset.maxRect-1,n-1)),w=2+Math.floor(rng()*Math.min(preset.maxRect-1,n-1));
   const r=Math.floor(rng()*(n-h+1)),c=Math.floor(rng()*(n-w+1));
   const cells=Array.from({length:h*w},(_,k)=>(r+Math.floor(k/w))*n+c+k%w);
   if(cells.some(i=>solution[i])||rectangles.some(rect=>touches(cells,rect,n)))continue;
   cells.forEach(i=>solution[i]=1);rectangles.push(cells);
  }
  if(rectangles.length<wanted)continue;
  const rows=Array.from({length:n},(_,r)=>solution.slice(r*n,(r+1)*n).reduce((a,b)=>a+b,0));
  const cols=Array.from({length:n},(_,c)=>solution.filter((_,i)=>i%n===c).reduce((a,b)=>a+b,0));
  const puzzle:CloudPuzzle={id:'clouds-'+difficulty.toLowerCase()+'-'+seed,name:difficulty+' '+String(seed).padStart(2,'0'),size:n,rows,cols,difficulty,source:'generated',solution};
  if(validateCloudSolution(puzzle,solution).length===0&&countCloudSolutions(puzzle,2,750000)===1)return puzzle;
 }
 throw new Error('Could not generate a valid Clouds puzzle for this seed.');
}
export function generateCloudCatalogue():CloudPuzzle[]{
 const result=[...importedCloudPuzzles];
 (Object.keys(CLOUD_DIFFICULTIES) as CloudDifficulty[]).forEach((difficulty,index)=>{
  for(let i=0;i<3;i++)result.push(generateCloudPuzzle(difficulty,7100+index*100+i));
 });
 return result;
}
export function isCloudBoardSolved(puzzle:CloudPuzzle,marks:number[]):boolean{
 const solution=marks.map(v=>v===1?1:0);
 return validateCloudSolution(puzzle,solution).length===0;
}
/** Count valid rectangle-cloud solutions from row and column totals. Returns -1 when the node budget is exhausted before the search proves 0/1/2 solutions. */
export function countCloudSolutions(pick:Pick<CloudPuzzle,'size'|'rows'|'cols'>,limit=2,maxNodes=750000):number{
 const n=pick.size,grid=Array(n*n).fill(0) as number[],rowCounts=Array(n).fill(0) as number[],colCounts=Array(n).fill(0) as number[];
 const rectangles:number[][]=[];
 let found=0,nodes=0;
 const canStillFit=(next:number)=>{
  for(let r=0;r<n;r++){let remaining=0;for(let c=0;c<n;c++)if(r*n+c>=next&&!grid[r*n+c])remaining++;if(rowCounts[r]>pick.rows[r]||rowCounts[r]+remaining<pick.rows[r])return false;}
  for(let c=0;c<n;c++){let remaining=0;for(let r=0;r<n;r++)if(r*n+c>=next&&!grid[r*n+c])remaining++;if(colCounts[c]>pick.cols[c]||colCounts[c]+remaining<pick.cols[c])return false;}
  return true;
 };
 const visit=(index:number)=>{
  if(found>=limit||++nodes>maxNodes)return;
  while(index<n*n&&grid[index])index++;
  if(!canStillFit(index))return;
  if(index===n*n){if(rowCounts.every((v,i)=>v===pick.rows[i])&&colCounts.every((v,i)=>v===pick.cols[i]))found++;return;}
  // This cell is water.
  visit(index+1);
  if(found>=limit)return;
  // Or it is the top-left corner of a cloud. Every cloud is placed once,
  // in top-left order, so this search does not count permutations.
  const r=Math.floor(index/n),c=index%n;
  for(let h=2;r+h<=n&&found<limit;h++)for(let w=2;c+w<=n&&found<limit;w++){
   const cells=Array.from({length:h*w},(_,k)=>(r+Math.floor(k/w))*n+c+k%w);
   if(cells.some(i=>grid[i])||rectangles.some(rect=>touches(cells,rect,n)))continue;
   const addRows=Array(n).fill(0) as number[],addCols=Array(n).fill(0) as number[];
   for(const i of cells){addRows[Math.floor(i/n)]++;addCols[i%n]++;}
   if(addRows.some((v,i)=>rowCounts[i]+v>pick.rows[i])||addCols.some((v,i)=>colCounts[i]+v>pick.cols[i]))continue;
   cells.forEach(i=>{grid[i]=1;rowCounts[Math.floor(i/n)]++;colCounts[i%n]++;});
   rectangles.push(cells);
   if(canStillFit(index+1))visit(index+1);
   rectangles.pop();
   cells.forEach(i=>{grid[i]=0;rowCounts[Math.floor(i/n)]--;colCounts[i%n]--;});
  }
 };
 visit(0);
 return nodes>maxNodes&&found<limit?-1:found;
}
