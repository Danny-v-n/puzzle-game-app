import type {Puzzle,PuzzleTag} from './types';
import {puzzles,classicPuzzles} from './puzzles';
import {generatePuzzle,type GenerationParameters} from './generator';
import {countSolutions,validatePuzzle} from './logic';

export type PuzzleRecord=Puzzle&{showInApp:boolean;tags:PuzzleTag[];createdAt?:string};
const STORAGE_KEY='puzzle-club:puzzle-database:v1';
const initial: PuzzleRecord[]=[...puzzles,...classicPuzzles].map((p)=>({...p,showInApp:true,tags:['default']}));
function clone<T>(value:T):T{return JSON.parse(JSON.stringify(value)) as T;}
export function getPuzzleDatabase():PuzzleRecord[]{
 if(typeof localStorage==='undefined')return clone(initial);
 try{const saved=localStorage.getItem(STORAGE_KEY);if(!saved)return clone(initial);const records=JSON.parse(saved) as PuzzleRecord[];return Array.isArray(records)?records:clone(initial);}
 catch{return clone(initial);}
}
export function savePuzzleDatabase(records:PuzzleRecord[]):void{
 if(typeof localStorage!=='undefined')localStorage.setItem(STORAGE_KEY,JSON.stringify(records));
}
export function addPuzzleToDatabase(puzzle:Puzzle,showInApp=false,tags:PuzzleTag[]=['generated']):PuzzleRecord{
 const records=getPuzzleDatabase();
 const id=puzzle.id==='generated-pending'?`generated-${Date.now().toString(36)}`:puzzle.id;
 if(records.some(record=>record.id===id))throw new Error(`Puzzle id already exists: ${id}`);
 const record:PuzzleRecord={...clone(puzzle),id,showInApp,tags:[...new Set(tags)],createdAt:new Date().toISOString()};
 savePuzzleDatabase([...records,record]);return record;
}
export function updatePuzzleVisibility(id:string,showInApp:boolean):PuzzleRecord[]{
 const records=getPuzzleDatabase().map(p=>p.id===id?{...p,showInApp}:p);savePuzzleDatabase(records);return records;
}
export function getVisiblePuzzles():PuzzleRecord[]{return getPuzzleDatabase().filter(p=>p.showInApp);}
export function getDefaultPuzzles():PuzzleRecord[]{return getPuzzleDatabase().filter(p=>p.tags.includes('default'));}

export function generateAndStorePuzzle(options:GenerationParameters,showInApp=false):PuzzleRecord{
 const puzzle=generatePuzzle(options);
 const errors=validatePuzzle(puzzle);
 if(errors.length||countSolutions(puzzle,2)!==1)throw new Error('Generated puzzle failed validation: '+(errors.join('; ')||'solution count is not one'));
 return addPuzzleToDatabase(puzzle,showInApp,['generated']);
}
