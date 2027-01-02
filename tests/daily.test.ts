import {describe,it,expect} from 'vitest';
import {dailyWordForDate,VALID_WORDS,WORD_ATTEMPTS} from '../src/wordDictionary';

describe('daily word challenge',()=>{
 it('returns the same valid answer for the same date',()=>{
  const first=dailyWordForDate('2027-01-02');
  expect(dailyWordForDate('2027-01-02')).toBe(first);
  expect(VALID_WORDS.has(first)).toBe(true);
  expect(first).toMatch(/^[A-Z]{5}$/);
 });
 it('uses a distinct attempt budget for every Wordle difficulty',()=>{
  expect(WORD_ATTEMPTS).toEqual({Beginner:8,Easy:7,Medium:6,Hard:5,Expert:4});
 });
});
