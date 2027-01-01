import {writeFile,readFile} from 'node:fs/promises';
import {generatePuzzle} from '../src/generator.ts';
import {countSolutions,validatePuzzle} from '../src/logic.ts';
import {generateFutoshiki} from '../src/futoshikiGenerator.ts';
const levels=['Beginner','Easy','Medium','Hard','Expert'] as const;
const generated=[];
for(const kind of ['classic','killer'] as const)for(const difficulty of levels)for(let n=0;n<2;n++){
 const seed=Date.now()+generated.length*7919;
 const p=generatePuzzle({kind,difficulty,seed,maxAttempts:500});
 const errors=validatePuzzle(p);
 if(errors.length||countSolutions(p,2)!==1)throw new Error('Sudoku validation failed '+kind+' '+difficulty+': '+errors.join('; '));
 generated.push({...p,id:kind+'-'+difficulty.toLowerCase()+'-'+(n+1),showInApp:true,tags:['generated']});
}
const old=await readFile(new URL('../src/generatedPuzzles.ts',import.meta.url),'utf8');
const match=old.match(/export const generatedPuzzles: PuzzleRecord\[\] = (\[[\s\S]*?\]);\s*$/);
if(!match)throw new Error('Cannot parse generatedPuzzles.ts');
const records=generated;
await writeFile(new URL('../src/generatedPuzzles.ts',import.meta.url),'import type {PuzzleRecord} from \'./puzzleDatabase\';\n\n// Generated and validated in GitHub Actions.\nexport const generatedPuzzles: PuzzleRecord[] = '+JSON.stringify(records,null,2)+';\n');
const futos=[];
for(const size of [5,8] as const)for(const difficulty of levels)for(let n=0;n<2;n++){
 const seed=Date.now()+futos.length*104729+size*31;
 const p=generateFutoshiki(size,difficulty,seed);
 futos.push({...p,id='futoshiki-'+size+'-'+difficulty.toLowerCase()+'-'+(n+1)});
}
await writeFile(new URL('../src/generatedFutoshiki.ts',import.meta.url),'import type {FutoPuzzle} from \'./futoshikiGenerator\';\n\n// Generated and uniqueness-checked in GitHub Actions.\nexport const generatedFutoshiki: FutoPuzzle[] = '+JSON.stringify(futos,null,2)+';\n');
console.log(JSON.stringify({sudoku:generated.length,futoshiki:futos.length,wordDictionary:'repository list; random selection per new game'}));
