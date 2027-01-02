import type {Puzzle,PuzzleTag} from './types';
import {generatedPuzzles} from './generatedPuzzles';
export type PuzzleRecord=Puzzle & {showInApp:boolean;tags:PuzzleTag[];createdAt?:string};
// The committed generated catalogue is the source of truth. No puzzle generation or edits happen on-device.
export function getPuzzleDatabase():PuzzleRecord[]{return generatedPuzzles;}
export function getVisiblePuzzles():PuzzleRecord[]{return generatedPuzzles.filter(p=>p.showInApp);}
export function getDefaultPuzzles():PuzzleRecord[]{return generatedPuzzles.filter(p=>p.tags.includes('default'));}
