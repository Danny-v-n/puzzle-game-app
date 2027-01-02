import {describe,it,expect} from 'vitest';
import {analyzeFutoshikiDifficulty} from '../src/futoshikiGenerator';

describe('Futoshiki difficulty tester',()=>{
 it('uses both starting clues and inequality coverage',()=>{
  const manySigns=analyzeFutoshikiDifficulty({size:5,givens:Array(25).fill(0).map((_,i)=>i<20?i%5+1:0),inequalities:Array.from({length:36},(_,i)=>({a:i%25,b:(i+1)%25,sign:'<' as const}))});
  const fewSigns=analyzeFutoshikiDifficulty({size:5,givens:Array(25).fill(0).map((_,i)=>i<20?i%5+1:0),inequalities:[]});
  expect(manySigns.score).toBeLessThan(fewSigns.score);
  expect(manySigns.inequalityCount).toBe(36);
  expect(fewSigns.inequalityCoverage).toBe(0);
 });
 it('returns a transparent estimate and the measured inputs',()=>{
  const result=analyzeFutoshikiDifficulty({size:8,givens:Array(64).fill(0),inequalities:[]});
  expect(result.difficulty).toBe('Expert');
  expect(result.clueCount).toBe(0);
  expect(result.basis).toBe('structural-heuristic');
 });
});
