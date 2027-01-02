import {describe,it,expect} from 'vitest';
import {CLOUD_DIFFICULTIES,generateCloudCatalogue,generateCloudPuzzle,importedCloudPuzzles,validateCloudSolution,countCloudSolutions} from '../src/cloudGenerator';
describe('Clouds puzzle generator and imported magazine puzzles',()=>{
 it('imports both 10x10 magazine puzzles with balanced row and column totals',()=>{
  expect(importedCloudPuzzles).toHaveLength(2);
  for(const p of importedCloudPuzzles){expect(p.size).toBe(10);expect(p.rows.reduce((a,b)=>a+b,0)).toBe(p.cols.reduce((a,b)=>a+b,0));expect(p.rows).toHaveLength(10);expect(p.cols).toHaveLength(10);}
 });
 it('generates valid rectangle clouds for every difficulty',()=>{
  for(const d of Object.keys(CLOUD_DIFFICULTIES) as (keyof typeof CLOUD_DIFFICULTIES)[]){const p=generateCloudPuzzle(d,8123+d.length);expect(p.size).toBe(CLOUD_DIFFICULTIES[d].size);expect(validateCloudSolution(p,p.solution||[])).toEqual([]);}
 });
 it('proves exactly one solution for every imported and generated catalogue record',()=>{
  const catalogue=generateCloudCatalogue();
  expect(catalogue.length).toBeGreaterThan(0);
  for(const p of catalogue){
   const count=countCloudSolutions(p,2,750000);
   expect(count,`${p.id}: 0=unsatisfiable, 1=unique, 2=multiple, -1=unknown`).toBe(1);
  }
 });
 it('reports unknown rather than unique when the search budget is exhausted',()=>{const p=generateCloudPuzzle('Beginner',8123);expect(countCloudSolutions(p,2,1)).toBe(-1);});
 it('generates a deterministic catalogue with every difficulty represented',()=>{
  const a=generateCloudCatalogue(),b=generateCloudCatalogue();
  expect(a.map(p=>p.id)).toEqual(b.map(p=>p.id));
  for(const d of Object.keys(CLOUD_DIFFICULTIES))expect(a.filter(p=>p.difficulty===d).length).toBeGreaterThanOrEqual(3);
 });
});