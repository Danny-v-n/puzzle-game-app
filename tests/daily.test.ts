import {describe,it,expect} from 'vitest';
import {dailyWordForDate,DAILY_WORDS,VALID_WORDS,WORD_ATTEMPTS} from '../src/wordDictionary';

describe('daily word challenge',()=>{
 it('returns the same valid answer for the same date',()=>{
  const first=dailyWordForDate('2027-01-02');
  expect(dailyWordForDate('2027-01-02')).toBe(first);
  expect(VALID_WORDS.has(first)).toBe(true);
  expect(first).toMatch(/^[A-Z]{5}$/);
 });
 it('provides 365 distinct valid daily answers',()=>{
  expect(DAILY_WORDS).toHaveLength(365);
  expect(new Set(DAILY_WORDS).size).toBe(365);
  expect(DAILY_WORDS.every(word=>VALID_WORDS.has(word))).toBe(true);
 });
 it('assigns a different word to each of 365 consecutive dates',()=>{
  const dates=Array.from({length:365},(_,i)=>new Date(Date.UTC(2027,0,1+i)).toISOString().slice(0,10));
  expect(new Set(dates.map(dailyWordForDate)).size).toBe(365);
  expect(dailyWordForDate('2027-01-01')).toBe(DAILY_WORDS[0]);
  expect(dailyWordForDate('2027-12-31')).toBe(DAILY_WORDS[364]);
 });
 it('uses a distinct attempt budget for every Wordle difficulty',()=>{
  expect(WORD_ATTEMPTS).toEqual({Beginner:8,Easy:7,Medium:6,Hard:5,Expert:4});
 });
});
