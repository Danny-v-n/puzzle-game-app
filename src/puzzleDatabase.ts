import type {Puzzle,PuzzleTag} from './types';
import {puzzles,classicPuzzles} from './puzzles';
import {generatedPuzzles} from './generatedPuzzles';

export type PuzzleRecord=Puzzle&{showInApp:boolean;tags:PuzzleTag[];createdAt?:string};
// This is a repository-backed catalogue. Generation and catalogue edits happen in GitHub,
// never in the browser or on a player's device.
const defaults: PuzzleRecord[]=[...puzzles,...classicPuzzles].map(p=>({...p,showInApp:true,tags:['default']}));
export function getPuzzleDatabase():PuzzleRecord[]{return [...defaults,...generatedPuzzles];}
export function getVisiblePuzzles():PuzzleRecord[]{return getPuzzleDatabase().filter(p=>p.showInApp);}
export function getDefaultPuzzles():PuzzleRecord[]{return getPuzzleDatabase().filter(p=>p.tags.includes('default'));}
