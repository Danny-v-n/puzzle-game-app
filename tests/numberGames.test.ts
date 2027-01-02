import {describe,it,expect} from 'vitest';
import {LEVELS,buildPyramid,validatePyramid,generatePyramid,solvePyramid,generateDarts,solveDarts,validateDarts,generateCalcudoku,solveCalcudoku,validateCalcudoku} from '../src/numberGames';

describe('number puzzle generators and solvers',()=>{
 it('generates valid sum pyramids for every difficulty',()=>{for(const level of LEVELS){const p=generatePyramid(level,42);expect(validatePyramid(p.rows)).toBe(true);expect(solvePyramid(p.rows)).not.toBeNull();expect(p.difficulty).toBe(level);}expect(buildPyramid([1,2,3])).toEqual([[1,2,3],[3,5],[8]]);});
 it('generates solvable ring-darts totals for every difficulty',()=>{for(const level of LEVELS){const p=generateDarts(level,42);expect(validateDarts(p,p.solution)).toBe(true);expect(solveDarts(p.rings,p.targets)).toEqual(p.solution);expect(solveDarts(p.rings,p.targets).every(x=>x.length===3)).toBe(true);expect(p.targets.every((t,i)=>p.solution[i].reduce((s,v,j)=>s+p.rings[j][v],0)===t)).toBe(true);}});
 it('generates valid 8x8 Calcudoku boards and independently solves them',()=>{for(const level of LEVELS){const p=generateCalcudoku(level,42);const solved=solveCalcudoku(p);expect(solved,level).not.toBeNull();expect(validateCalcudoku(p,solved!),level).toBe(true);expect(p.cages.flatMap(c=>c.cells).sort((a,b)=>a-b)).toEqual(Array.from({length:64},(_,i)=>i));}});
 it('is deterministic for a fixed seed',()=>{expect(generatePyramid('Hard',9)).toEqual(generatePyramid('Hard',9));expect(generateDarts('Hard',9)).toEqual(generateDarts('Hard',9));expect(generateCalcudoku('Hard',9)).toEqual(generateCalcudoku('Hard',9));});
});
