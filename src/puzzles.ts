import type {Puzzle,Difficulty,Cage} from './types';
const solution=Array.from({length:81},(_,i)=>((Math.floor(i/9)*3+Math.floor(Math.floor(i/9)/3)+i%9)%9)+1);
const counts:Record<Difficulty,number>={Beginner:43,Easy:37,Medium:32,Hard:27,Expert:23};
const difficulties:Difficulty[]=['Beginner','Beginner','Easy','Easy','Medium','Medium','Hard','Hard','Expert','Expert'];
function makeCages():Cage[]{const cages:Cage[]=[];let id=0;for(let r=0;r<9;r++){for(let c=0;c<9;c+=3){const cells=[r*9+c,r*9+c+1,r*9+c+2];cages.push({id:id++,cells,sum:cells.reduce((s,n)=>s+solution[n],0)});}}return cages;}
function makePuzzle(index:number):Puzzle{const difficulty=difficulties[index];const target=counts[difficulty];const order=Array.from({length:81},(_,i)=>(i*37+index*19)%81);const givens=Array(81).fill(0);for(let i=0;i<target;i++)givens[order[i]]=solution[order[i]];return{id:'som-'+String(index+1).padStart(2,'0'),difficulty,givens,solution:[...solution],cages:makeCages()};}
export const puzzles=Array.from({length:10},(_,i)=>makePuzzle(i));
