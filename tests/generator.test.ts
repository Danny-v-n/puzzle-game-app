import {describe,it,expect} from 'vitest';
import {analyzeDifficulty,DIFFICULTY_PRESETS} from '../src/generator';
import {countSolutions,validatePuzzle,isLogicallySolvable} from '../src/logic';
import {getDefaultPuzzles,getPuzzleDatabase} from '../src/puzzleDatabase';

describe('puzzle generation and catalogue quality',()=>{
 it('defines progressively harder Sudoku generation presets',()=>{
  const levels=['Beginner','Easy','Medium','Hard','Expert'] as const;
  for(let i=1;i<levels.length;i++){
   expect(DIFFICULTY_PRESETS[levels[i]].minClues).toBeLessThan(DIFFICULTY_PRESETS[levels[i-1]].minClues);
   expect(DIFFICULTY_PRESETS[levels[i]].maxCageSize).toBeGreaterThanOrEqual(DIFFICULTY_PRESETS[levels[i-1]].maxCageSize);
  }
 });
 it('ships only unique valid generated Sudoku puzzles',()=>{
  const records=getPuzzleDatabase();
  expect(records.length).toBeGreaterThan(0);
  const solutionKeys=records.map(p=>p.solution.join(''));expect(new Set(solutionKeys).size).toBe(solutionKeys.length);
  expect(records.some(p=>p.cages.length>0)).toBe(true);
  for(const puzzle of records)expect(validatePuzzle(puzzle),puzzle.id).toEqual([]);
  const representatives=[records.find(p=>p.cages.length===0),records.find(p=>p.cages.length>0)].filter((p):p is NonNullable<typeof p>=>!!p);
  expect(representatives).toHaveLength(2);
  for(const puzzle of representatives)expect(countSolutions(puzzle,2),puzzle.id).toBe(1);
  const standard=records.filter(p=>p.id.startsWith('killer-')&&!p.id.startsWith('killer-extreme-'));
  const extreme=records.filter(p=>p.id.startsWith('killer-extreme-'));
  if(standard.length||extreme.length){
   expect(standard.length).toBeGreaterThan(0);expect(extreme.length).toBeGreaterThan(0);
   for(const puzzle of standard){expect(puzzle.givens.some(Boolean),puzzle.id).toBe(true);expect(countSolutions(puzzle,2),puzzle.id).toBe(1);expect(isLogicallySolvable(puzzle),puzzle.id).toBe(true);}
   for(const puzzle of extreme){expect(puzzle.givens.some(Boolean),puzzle.id).toBe(false);expect(countSolutions(puzzle,2),puzzle.id).toBe(1);}
  }
 });
 it('uses only generated repository records and does not restore legacy defaults',()=>{
  const records=getPuzzleDatabase();
  expect(records.length).toBeLessThanOrEqual(30);
  expect(getDefaultPuzzles()).toEqual([]);
  expect(records.every(p=>p.showInApp&&p.tags.includes('generated'))).toBe(true);
 });
 it('reports measurable puzzle parameters without pretending to have a human-technique rating',()=>{
  const puzzle=getPuzzleDatabase()[0];
  const analysis=analyzeDifficulty(puzzle);
  expect(analysis.clueCount).toBe(puzzle.givens.filter(Boolean).length);
  expect(analysis.basis).toBe('configured-generation-parameters');
 });
});
