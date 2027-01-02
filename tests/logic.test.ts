import {describe,it,expect} from 'vitest';
import {countSolutions,isSolved,isValidEntry,validatePuzzle} from '../src/logic';
import {puzzles,classicPuzzles} from '../src/puzzles';
describe('Killer Sudoku puzzle pack',()=>{
 it('contains ten puzzles with two per difficulty and no starting digits',()=>{
  expect(puzzles).toHaveLength(10);
  for(const d of ['Beginner','Easy','Medium','Hard','Expert'])expect(puzzles.filter(p=>p.difficulty===d)).toHaveLength(2);
  for(const p of puzzles)expect(p.givens).toEqual(Array(81).fill(0));
 });
 it('has connected cages and exactly one valid solution for every Killer Sudoku',()=>{
  for(const p of puzzles){expect(validatePuzzle(p)).toEqual([]);expect(countSolutions(p,2)).toBe(1);expect(isSolved(p,p.solution)).toBe(true);}
 });
 it('keeps classic Sudoku as a separate prefilled mode',()=>{
  expect(classicPuzzles).toHaveLength(10);expect(classicPuzzles.every(p=>p.cages.length===0)).toBe(true);
  expect(classicPuzzles.every(p=>p.givens.some(v=>v>0))).toBe(true);
 });
 it('uses distinct cage layouts rather than repeating beginner puzzles as expert puzzles',()=>{
  const signatures=puzzles.map(p=>p.cages.map(c=>[...c.cells].sort((a,b)=>a-b).join(',')).sort().join('|'));
  expect(new Set(signatures).size).toBe(10);
  expect(puzzles[0].difficulty).toBe('Beginner');
  expect(puzzles[8].difficulty).toBe('Expert');
 });
 it('rejects repeated digits across different 3×3 boxes when cells belong to the same cage',()=>{
  const p=puzzles.find(p=>p.cages.some(c=>c.cells.some(a=>c.cells.some(b=>{
   const ar=Math.floor(a/9),ac=a%9,br=Math.floor(b/9),bc=b%9;
   return a!==b&&(Math.floor(ar/3)!==Math.floor(br/3)||Math.floor(ac/3)!==Math.floor(bc/3))&&ar!==br&&ac!==bc;
  }))));
  expect(p).toBeDefined();
  const cage=p!.cages.find(c=>c.cells.some(a=>c.cells.some(b=>{
   const ar=Math.floor(a/9),ac=a%9,br=Math.floor(b/9),bc=b%9;
   return a!==b&&Math.floor(ar/3)!==Math.floor(br/3)&&Math.floor(ac/3)!==Math.floor(bc/3)&&ar!==br&&ac!==bc;
  })))!;
  const pair=cage.cells.flatMap(a=>cage.cells.filter(b=>{
   const ar=Math.floor(a/9),ac=a%9,br=Math.floor(b/9),bc=b%9;
   return a!==b&&Math.floor(ar/3)!==Math.floor(br/3)&&Math.floor(ac/3)!==Math.floor(bc/3)&&ar!==br&&ac!==bc;
  }).map(b=>[a,b] as const))[0];
  expect(pair).toBeDefined();
  const values=Array(81).fill(0);
  values[pair![0]]=p!.solution[pair![0]];
  expect(isValidEntry(p!,values,pair![1],values[pair![0]])).toBe(false);
 });
 it('rejects duplicate digits in rows and cages',()=>{
  const p=puzzles[0],values=Array(81).fill(0);const cage=p.cages[0];
  values[cage.cells[0]]=p.solution[cage.cells[0]];
  expect(isValidEntry(p,values,cage.cells[1],values[cage.cells[0]])).toBe(false);
  const duplicate=[...p.solution];duplicate[1]=duplicate[0];expect(isSolved(p,duplicate)).toBe(false);
 });
});
