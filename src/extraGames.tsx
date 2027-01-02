import {useEffect,useMemo,useState} from 'react';
import {ArrowLeft,ChevronRight,RotateCcw,Lightbulb} from 'lucide-react';
import {recordActiveSecond,recordCompletion} from './activity';
import {VALID_WORDS,pickRandomWord,dailyWordForDate} from './wordDictionary';
import {generatedFutoshiki} from './generatedFutoshiki';
import {analyzeFutoshikiDifficulty} from './futoshikiGenerator';

const mascot=window.location.pathname.includes('/professor')?'/puzzle-game-app/professor-approved.webp':'/puzzle-game-app/octo-approved.webp';
type Size=5|8;
type Inequality={a:number;b:number;sign:'<'|'>'};
function makeFutoshiki(size:Size){
 const solution=Array.from({length:size*size},(_,i)=>(Math.floor(i/size)+i%size)%size+1);
 const inequalities:Inequality[]=[];
 for(let r=0;r<size;r++)for(let c=0;c<size;c++){
  const i=r*size+c;
  if(c<size-1&&((r*7+c*3+size)%4!==0)){const j=i+1;inequalities.push({a:i,b:j,sign:solution[i]<solution[j]?'<':'>'});}
  if(r<size-1&&((r*5+c*11+size)%4!==1)){const j=i+size;inequalities.push({a:i,b:j,sign:solution[i]<solution[j]?'<':'>'});}
 }
 const givens=Array(size*size).fill(0) as number[];
 for(let r=0;r<size;r++){const c=(r*3+size)%size;givens[r*size+c]=solution[r*size+c];}
 givens[0]=solution[0];givens[size*size-1]=solution[size*size-1];
 return {solution,inequalities,givens};
}
export function FutoshikiGame({size,onBack,onNewPuzzle}:{size:Size;onBack:()=>void;onNewPuzzle:()=>void}){
 const pool=useMemo(()=>generatedFutoshiki.filter(p=>p.size===size&&p.showInApp),[size]);
 const [selectedId,setSelectedId]=useState<string|null>(null);
 const [values,setValues]=useState<number[]>([]);
 const [active,setActive]=useState<number|null>(null);
 const [startedAt,setStartedAt]=useState<number|null>(null);
 const [finishedAt,setFinishedAt]=useState<number|null>(null);
 const [hintsUsed,setHintsUsed]=useState(0);
 const [loadedPuzzleId,setLoadedPuzzleId]=useState<string|null>(null);
 const [tick,setTick]=useState(0);
 const puzzle=pool.find(p=>p.id===selectedId)||null;
 const fallback=useMemo(()=>makeFutoshiki(size),[size]);
 const current=puzzle||fallback;
 const storageKey=selectedId?'puzzle-octo:futoshiki-'+size+'-'+selectedId:'';
 useEffect(()=>{const t=window.setInterval(()=>setTick(x=>x+1),1000);return()=>window.clearInterval(t)},[]);
 useEffect(()=>{setLoadedPuzzleId(null);if(!selectedId)return;let saved:any=null;try{saved=JSON.parse(localStorage.getItem(storageKey)||'null')}catch{}setValues(saved?.values||[...current.givens]);setStartedAt(saved?.startedAt??null);setFinishedAt(saved?.finishedAt??null);setHintsUsed(saved?.hintsUsed??0);setActive(null);setLoadedPuzzleId(selectedId)},[selectedId]);
 useEffect(()=>{if(selectedId&&loadedPuzzleId===selectedId)localStorage.setItem(storageKey,JSON.stringify({values,startedAt,finishedAt,hintsUsed}))},[values,startedAt,finishedAt,hintsUsed,selectedId,storageKey,loadedPuzzleId]);
 const board=values.length===size*size?values:current.givens;
 const invalid=useMemo(()=>{const bad=new Set<number>();for(let i=0;i<board.length;i++)if(!current.givens[i]&&board[i]!==0&&board[i]!==current.solution[i])bad.add(i);return bad;},[board,current]);
 const complete=board.every(Boolean)&&invalid.size===0;
 const elapsed=finishedAt!==null&&startedAt!==null?Math.floor((finishedAt-startedAt)/1000):startedAt!==null?Math.floor((Date.now()-startedAt)/1000):0;
 useEffect(()=>{if(startedAt!==null&&finishedAt===null)recordActiveSecond()},[tick,startedAt,finishedAt]);
 useEffect(()=>{if(complete&&finishedAt!==null&&selectedId)recordCompletion('futoshiki-'+size+'-'+selectedId,Math.floor((finishedAt-(startedAt??finishedAt))/1000))},[complete,finishedAt,selectedId,startedAt,size]);
 const put=(n:number)=>{if(active===null||current.givens[active]||complete)return;const next=[...board];next[active]=n;setValues(next);if(startedAt===null)setStartedAt(Date.now());if(next.every(Boolean)){const bad=new Set<number>();for(let r=0;r<size;r++)for(let col=0;col<size;col++){const i=r*size+col,v=next[i];for(let x=0;x<size;x++){const j=r*size+x,k=x*size+col;if(j!==i&&next[j]===v)bad.add(i);if(k!==i&&next[k]===v)bad.add(i);}}for(const x of current.inequalities)if(x.sign==='<'?next[x.a]>=next[x.b]:next[x.a]<=next[x.b]){bad.add(x.a);bad.add(x.b);}if(!bad.size)setFinishedAt(Date.now());}};
 const hint=()=>{if(complete||hintsUsed>=3)return;const candidates=board.map((v,i)=>!v&&!current.givens[i]?i:-1).filter(i=>i>=0);if(!candidates.length)return;const i=candidates[Math.floor(Math.random()*candidates.length)];const next=[...board];next[i]=current.solution[i];setValues(next);setActive(i);setHintsUsed(v=>v+1);if(startedAt===null)setStartedAt(Date.now());if(next.every(Boolean)&&next.every((value,index)=>value===current.solution[index]))setFinishedAt(Date.now());};
 const reset=()=>{setValues([...current.givens]);setActive(null);setStartedAt(null);setFinishedAt(null);setHintsUsed(0)};
 const between=(a:number,b:number)=>current.inequalities.find(x=>x.a===a&&x.b===b);
 const progress=(id:string)=>{try{const s=JSON.parse(localStorage.getItem('puzzle-octo:futoshiki-'+size+'-'+id)||'null');const filled=(s?.values||[]).filter((v:number)=>v>0).length;return {status:s?.finishedAt?'Voltooid':s?.startedAt||filled?'Gestart':'Nieuw',percent:s?.finishedAt?100:Math.round(filled/(size*size)*100)}}catch{return{status:'Nieuw',percent:0}}};
 if(!selectedId)return <main className="extra-shell"><header className="topbar"><button className="back-btn" onClick={onBack}><ArrowLeft size={18}/> Library</button><strong>Futoshiki {size}×{size}</strong><span/></header><section className="puzzle-select"><div className="eyebrow">FUTOSHIKI · {size}×{size}</div><h1>Choose a puzzle</h1><div className="puzzle-options">{pool.map((p,i)=>{const s=progress(p.id),analysis=analyzeFutoshikiDifficulty(p);return <button className="puzzle-option" key={p.id} onClick={()=>setSelectedId(p.id)}><div><strong>Puzzle {i+1}</strong><small>{p.difficulty} · Tester: {analysis.difficulty}</small><small>{analysis.clueCount} startcijfers · {analysis.inequalityCount} tekens</small></div><div className="puzzle-status"><strong>{s.status}</strong><small>{s.percent}%</small><div className="progress-track"><span style={{width:s.percent+'%'}}/></div></div><ChevronRight size={19}/></button>})}</div><button className="secondary full" onClick={onBack}>Back to games</button></section></main>;
 return <main className="extra-shell"><header className="topbar"><button className="back-btn" onClick={()=>setSelectedId(null)}><ArrowLeft size={18}/> Puzzles</button><strong>Futoshiki {size}×{size}</strong><span/></header><div className="extra-heading"><div className="eyebrow">{puzzle?.difficulty.toUpperCase()||'FUTOSHIKI'} · {size}×{size}</div><h1>Futoshiki</h1><p>Vul elke rij en kolom met alle cijfers precies één keer. Volg de groter-dan- en kleiner-dan-tekens waar ze getoond worden. Niet elk vakje hoeft een teken te hebben.</p></div><div className="futo-timer">{String(Math.floor(elapsed/60)).padStart(2,'0')}:{String(elapsed%60).padStart(2,'0')}</div>{complete&&<div className="octo-celebration"><img className="octo-dance" src={mascot} alt="Dancing Puzzle Octo"/><div><strong>Gefeliciteerd!</strong><span>Futoshiki voltooid!</span><small>{Math.floor(elapsed/60)}m {elapsed%60}s · {hintsUsed} hints</small><button className="primary full" onClick={()=>{reset();onNewPuzzle();setSelectedId(null)}}>Nieuwe puzzel</button><button className="secondary full" onClick={()=>setSelectedId(null)}>Andere puzzel</button></div></div>}<div className="futo-board-frame"><div className="futo-grid" style={{'--n':size} as React.CSSProperties}>{Array.from({length:size*2-1},(_,gr)=>Array.from({length:size*2-1},(_,gc)=>{if(gr%2===0&&gc%2===0){const r=gr/2,col=gc/2,i=r*size+col;return <button key={i} className={'futo-cell '+(active===i?'active ':'')+(current.givens[i]?'given ':'')} onClick={()=>setActive(i)}>{board[i]||''}</button>}if(gr%2===0&&gc%2===1){const left=(gr/2)*size+Math.floor(gc/2),x=between(left,left+1);return <span key={gr+'-'+gc} className="futo-sign">{x?.sign||''}</span>}if(gr%2===1&&gc%2===0){const top=Math.floor(gr/2)*size+gc/2,x=between(top,top+size);return <span key={gr+'-'+gc} className="futo-sign vertical">{x?.sign||''}</span>}return <span key={gr+'-'+gc}/>}))}</div></div><div className="futo-pad" style={{gridTemplateColumns:'repeat('+size+',1fr)'}}>{Array.from({length:size},(_,i)=><button key={i} onClick={()=>put(i+1)} disabled={complete}>{i+1}</button>)}</div><div className="extra-actions"><button onClick={hint} disabled={complete||hintsUsed>=3}><Lightbulb size={16}/> Hint ({hintsUsed}/3)</button><button onClick={reset}><RotateCcw size={16}/> Restart</button></div></main>;
}
export function WordleGame({onBack,daily=false}:{onBack:()=>void;daily?:boolean}){
 const dateKey=new Date().toISOString().slice(0,10);
 const storageKey=daily?'puzzle-octo:word-puzzle:daily:'+dateKey:'puzzle-octo:word-puzzle';
 const savedWord=(()=>{try{return JSON.parse(localStorage.getItem(storageKey)||'null')}catch{return null}})();
 type WordDifficulty='Beginner'|'Easy'|'Medium'|'Hard'|'Expert';
 const attempts:Record<WordDifficulty,number>={Beginner:8,Easy:7,Medium:6,Hard:5,Expert:4};
 const [answer,setAnswer]=useState<string>(()=>daily?dailyWordForDate(dateKey):(savedWord?.answer||pickRandomWord()));
 const [rows,setRows]=useState<string[]>(()=>savedWord?.rows||[]);
 const [current,setCurrent]=useState<string>(()=>savedWord?.current||'');
 const [message,setMessage]=useState<string>(()=>savedWord?.message||'');
 const [startedAt,setStartedAt]=useState<number|null>(()=>savedWord?.startedAt||null);
 const [difficulty,setDifficulty]=useState<WordDifficulty>(()=>savedWord?.difficulty||'Medium');
 const [hintUsed,setHintUsed]=useState<boolean>(()=>savedWord?.hintUsed||false);
 const [seconds,setSeconds]=useState(0);
 const maxAttempts=attempts[difficulty];
 const done=rows.includes(answer)||rows.length>=maxAttempts;
 useEffect(()=>{localStorage.setItem(storageKey,JSON.stringify({answer,rows,current,message,startedAt,difficulty,hintUsed}))},[answer,rows,current,message,startedAt,difficulty,hintUsed,storageKey]);
 useEffect(()=>{const t=window.setInterval(()=>setSeconds(x=>x+1),1000);return()=>clearInterval(t)},[]);
 useEffect(()=>{if(startedAt!==null&&!done)recordActiveSecond()},[seconds,startedAt,done]);
 const submit=(guess=current)=>{if(guess.length!==5||done)return;if(startedAt===null)setStartedAt(Date.now());if(!VALID_WORDS.has(guess)){setMessage('Word not in the word list.');setCurrent(guess);return;}const next=[...rows,guess];setRows(next);setCurrent('');setMessage(guess===answer?'Solved!':next.length===maxAttempts?'The word was '+answer+'.':'');};
 const key=(k:string)=>{if(done)return;if(startedAt===null)setStartedAt(Date.now());setMessage('');if(k==='⌫'){setCurrent(x=>x.slice(0,-1));return;}if(current.length<5){const next=current+k;if(next.length===5)submit(next);else setCurrent(next);}};
 useEffect(()=>{const onKeyDown=(event:KeyboardEvent)=>{if(event.key==='Backspace'){event.preventDefault();key('⌫');}else if(/^[a-zA-Z]$/.test(event.key)){key(event.key.toUpperCase());}};window.addEventListener('keydown',onKeyDown);return()=>window.removeEventListener('keydown',onKeyDown);},[current,done,rows,answer]);
 const status=(word:string)=>{const result=Array(5).fill('absent') as string[];const remaining:Record<string,number>={};for(let i=0;i<5;i++){if(word[i]===answer[i])result[i]='correct';else remaining[answer[i]]=(remaining[answer[i]]||0)+1;}for(let i=0;i<5;i++)if(result[i]!=='correct'&&(remaining[word[i]]||0)>0){result[i]='present';remaining[word[i]]--;}return result;};
 const keyboard='QWERTYUIOPASDFGHJKLZXCVBNM'.split('');
 useEffect(()=>{if(done&&startedAt!==null)recordCompletion(daily?'daily-word-'+dateKey:'word-puzzle',Math.floor((Date.now()-startedAt)/1000))},[done,rows,answer,startedAt,daily,dateKey]);
 const keyStatus=(letter:string)=>{let best='';for(const row of rows){const state=status(row);for(let i=0;i<5;i++)if(row[i]===letter){if(state[i]==='correct')return 'correct';if(state[i]==='present')best='present';else if(!best)best='absent';}}return best;};
 const hint=()=>{if(hintUsed||done)return;let index=answer.split('').findIndex((letter,i)=>!rows.some(row=>row[i]===letter));if(index<0)index=0;setHintUsed(true);setMessage('Hint: position '+(index+1)+' contains the letter '+answer[index]+'.');if(startedAt===null)setStartedAt(Date.now());};
 const newGame=()=>{if(daily)return;setAnswer(pickRandomWord());setRows([]);setCurrent('');setMessage('');setStartedAt(null);setHintUsed(false);localStorage.removeItem(storageKey);};
 return <main className="extra-shell wordle-shell"><header className="topbar"><button className="back-btn" onClick={onBack}><ArrowLeft size={18}/> Library</button><strong>{daily?'Daily Word Challenge':'Word Puzzle'}</strong><span/></header><div className="extra-heading"><div className="eyebrow">{daily?'DAILY CHALLENGE':'WORD LOGIC'}</div><h1>{daily?'Daily Word Challenge':'Word Puzzle'}</h1><p>Guess the five-letter word. Difficulty controls how many attempts you receive.</p></div>{!daily&&rows.length===0&&current.length===0&&<label className="setting-row word-difficulty"><span>Difficulty</span><select value={difficulty} onChange={e=>setDifficulty(e.target.value as WordDifficulty)}>{Object.keys(attempts).map(level=><option key={level} value={level}>{level} · {attempts[level as WordDifficulty]} attempts</option>)}</select></label>}<div className="wordle-board">{Array.from({length:maxAttempts},(_,r)=>Array.from({length:5},(_,col)=>{const word=rows[r]||(r===rows.length?current:'');const letter=word[col]||'';const state=rows[r]?status(rows[r])[col]:'';return <div key={r+'-'+col} className={'wordle-tile '+state}>{letter}</div>}))}</div><div className="wordle-keyboard">{[keyboard.slice(0,10),keyboard.slice(10,19),keyboard.slice(19)].map((line,i)=><div className="wordle-keyrow" key={i}>{line.map((k:string)=><button key={k} className={keyStatus(k)} onClick={()=>key(k)}>{k}</button>)}{i===2&&<button className="delete-key" onClick={()=>key('⌫')}>⌫</button>}</div>)}</div><div className="extra-actions"><button onClick={hint} disabled={hintUsed||done}><Lightbulb size={16}/> Hint</button>{!daily&&<button onClick={newGame}><RotateCcw size={16}/> New word</button>}</div>{rows.includes(answer)&&<div className="octo-celebration"><img className="octo-dance" src={mascot} alt="Dancing Puzzle Octo"/><div><strong>Gefeliciteerd!</strong><span>Woord geraden!</span></div></div>}{done&&!rows.includes(answer)&&<p className="game-message">The word was {answer}.</p>}{message&&!rows.includes(answer)&&!(!done&&rows.length>=maxAttempts)&&<p className="game-message">{message}</p>}{done&&<><button className="secondary full" onClick={onBack}>Ander spel</button></>}</main>;
}
