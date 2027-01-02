import {writeFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {generatePuzzle} from '../src/generator.ts';
import {generatedPuzzles as existingPuzzles} from '../src/generatedPuzzles.ts';
import {countSolutions,validatePuzzle,isLogicallySolvable} from '../src/logic.ts';
import {generateFutoshiki} from '../src/futoshikiGenerator.ts';

const levels=['Beginner','Easy','Medium','Hard','Expert'] as const;
const generated=[];
const started=performance.now();
const log=(message:string)=>console.log(`[${((performance.now()-started)/1000).toFixed(1)}s] ${message}`);

for(const kind of ['classic','killer'] as const){
 for(const difficulty of levels){
  const variants=['standard'] as const;
  for(const variant of variants){
  for(let n=0;n<2;n++){
   const label=`${kind} ${variant} ${difficulty} #${n+1}`;
   const puzzleStarted=performance.now();
   log(`Starting ${label}`);
   const seed=Date.now()+generated.length*7919;
   const p=generatePuzzle({kind,difficulty,variant,seed,maxAttempts:250});
   const errors=validatePuzzle(p);
   if(errors.length||countSolutions(p,2)!==1||(kind==='killer'&&variant==='standard'&&!isLogicallySolvable(p)))throw new Error('Sudoku validation failed '+label+': '+errors.join('; '));
   generated.push({...p,id:(kind==='killer'&&variant==='extreme'?'killer-extreme':kind)+'-'+difficulty.toLowerCase()+'-'+(n+1),showInApp:true,tags:['generated']});
   log(`Finished ${label} in ${((performance.now()-puzzleStarted)/1000).toFixed(1)}s`);
  }
  }
 }
}
const existingExtreme=existingPuzzles.filter(p=>p.cages.length>0).map(p=>({...p,id:p.id.replace(/^killer-/,'killer-extreme-')}));
generated.push(...existingExtreme);
await writeFile(new URL('../src/generatedPuzzles.ts',import.meta.url),'import type {Puzzle} from \'./types\';\n\n// Generated and validated in GitHub Actions.\nexport const generatedPuzzles: (Puzzle & {showInApp:boolean;tags:(\'default\'|\'generated\'|\'archived\')[];createdAt?:string})[] = '+JSON.stringify(generated,null,2)+';\n');
log('Sudoku catalogue written');

const futos=[];
for(const size of [5,8] as const){
 for(const difficulty of levels){
  for(let n=0;n<2;n++){
   const label=`Futoshiki ${size}x${size} ${difficulty} #${n+1}`;
   const puzzleStarted=performance.now();
   log(`Starting ${label}`);
   const seed=Date.now()+futos.length*104729+size*31;
   const p=generateFutoshiki(size,difficulty,seed);
   futos.push({...p,id:'futoshiki-'+size+'-'+difficulty.toLowerCase()+'-'+(n+1)});
   log(`Finished ${label} in ${((performance.now()-puzzleStarted)/1000).toFixed(1)}s`);
  }
 }
}
await writeFile(new URL('../src/generatedFutoshiki.ts',import.meta.url),'import type {FutoPuzzle} from \'./futoshikiGenerator\';\n\n// Generated and uniqueness-checked in GitHub Actions.\nexport const generatedFutoshiki: FutoPuzzle[] = '+JSON.stringify(futos,null,2)+';\n');
log(`Complete: ${generated.length} Sudoku and ${futos.length} Futoshiki puzzles`);
