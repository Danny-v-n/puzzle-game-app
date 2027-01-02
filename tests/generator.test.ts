import {describe,it,expect} from 'vitest';
import {generatePuzzle,analyzeDifficulty,DIFFICULTY_PRESETS} from '../src/generator';
import {countSolutions,validatePuzzle} from '../src/logic';
import {getDefaultPuzzles,getPuzzleDatabase} from '../src/puzzleDatabase';

describe('parameterized puzzle generation',()=>{
 it('generates a valid uniquely solvable classic puzzle from a difficulty preset',()=>{
  const puzzle=generatePuzzle({difficulty:'Beginner',kind:'classic',minClues:45,maxClues:45,seed:12345,maxAttempts:40});
  expect(puzzle.givens.filter(Boolean)).toHaveLength(45);
  expect(validatePuzzle(puzzle)).toEqual([]);
  expect(countSolutions(puzzle,2)).toBe(1);
  expect(puzzle.tags).toContain('generated');
  expect(puzzle.showInApp).toBe(false);
 });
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
  expect(records.some(p=>p.cages.length>0)).toBe(true);
  for(const puzzle of records){
   expect(validatePuzzle(puzzle),puzzle.id).toEqual([]);
   expect(countSolutions(puzzle,2),puzzle.id).toBe(1);
  }
 });
 it('uses only generated repository records and does not restore legacy defaults',()=>{
  const records=getPuzzleDatabase();
  expect(records.length).toBeLessThanOrEqual(20);
  expect(getDefaultPuzzles()).toEqual([]);
  expect(records.every(p=>p.showInApp&&p.tags.includes('generated'))).toBe(true);
 });
 it('reports measurable puzzle parameters without pretending to have a human-technique rating',()=>{
  const puzzle=generatePuzzle({difficulty:'Beginner',kind:'classic',minClues:45,maxClues:45,seed:12345,maxAttempts:40});
  const analysis=analyzeDifficulty(puzzle);
  expect(analysis.clueCount).toBe(45);
  expect(analysis.basis).toBe('configured-generation-parameters');
 });
});
