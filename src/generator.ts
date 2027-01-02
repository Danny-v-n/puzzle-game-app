import type {Difficulty,Puzzle,Cage} from './types';
import {countSolutions,validatePuzzle,isLogicallySolvable} from './logic';

export type GenerationParameters={
  difficulty:Difficulty;
  kind:'classic'|'killer';
  variant?:'standard'|'extreme';
  minClues?:number;
  maxClues?:number;
  minCageSize?:number;
  maxCageSize?:number;
  maxAttempts?:number;
  seed?:number;
};
export type DifficultyAnalysis={difficulty:Difficulty;score:number;clueCount:number;cageCount:number;averageCageSize:number;basis:'configured-generation-parameters'};

type DifficultyPreset={minClues:number;maxClues:number;minCageSize:number;maxCageSize:number};
export const DIFFICULTY_PRESETS:Record<Difficulty,DifficultyPreset>={
 Beginner:{minClues:42,maxClues:48,minCageSize:2,maxCageSize:3},
 Easy:{minClues:36,maxClues:41,minCageSize:2,maxCageSize:3},
 Medium:{minClues:31,maxClues:35,minCageSize:2,maxCageSize:4},
 Hard:{minClues:27,maxClues:30,minCageSize:2,maxCageSize:5},
 Expert:{minClues:23,maxClues:26,minCageSize:2,maxCageSize:5}
};
// Standard valid Sudoku pattern: (row * 3 + floor(row / 3) + column) mod 9.
const base=Array.from({length:81},(_,i)=>((Math.floor(i/9)%3)*3+Math.floor(i/27)+(i%9))%9);
function rng(seed:number){let state=seed>>>0;return()=>{state=(state+0x6D2B79F5)|0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
function shuffled<T>(items:T[],random:()=>number):T[]{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function makeSolution(random:()=>number):number[]{
 const bands=shuffled([0,1,2],random),stacks=shuffled([0,1,2],random);
 const rows=bands.flatMap(b=>shuffled([0,1,2],random).map(r=>b*3+r));
 const cols=stacks.flatMap(s=>shuffled([0,1,2],random).map(c=>s*3+c));
 const digits=shuffled([1,2,3,4,5,6,7,8,9],random);
 return rows.flatMap(r=>cols.map(c=>digits[base[r*9+c]]));
}
function makeCages(solution:number[],minSize:number,maxSize:number,random:()=>number):Cage[]{
 const remaining:number[]=Array.from({length:81},(_,i)=>i),position=Int16Array.from({length:81},(_,i)=>i),cages:Cage[]=[];
 const remove=(cell:number)=>{
  const at=position[cell];if(at<0)return;
  const last=remaining.pop()!;if(at<remaining.length){remaining[at]=last;position[last]=at;}position[cell]=-1;
 };
 while(remaining.length){
  const start=remaining[Math.floor(random()*remaining.length)],cells=[start];remove(start);
  const target=minSize+Math.floor(random()*(maxSize-minSize+1));
  while(cells.length<target){
   const frontier:number[]=[],seen=new Set<number>();
   for(const cell of cells){
    const row=Math.floor(cell/9),col=cell%9;
    for(const next of [row?cell-9:-1,row<8?cell+9:-1,col?cell-1:-1,col<8?cell+1:-1]){
     if(next>=0&&position[next]>=0&&!seen.has(next)&&!cells.some(existing=>solution[existing]===solution[next])){
      seen.add(next);frontier.push(next);
     }
    }
   }
   if(!frontier.length)break;
   const next=frontier[Math.floor(random()*frontier.length)];
   cells.push(next);remove(next);
  }
  if(cells.length<minSize){
   if(cells.length!==1)return [];
   const adjacent=cages.find(c=>c.cells.length<maxSize&&c.cells.some(cell=>
    Math.abs(Math.floor(cell/9)-Math.floor(start/9))+Math.abs(cell%9-start%9)===1
   )&&!c.cells.some(cell=>solution[cell]===solution[start]));
   if(!adjacent)return [];
   adjacent.cells.push(start);adjacent.sum+=solution[start];
   continue;
  }
  cages.push({id:cages.length,cells,sum:cells.reduce((sum,cell)=>sum+solution[cell],0)});
 }
 return cages;
}
export function analyzeDifficulty(p:Puzzle):DifficultyAnalysis{
 const clueCount=p.givens.filter(Boolean).length,cageCount=p.cages.length,averageCageSize=cageCount?81/cageCount:0;
 const presetEntries=(Object.entries(DIFFICULTY_PRESETS) as [Difficulty,typeof DIFFICULTY_PRESETS.Beginner][]);
 const ranked=presetEntries.map(([difficulty,v])=>({difficulty,score:Math.abs(clueCount-(v.minClues+v.maxClues)/2)+(p.cages.length?Math.abs(averageCageSize-(v.minCageSize!+v.maxCageSize!)/2)*1.5:0)})).sort((a,b)=>a.score-b.score);
 return{difficulty:ranked[0].difficulty,score:Math.round(ranked[0].score*100)/100,clueCount,cageCount,averageCageSize:Math.round(averageCageSize*100)/100,basis:'configured-generation-parameters'};
}
export function generatePuzzle(options:GenerationParameters):Puzzle{
 const preset=DIFFICULTY_PRESETS[options.difficulty],minClues=options.minClues??preset.minClues,maxClues=options.maxClues??preset.maxClues;
 if(options.kind==='classic'&&(minClues<17||maxClues>81||minClues>maxClues))throw new Error('Invalid clue range; use 17–81 clues.');
 const minCageSize=options.minCageSize??preset.minCageSize,maxCageSize=options.maxCageSize??preset.maxCageSize;
 if(options.kind==='killer'&&(minCageSize<2||maxCageSize>5||minCageSize>maxCageSize))throw new Error('Killer Sudoku cages must contain between 2 and 5 cells.');
 const random=rng(options.seed??Date.now()),attempts=options.maxAttempts??120;
 for(let attempt=0;attempt<attempts;attempt++){
  const solution=makeSolution(random),cages=options.kind==='killer'?makeCages(solution,minCageSize,maxCageSize,random):[];
  if(options.kind==='killer'&&(!cages.length||cages.some(c=>c.cells.length<minCageSize||c.cells.length>maxCageSize)))continue;
  const givens=options.kind==='killer'&&options.variant==='extreme'?Array(81).fill(0):[...solution];
  if(options.kind==='classic'||(options.kind==='killer'&&options.variant!=='extreme')){
   const indices=shuffled(Array.from({length:81},(_,i)=>i),random),target=minClues+Math.floor(random()*(maxClues-minClues+1));
   let clueCount=81;
   for(const index of indices){
    if(clueCount<=target)break;
    const previous=givens[index];givens[index]=0;
    const candidate:Puzzle={id:'generated-pending',difficulty:options.difficulty,givens,solution,cages};
    if(countSolutions(candidate,2)!==1)givens[index]=previous;else clueCount--;
   }
   if(clueCount>maxClues)continue;
  }
  const puzzle:Puzzle={id:'generated-pending',difficulty:options.difficulty,givens,solution,cages,showInApp:false,tags:['generated']};
  if(validatePuzzle(puzzle).length===0&&countSolutions(puzzle,2)===1&&(options.kind!=='killer'||options.variant==='extreme'||isLogicallySolvable(puzzle)))return puzzle;
 }
 throw new Error(`Could not generate a unique ${options.kind} ${options.difficulty} puzzle in ${attempts} attempts. Increase maxAttempts or widen the parameter ranges.`);
}
