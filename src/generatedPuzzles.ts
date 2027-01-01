import type {Puzzle} from './types';

// Generated puzzles are committed here by the manual GitHub Actions workflow.
export const generatedPuzzles: (Puzzle & {showInApp:boolean;tags:('default'|'generated'|'archived')[];createdAt?:string})[] = [];
