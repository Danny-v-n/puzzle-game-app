import {readFile,writeFile} from 'node:fs/promises';
import {generatePuzzle} from '../src/generator.ts';
import {countSolutions,validatePuzzle} from '../src/logic.ts';

const difficulty=process.env.PUZZLE_DIFFICULTY??'Medium';
const kind=process.env.PUZZLE_KIND??'killer';
const count=Number(process.env.PUZZLE_COUNT??1);
const showInApp=process.env.SHOW_IN_APP==='true';
const allowed=['Beginner','Easy','Medium','Hard','Expert'];
if(!allowed.includes(difficulty))throw new Error('Unsupported difficulty: '+difficulty);
if(!['classic','killer'].includes(kind))throw new Error('Unsupported puzzle kind: '+kind);
if(!Number.isInteger(count)||count<1||count>25)throw new Error('PUZZLE_COUNT must be between 1 and 25.');

const path=new URL('../src/generatedPuzzles.ts',import.meta.url);
const current=await readFile(path,'utf8');
const records=[];
for(let i=0;i<count;i++){
 const seed=Date.now()+i*7919;
 const puzzle=generatePuzzle({difficulty:difficulty as any,kind:kind as any,seed,maxAttempts:300});
 const errors=validatePuzzle(puzzle);
 const solutions=countSolutions(puzzle,2);
 if(errors.length||solutions!==1)throw new Error('Rejected generated puzzle: '+(errors.join('; ')||'solution count '+solutions));
 const id='generated-'+kind+'-'+difficulty.toLowerCase()+'-'+seed.toString(36);
 records.push({...puzzle,id,showInApp,tags:['generated'],createdAt:new Date().toISOString()});
}
const match=current.match(/export const generatedPuzzles: PuzzleRecord\[\] = (\[[\s\S]*?\]);\s*$/);
if(!match)throw new Error('Could not parse src/generatedPuzzles.ts; refusing to overwrite it.');
const existing=JSON.parse(match[1]);
const ids=new Set(existing.map((p:any)=>p.id));
for(const p of records){if(ids.has(p.id))throw new Error('Duplicate puzzle id: '+p.id);existing.push(p);}
const output='import type {PuzzleRecord} from \'./puzzleDatabase\';\n\n// Generated puzzles are committed here by the manual GitHub Actions workflow.\nexport const generatedPuzzles: PuzzleRecord[] = '+JSON.stringify(existing,null,2)+';\n';
await writeFile(path,output,'utf8');
console.log(JSON.stringify({generated:records.map(p=>({id:p.id,difficulty:p.difficulty,showInApp:p.showInApp,tags:p.tags})),total:existing.length},null,2));
