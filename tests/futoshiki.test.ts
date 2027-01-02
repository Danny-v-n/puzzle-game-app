import {describe,it,expect} from 'vitest';
import {analyzeFutoshikiDifficulty,FUTO_CLUES,FUTO_INEQUALITY_DENSITY,validateFutoshikiPuzzle} from '../src/futoshikiGenerator';
import {generatedFutoshiki} from '../src/generatedFutoshiki';

const levels=['Beginner','Easy','Medium','Hard','Expert'] as const;

describe('Futoshiki difficulty tester',()=>{
 it('uses both starting clues and inequality coverage',()=>{
  const givens=Array.from({length:25},(_,i)=>i<20?i%5+1:0);
  const manySigns=analyzeFutoshikiDifficulty({size:5,givens,inequalities:Array.from({length:36},(_,i)=>({a:i,b:i+1,sign:'<' as const}))});
  const fewSigns=analyzeFutoshikiDifficulty({size:5,givens,inequalities:[]});
  expect(manySigns.score).toBeLessThan(fewSigns.score);
  expect(manySigns.inequalityCount).toBe(36);
  expect(fewSigns.inequalityCoverage).toBe(0);
 });
 it('assigns the expected level to each configured clue and sign density',()=>{
  for(const size of [5,8] as const){
   const maxEdges=2*size*(size-1);
   levels.forEach(level=>{
    const clueCount=FUTO_CLUES[size][level];
    const inequalityCount=Math.round(maxEdges*FUTO_INEQUALITY_DENSITY[level]);
    const givens=Array.from({length:size*size},(_,i)=>i<clueCount?i%size+1:0);
    const inequalities=Array.from({length:inequalityCount},(_,i)=>({a:i,b:i+1,sign:'<' as const}));
    const result=analyzeFutoshikiDifficulty({size,givens,inequalities});
    expect(result.difficulty, `size ${size}, ${level}`).toBe(level);
   });
  }
 });
 it('makes each successive level use fewer visible inequalities',()=>{
  for(let i=1;i<levels.length;i++){
   expect(FUTO_INEQUALITY_DENSITY[levels[i]]).toBeLessThan(FUTO_INEQUALITY_DENSITY[levels[i-1]]);
  }
 });
 it('validates every shipped puzzle for structure, clue consistency and a unique solution',()=>{\n  expect(generatedFutoshiki.length).toBeGreaterThan(0);\n  for(const puzzle of generatedFutoshiki)expect(validateFutoshikiPuzzle(puzzle),puzzle.id).toEqual([]);\n });\n it('validates every shipped puzzle for structure, clue consistency and a unique solution',()=>{\n  expect(generatedFutoshiki.length).toBeGreaterThan(0);\n  for(const puzzle of generatedFutoshiki)expect(validateFutoshikiPuzzle(puzzle),puzzle.id).toEqual([]);\n });\n it('returns a transparent estimate and the measured inputs',()=>{
  const result=analyzeFutoshikiDifficulty({size:8,givens:Array(64).fill(0),inequalities:[]});
  expect(result.difficulty).toBe('Expert');
  expect(result.clueCount).toBe(0);
  expect(result.basis).toBe('structural-heuristic');
 });
});
