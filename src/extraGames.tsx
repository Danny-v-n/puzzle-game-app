import {useMemo,useState} from 'react';
import {ArrowLeft,RotateCcw} from 'lucide-react';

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
export function FutoshikiGame({onBack}:{onBack:()=>void}){
 const [size,setSize]=useState<Size>(5),[values,setValues]=useState<number[]>([]),[active,setActive]=useState<number|null>(null),[message,setMessage]=useState('');
 const puzzle=useMemo(()=>makeFutoshiki(size),[size]);
 const board=values.length===size*size?values:puzzle.givens;
 const setSizeSafe=(s:Size)=>{setSize(s);setValues([]);setActive(null);setMessage('')};
 const put=(n:number)=>{if(active===null||puzzle.givens[active])return;const next=[...board];next[active]=n;setValues(next);setMessage('')};
 const reset=()=>{setValues([...puzzle.givens]);setActive(null);setMessage('')};
 const check=()=>{
  const rows=Array.from({length:size},(_,r)=>board.slice(r*size,(r+1)*size));
  const cols=Array.from({length:size},(_,c)=>Array.from({length:size},(_,r)=>board[r*size+c]));
  const valid=rows.every(x=>x.every(Boolean)&&new Set(x).size===size)&&cols.every(x=>x.every(Boolean)&&new Set(x).size===size)&&puzzle.inequalities.every(x=>board[x.a]&&board[x.b]&&(x.sign==='<'?board[x.a]<board[x.b]:board[x.a]>board[x.b]));
  setMessage(valid?'Puzzle completed.':'Not complete or one or more rules are violated.');
 };
 const between=(a:number,b:number)=>puzzle.inequalities.find(x=>x.a===a&&x.b===b);
 const reverseBetween=(a:number,b:number)=>puzzle.inequalities.find(x=>x.a===b&&x.b===a);
 return <main className="extra-shell"><header className="topbar"><button className="back-btn" onClick={onBack}><ArrowLeft size={18}/> Library</button><strong>Futoshiki</strong><span/></header><div className="extra-heading"><div className="eyebrow">INEQUALITY LOGIC</div><h1>Futoshiki</h1><p>Fill each row and column with every number exactly once. Follow the inequality signs.</p></div><div className="size-switch"><button className={size===5?'selected':''} onClick={()=>setSizeSafe(5)}>5 × 5</button><button className={size===8?'selected':''} onClick={()=>setSizeSafe(8)}>8 × 8</button></div><div className="futo-grid" style={{'--n':size} as React.CSSProperties}>{Array.from({length:size*2-1},(_,gr)=>Array.from({length:size*2-1},(_,gc)=>{if(gr%2===0&&gc%2===0){const r=gr/2,c=gc/2,i=r*size+c;return <button key={i} className={'futo-cell '+(active===i?'active':'')+(puzzle.givens[i]?' given':'')} onClick={()=>setActive(i)}>{board[i]||''}</button>}if(gr%2===0&&gc%2===1){const left=(gr/2)*size+Math.floor(gc/2),x=between(left,left+1);return <span key={gr+'-'+gc} className="futo-sign">{x?.sign||''}</span>}if(gr%2===1&&gc%2===0){const top=Math.floor(gr/2)*size+gc/2,x=between(top,top+size);return <span key={gr+'-'+gc} className="futo-sign vertical">{x?.sign||''}</span>}return <span key={gr+'-'+gc}/>}))}</div><div className="futo-pad" style={{gridTemplateColumns:'repeat('+size+',1fr)'}}>{Array.from({length:size},(_,i)=><button key={i} onClick={()=>put(i+1)}>{i+1}</button>)}</div><div className="extra-actions"><button onClick={reset}><RotateCcw size={16}/> Reset</button><button className="primary" onClick={check}>Check solution</button></div>{message&&<p className="game-message">{message}</p>}</main>;
}
const WORDS=['CRANE','SLATE','PLANT','BRICK','SHORE','MIGHT','ROUND','CLOUD','GRAPE','NIGHT','SMILE','TRACE','LIGHT','BRAIN','SOUND','WATER','MOUSE','CHAIR','STONE','TRAIN'];
export function WordleGame({onBack}:{onBack:()=>void}){
 const [answer,setAnswer]=useState(()=>WORDS[Math.floor(Math.random()*WORDS.length)]),[rows,setRows]=useState<string[]>([]),[current,setCurrent]=useState(''),[message,setMessage]=useState('');
 const done=rows.includes(answer)||rows.length>=6;
 const submit=()=>{if(current.length!==5||done)return;if(!WORDS.includes(current)&&!['HELLO','WORLD','APPLE','HOUSE','QUICK','ZEBRA','PILOT','ROBOT','MUSIC','GREEN','BLACK','WHITE','SWEET','HAPPY','LEMON','PEACH','MANGO','TIGER','EAGLE','RIVER','HEART','DREAM','CLEAN','CROWN','FLAME','FRESH','GRAND','SMALL','LARGE','POWER'].includes(current)){setMessage('Word not in this small word list.');return;}const next=[...rows,current];setRows(next);setCurrent('');setMessage(current===answer?'Solved!':next.length===6?'The word was '+answer+'.':'');};
 const key=(k:string)=>{if(done)return;setMessage('');if(k==='ENTER'){submit();return;}if(k==='⌫'){setCurrent(x=>x.slice(0,-1));return;}if(current.length<5)setCurrent(x=>x+k)};
 const status=(letter:string,index:number,row:string)=>{if(answer[index]===letter)return 'correct';if(answer.includes(letter))return 'present';return 'absent'};
 const keyboard='QWERTYUIOPASDFGHJKLZXCVBNM'.split('');
 const newGame=()=>{setAnswer(WORDS[Math.floor(Math.random()*WORDS.length)]);setRows([]);setCurrent('');setMessage('')};
 return <main className="extra-shell wordle-shell"><header className="topbar"><button className="back-btn" onClick={onBack}><ArrowLeft size={18}/> Library</button><strong>Wordle</strong><span/></header><div className="extra-heading"><div className="eyebrow">WORD LOGIC</div><h1>Wordle</h1><p>Guess the five-letter word in six attempts.</p></div><div className="wordle-board">{Array.from({length:6},(_,r)=>Array.from({length:5},(_,c)=>{const word=rows[r]||(r===rows.length?current:'');const letter=word[c]||'';const state=rows[r]?status(letter,c,rows[r]):'';return <div key={r+'-'+c} className={'wordle-tile '+state}>{letter}</div>}))}</div><div className="wordle-keyboard">{[keyboard.slice(0,10),keyboard.slice(10,19),keyboard.slice(19)].map((line,i)=><div className="wordle-keyrow" key={i}>{i===2&&<button onClick={()=>key('ENTER')}>Enter</button>}{line.split('').map(k=><button key={k} onClick={()=>key(k)}>{k}</button>)}{i===2&&<button onClick={()=>key('⌫')}>⌫</button>}</div>)}</div>{message&&<p className="game-message">{message}</p>}{done&&<button className="primary full" onClick={newGame}>New game</button>}</main>;
}
