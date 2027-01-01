import {useEffect,useMemo,useState} from 'react';
import {ArrowLeft,RotateCcw} from 'lucide-react';
import {recordActiveSecond,recordCompletion} from './activity';
import {WORD_DICTIONARY,pickRandomWord} from './wordDictionary';
import {generatedFutoshiki} from './generatedFutoshiki';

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
 const savedFuto=(()=>{try{return JSON.parse(localStorage.getItem('puzzle-octo:futoshiki-'+size)||'null')}catch{return null}})();const [values,setValues]=useState<number[]>(savedFuto?.values||[]),[active,setActive]=useState<number|null>(null),[startedAt,setStartedAt]=useState<number|null>(savedFuto?.startedAt??null),[finishedAt,setFinishedAt]=useState<number|null>(savedFuto?.finishedAt??null),[tick,setTick]=useState(0);
 const puzzle=useMemo(()=>{const pool=generatedFutoshiki.filter(p=>p.size===size&&p.showInApp);if(!pool.length)return makeFutoshiki(size);const selected=pool[Math.floor(Math.random()*pool.length)];return{solution:selected.solution,inequalities:selected.inequalities,givens:selected.givens};},[size]);
 void tick;
 const board=values.length===size*size?values:puzzle.givens;
 useEffect(()=>{localStorage.setItem('puzzle-octo:futoshiki-'+size,JSON.stringify({values,startedAt,finishedAt}))},[values,startedAt,finishedAt,size]);useEffect(()=>{const t=window.setInterval(()=>setTick(x=>x+1),1000);return()=>window.clearInterval(t)},[]);
 const invalid=useMemo(()=>{
  const bad=new Set<number>();
  // The generated puzzle has a known solution. Compare each editable entry
  // with that solution so valid entries are never marked red because a
  // neighbouring, incorrect entry breaks a row or inequality.
  for(let i=0;i<board.length;i++){
   if(!puzzle.givens[i]&&board[i]!==0&&board[i]!==puzzle.solution[i])bad.add(i);
  }
  return bad;
 },[board,puzzle]);
 const complete=board.every(Boolean)&&invalid.size===0;
 const elapsed=finishedAt!==null&&startedAt!==null?Math.floor((finishedAt-startedAt)/1000):startedAt!==null?Math.floor((Date.now()-startedAt)/1000):0;
 const put=(n:number)=>{if(active===null||puzzle.givens[active]||complete)return;const next=[...board];next[active]=n;setValues(next);if(startedAt===null)setStartedAt(Date.now());if(next.every(Boolean)){const bad=new Set<number>();for(let r=0;r<size;r++)for(let col=0;col<size;col++){const i=r*size+col,v=next[i];for(let x=0;x<size;x++){const j=r*size+x,k=x*size+col;if(j!==i&&next[j]===v)bad.add(i);if(k!==i&&next[k]===v)bad.add(i);}}for(const x of puzzle.inequalities)if(x.sign==='<'?next[x.a]>=next[x.b]:next[x.a]<=next[x.b]){bad.add(x.a);bad.add(x.b);}if(!bad.size)setFinishedAt(Date.now());}};
 const reset=()=>{setValues([...puzzle.givens]);setActive(null);setStartedAt(null);setFinishedAt(null)};
 const between=(a:number,b:number)=>puzzle.inequalities.find(x=>x.a===a&&x.b===b);
 return <main className="extra-shell"><header className="topbar"><button className="back-btn" onClick={onBack}><ArrowLeft size={18}/> Library</button><strong>Futoshiki {size}×{size}</strong><span/></header><div className="extra-heading"><div className="eyebrow">INEQUALITY LOGIC · {size}×{size}</div><h1>Futoshiki</h1><p>Fill each row and column with every number exactly once. Follow the inequality signs.</p></div><div className="futo-timer">{String(Math.floor(elapsed/60)).padStart(2,'0')}:{String(elapsed%60).padStart(2,'0')}</div>{complete&&<div className="octo-celebration"><img className="octo-dance" src={mascot} alt="Dancing Puzzle Octo"/><div><strong>Gefeliciteerd!</strong><span>Futoshiki voltooid!</span><small>{Math.floor(elapsed/60)}m {elapsed%60}s</small><button className="primary full" onClick={()=>{reset();onNewPuzzle()}}>Nieuwe puzzel</button><button className="secondary full" onClick={onBack}>Ander spel</button></div></div>}<div className="futo-board-frame"><div className="futo-grid" style={{'--n':size} as React.CSSProperties}>{Array.from({length:size*2-1},(_,gr)=>Array.from({length:size*2-1},(_,gc)=>{if(gr%2===0&&gc%2===0){const r=gr/2,col=gc/2,i=r*size+col;return <button key={i} className={'futo-cell '+(active===i?'active ':'')+(puzzle.givens[i]?'given ':'')} onClick={()=>setActive(i)}>{board[i]||''}</button>}if(gr%2===0&&gc%2===1){const left=(gr/2)*size+Math.floor(gc/2),x=between(left,left+1);return <span key={gr+'-'+gc} className="futo-sign">{x?.sign||''}</span>}if(gr%2===1&&gc%2===0){const top=Math.floor(gr/2)*size+gc/2,x=between(top,top+size);return <span key={gr+'-'+gc} className="futo-sign vertical">{x?.sign||''}</span>}return <span key={gr+'-'+gc}/>}))}</div></div><div className="futo-pad" style={{gridTemplateColumns:'repeat('+size+',1fr)'}}>{Array.from({length:size},(_,i)=><button key={i} onClick={()=>put(i+1)} disabled={complete}>{i+1}</button>)}</div><div className="extra-actions"><button onClick={reset}><RotateCcw size={16}/> Restart</button></div></main>;
}
export function WordleGame({onBack}:{onBack:()=>void}){
 const savedWord=(()=>{try{return JSON.parse(localStorage.getItem('puzzle-octo:word-puzzle')||'null')}catch{return null}})();const [answer,setAnswer]=useState<string>(()=>savedWord?.answer||pickRandomWord()),[rows,setRows]=useState<string[]>(()=>savedWord?.rows||[]),[current,setCurrent]=useState<string>(()=>savedWord?.current||''),[message,setMessage]=useState<string>(()=>savedWord?.message||''),[startedAt,setStartedAt]=useState<number|null>(()=>savedWord?.startedAt||null),[seconds,setSeconds]=useState(0);
 useEffect(()=>{localStorage.setItem('puzzle-octo:word-puzzle',JSON.stringify({answer,rows,current,message,startedAt}))},[answer,rows,current,message,startedAt]);useEffect(()=>{const t=window.setInterval(()=>setSeconds(x=>x+1),1000);return()=>clearInterval(t)},[]);useEffect(()=>{if(startedAt!==null&&!done)recordActiveSecond()},[seconds]);
 const done=rows.includes(answer)||rows.length>=6;
 const submit=(guess=current)=>{if(guess.length!==5||done)return;if(startedAt===null)setStartedAt(Date.now());if(!WORD_DICTIONARY.includes(guess)){setMessage('Word not in the word list.');setCurrent(guess);return;}const next=[...rows,guess];setRows(next);setCurrent('');setMessage(guess===answer?'Solved!':next.length===6?'The word was '+answer+'.':'');};
 const key=(k:string)=>{if(done)return;if(startedAt===null)setStartedAt(Date.now());setMessage('');if(k==='⌫'){setCurrent(x=>x.slice(0,-1));return;}if(current.length<5){const next=current+k;if(next.length===5)submit(next);else setCurrent(next);}};
 useEffect(()=>{const onKeyDown=(event:KeyboardEvent)=>{if(event.key==='Backspace'){event.preventDefault();key('⌫');}else if(/^[a-zA-Z]$/.test(event.key)){key(event.key.toUpperCase());}};window.addEventListener('keydown',onKeyDown);return()=>window.removeEventListener('keydown',onKeyDown);},[current,done,rows,answer]);
 const status=(word:string)=>{
  const result=Array(5).fill('absent') as string[];const remaining:Record<string,number>={};
  for(let i=0;i<5;i++){if(word[i]===answer[i])result[i]='correct';else remaining[answer[i]]=(remaining[answer[i]]||0)+1;}
  for(let i=0;i<5;i++)if(result[i]!=='correct'&&(remaining[word[i]]||0)>0){result[i]='present';remaining[word[i]]--;}
  return result;
 };
 const keyboard='QWERTYUIOPASDFGHJKLZXCVBNM'.split('');
 useEffect(()=>{if(rows.includes(answer)||rows.length>=6)recordCompletion('word-puzzle',startedAt===null?0:Math.floor((Date.now()-startedAt)/1000))},[rows,answer,startedAt]);
 const keyStatus=(letter:string)=>{let best='';for(const row of rows){const state=status(row);for(let i=0;i<5;i++)if(row[i]===letter){if(state[i]==='correct')return 'correct';if(state[i]==='present')best='present';else if(!best)best='absent';}}return best;};
 const newGame=()=>{setAnswer(WORDS[Math.floor(Math.random()*WORDS.length)]);setRows([]);setCurrent('');setMessage('');setStartedAt(null);localStorage.removeItem('puzzle-octo:word-puzzle')};
 return <main className="extra-shell wordle-shell"><header className="topbar"><button className="back-btn" onClick={onBack}><ArrowLeft size={18}/> Library</button><strong>Word Puzzle</strong><span/></header><div className="extra-heading"><div className="eyebrow">WORD LOGIC</div><h1>Word Puzzle</h1><p>Guess the five-letter word in six attempts. A row is checked as soon as the fifth letter is entered.</p></div><div className="wordle-board">{Array.from({length:6},(_,r)=>Array.from({length:5},(_,col)=>{const word=rows[r]||(r===rows.length?current:'');const letter=word[col]||'';const state=rows[r]?status(rows[r])[col]:'';return <div key={r+'-'+col} className={'wordle-tile '+state}>{letter}</div>}))}</div><div className="wordle-keyboard">{[keyboard.slice(0,10),keyboard.slice(10,19),keyboard.slice(19)].map((line,i)=><div className="wordle-keyrow" key={i}>{line.map((k:string)=><button key={k} className={keyStatus(k)} onClick={()=>key(k)}>{k}</button>)}{i===2&&<button className="delete-key" onClick={()=>key('⌫')}>⌫</button>}</div>)}</div>{rows.includes(answer)&&<div className="octo-celebration"><img className="octo-dance" src={mascot} alt="Dancing Puzzle Octo"/><div><strong>Gefeliciteerd!</strong><span>Woord geraden!</span></div></div>}{message&&!rows.includes(answer)&&<p className="game-message">{message}</p>}{done&&<><button className="primary full" onClick={newGame}>Nieuwe puzzel</button><button className="secondary full" onClick={onBack}>Ander spel</button></>}</main>;
}
