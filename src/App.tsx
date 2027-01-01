import {useEffect,useState} from 'react';
import {ArrowLeft,ChevronRight,Lightbulb,RotateCcw,Settings,Undo2,LockKeyhole} from 'lucide-react';
import {puzzles,classicPuzzles} from './puzzles';
import './cage.css';
import {clearSave,loadSave,loadSettings,storeSave,storeSettings} from './storage';
import {isSolved} from './logic';
import {activitySummary,recordActiveSecond,recordCompletion,setActive as setActiveGame,getActive} from './activity';
import {FutoshikiGame,WordleGame} from './extraGames';
import type {SaveState,Puzzle} from './types';
const puzzleIndices=[0,2,4,6,8];
function cagePath(p:Puzzle):string{
 const inset=8,clearance=8;
 type Edge={line:number;from:number;to:number;owner:number;horizontal:boolean};
 const edges:Edge[]=[];
 p.cages.forEach((cage,owner)=>{
  const cells=new Set(cage.cells);
  for(const i of cage.cells){
   const r=Math.floor(i/9),col=i%9,x=col*100,y=r*100;
   if(!cells.has(i-9))edges.push({line:y+inset,from:x,to:x+100,owner,horizontal:true});
   if(col===8||!cells.has(i+1))edges.push({line:x+100-inset,from:y,to:y+100,owner,horizontal:false});
   if(r===8||!cells.has(i+9))edges.push({line:y+100-inset,from:x,to:x+100,owner,horizontal:true});
   if(col===0||!cells.has(i-1))edges.push({line:x+inset,from:y,to:y+100,owner,horizontal:false});
  }
 });
 const merged:Edge[]=[];
 for(const horizontal of [true,false])for(let owner=0;owner<p.cages.length;owner++){
  const groups=new Map<number,Edge[]>();
  for(const e of edges)if(e.horizontal===horizontal&&e.owner===owner){const a=groups.get(e.line)||[];a.push(e);groups.set(e.line,a);}
  for(const [line,items] of groups){
   items.sort((a,b)=>a.from-b.from);let from=items[0].from,to=items[0].to;
   for(const e of items.slice(1)){if(e.from<=to+0.01)to=Math.max(to,e.to);else{merged.push({line,from,to,owner,horizontal});from=e.from;to=e.to;}}
   merged.push({line,from,to,owner,horizontal});
  }
 }
 const result:string[]=[];
 const dash=3.2,dashGap=3.8,period=dash+dashGap;
 for(const e of merged){
  const crossings=merged.filter(o=>o.owner!==e.owner&&o.horizontal!==e.horizontal&&o.line>=e.from-0.01&&o.line<=e.to+0.01&&e.line>=o.from-0.01&&e.line<=o.to+0.01).map(o=>o.line);
  crossings.push(...Array.from({length:8},(_,i)=>(i+1)*100).filter(v=>v>e.from&&v<e.to));
  const points=[...new Set(crossings)].sort((a,b)=>a-b);
  const intervals:{start:number;end:number}[]=[];
  let cursor=e.from+clearance;
  for(const point of points){
   const gap=point%300===0?19:clearance;
   const stop=point-gap;
   if(stop>cursor)intervals.push({start:cursor,end:stop});
   cursor=point+gap;
  }
  const finish=e.to-clearance;
  if(finish>cursor)intervals.push({start:cursor,end:finish});
  for(const interval of intervals){
   let dashStart=Math.floor(interval.start/period)*period;
   while(dashStart+dash<=interval.start)dashStart+=period;
   for(let pos=dashStart;pos<interval.end;pos+=period){
    const from=Math.max(pos,interval.start),to=Math.min(pos+dash,interval.end);
    if(to-from>0.15)result.push(e.horizontal?`M ${from},${e.line} L ${to},${e.line}`:`M ${e.line},${from} L ${e.line},${to}`);
   }
  }
 }
 return result.join(' ');
}
const empty=():SaveState=>({values:Array(81).fill(0),notes:Array.from({length:81},()=>[]),elapsed:0,hints:0,completed:false,startedAt:null});
export default function App(){
 const professorTheme=window.location.pathname.includes('/professor');
 const mascot=professorTheme?'/puzzle-game-app/professor-approved.webp':'/puzzle-game-app/octo-approved.webp';
 const gameArtBase='/puzzle-game-app/';
 useEffect(()=>{document.body.classList.toggle('professor-theme',professorTheme);return()=>document.body.classList.remove('professor-theme')},[professorTheme]);
 const [selected,setSelected]=useState<string|null>(null),[pendingGame,setPendingGame]=useState<string|null>(null),[gameInstance,setGameInstance]=useState(0),[mode,setMode]=useState<'som'|'classic'>('som'),[settingsOpen,setSettingsOpen]=useState(false);
 const [settings,setSettings]=useState(()=>{const saved=loadSettings();return {errors:false,hints:true,notes:true,relatedHighlights:true,...saved,boardColor:professorTheme?(saved.boardColor||'white'):(saved.boardColor==='white'||!saved.boardColor?'lavender':saved.boardColor)}}),[tick,setTick]=useState(0),[save,setSave]=useState<SaveState|null>(null),[loadedPuzzleId,setLoadedPuzzleId]=useState<string|null>(null),[active,setActive]=useState<number|null>(null),[history,setHistory]=useState<number[][]>([]),[confirmReset,setConfirmReset]=useState(false),[noteMode,setNoteMode]=useState(false);
 const all=[...puzzles,...classicPuzzles];const puzzle=all.find(p=>p.id===selected);const isCage=!!puzzle?.cages.length;
 useEffect(()=>{const t=window.setInterval(()=>setTick(x=>x+1),1000);return()=>clearInterval(t)},[]);
 useEffect(()=>{if(puzzle){const saved=loadSave(puzzle.id);const fresh=empty();const initial=saved?{...saved,values:saved.values.map((v,i)=>v||puzzle.givens[i])}:{...fresh,values:[...puzzle.givens]};setSave(initial);setLoadedPuzzleId(puzzle.id);setActive(null);setHistory([])}else{setLoadedPuzzleId(null)}},[selected]);
 useEffect(()=>{if(puzzle&&save?.startedAt&&!save.completed)recordActiveSecond()},[tick]);
 useEffect(()=>{if(puzzle&&save?.completed)recordCompletion(puzzle.id,elapsed)},[save?.completed]);
 useEffect(()=>{storeSettings(settings)},[settings]);useEffect(()=>{if(puzzle&&save&&loadedPuzzleId===puzzle.id)storeSave(puzzle.id,save)},[puzzle,save,loadedPuzzleId]);
 const elapsed=save?save.elapsed+(save.startedAt&&!save.completed?Math.max(0,Math.floor((Date.now()-save.startedAt)/1000)):0):0;
 function category(id:string){return id.startsWith('futoshiki')?'futoshiki':id==='wordle'?'word-puzzle':'sudoku'}
 function choose(id:string,restart=false){if(restart){if(id.startsWith('futoshiki-'))localStorage.removeItem('puzzle-octo:futoshiki-'+id.slice(-1));else if(id==='wordle')localStorage.removeItem('puzzle-octo:word-puzzle');else clearSave(id)}setActiveGame(category(id),id);setSelected(id);setPendingGame(null);setSettingsOpen(false)}
 function hasExisting(id:string){if(id.startsWith('futoshiki'))return !!localStorage.getItem('puzzle-octo:futoshiki-'+id.slice(-1));if(id==='wordle')return !!localStorage.getItem('puzzle-octo:word-puzzle');return !!loadSave(id)}
 function gameLabel(id:string){if(id==='wordle')return 'Word Puzzle';if(id.startsWith('futoshiki-'))return 'Futoshiki '+id.slice(-1)+'×'+id.slice(-1);const p=all.find(x=>x.id===id);return p?(p.cages.length?'Killer Sudoku':'Classic Sudoku'):'Sudoku'}
 const summary=activitySummary();
 const sudokuPool=mode==='som'?puzzles:classicPuzzles;
 function puzzleProgress(p:Puzzle){const s=loadSave(p.id);if(!s)return {status:'Nieuw',percent:0,started:false,completed:false};const filled=s.values.filter((v,i)=>v!==0&&!p.givens[i]).length;const total=p.givens.filter(v=>!v).length;const percent=s.completed?100:Math.round(filled/Math.max(1,total)*100);const started=!!s.startedAt||s.completed||filled>0;return {status:s.completed?'Voltooid':started?'Gestart':'Nieuw',percent,started,completed:!!s.completed};}
 const activePuzzle=sudokuPool.find(p=>puzzleIndices.includes(Number(p.id.split('-').pop())-1)&&puzzleProgress(p).started&&!puzzleProgress(p).completed);
 function requestGame(id:string){setPendingGame(id)}
 function anotherSudoku(){if(!puzzle)return;const pool=(isCage?puzzles:classicPuzzles).filter(p=>puzzleIndices.includes((Number(p.id.split('-').pop())-1)));const current=pool.findIndex(p=>p.id===puzzle.id);const next=pool[(current+1)%pool.length];choose(next.id,true)}
 function startPending(restart:boolean){if(!pendingGame)return;if(pendingGame==='library'||pendingGame==='classic-library'){setSelected(pendingGame);setPendingGame(null);return;}choose(pendingGame,restart);if(pendingGame.startsWith('futoshiki-')||pendingGame==='wordle')setGameInstance(v=>v+1)}
 function put(n:number){if(!puzzle||!save||active===null||puzzle.givens[active]||save.completed)return;setHistory(h=>[...h,save.values]);if(noteMode&&settings.notes){const ns=save.notes.map(a=>[...a]);ns[active]=ns[active].includes(n)?ns[active].filter(x=>x!==n):[...ns[active],n];setSave({...save,notes:ns});return;}const values=[...save.values];values[active]=n;const completed=isSolved(puzzle,values);setSave({...save,values,completed,elapsed:completed?elapsed:save.elapsed,startedAt:completed?null:(save.startedAt??Date.now())});}
 function hint(){if(!puzzle||!save||save.completed)return;const candidates=save.values.map((v,i)=>v===0&&!puzzle.givens[i]?i:-1).filter(i=>i>=0);if(!candidates.length)return;const i=candidates[Math.floor(Math.random()*candidates.length)];setHistory(h=>[...h,save.values]);const values=[...save.values];values[i]=puzzle.solution[i];const completed=isSolved(puzzle,values);setSave({...save,values,hints:save.hints+1,completed,elapsed:completed?elapsed:save.elapsed,startedAt:completed?null:(save.startedAt??Date.now())});setActive(i)}
 function undo(){if(!save||!history.length)return;setSave({...save,values:history[history.length-1]});setHistory(h=>h.slice(0,-1));}
 function cageClasses(i:number){if(!puzzle||!isCage)return '';const cage=puzzle.cages.find(c=>c.cells.includes(i));if(!cage)return '';const r=Math.floor(i/9),c=i%9;const has=(rr:number,cc:number)=>rr>=0&&rr<9&&cc>=0&&cc<9&&cage.cells.includes(rr*9+cc);return ['cage-cell',!has(r-1,c)?'cage-top':'',!has(r+1,c)?'cage-bottom':'',!has(r,c-1)?'cage-left':'',!has(r,c+1)?'cage-right':'',Math.min(...cage.cells)===i?'cage-start':''].filter(Boolean).join(' ')}
 if(selected==='futoshiki-5')return <FutoshikiGame key={'f5-'+gameInstance} size={5} onBack={()=>setSelected(null)} onNewPuzzle={()=>setGameInstance(v=>v+1)}/>;
 if(selected==='futoshiki-8')return <FutoshikiGame key={'f8-'+gameInstance} size={8} onBack={()=>setSelected(null)} onNewPuzzle={()=>setGameInstance(v=>v+1)}/>;
 if(selected==='wordle')return <WordleGame key={'word-'+gameInstance} onBack={()=>setSelected(null)}/>;
 if(!puzzle)return <main className="shell"><header className="topbar"><div className="brand"><img className="brand-mascot" src={mascot} alt=""/><span>Puzzle Octo</span></div><button className="icon-btn" onClick={()=>setSettingsOpen(!settingsOpen)} aria-label="Settings"><Settings size={20}/></button></header>{settingsOpen?<section className="panel settings"><div className="eyebrow">PREFERENCES</div><h1>Settings</h1><label className="setting-row"><span>Direct error checking</span><input type="checkbox" checked={!!settings.errors} onChange={e=>setSettings({...settings,errors:e.target.checked})}/></label><label className="setting-row"><span>Highlight related cells</span><input type="checkbox" checked={settings.relatedHighlights!==false} onChange={e=>setSettings({...settings,relatedHighlights:e.target.checked})}/></label><label className="setting-row"><span>Board background</span><select value={settings.boardColor||'white'} onChange={e=>setSettings({...settings,boardColor:e.target.value})}><option value="white">White</option><option value="soft">Soft grey</option><option value="cream">Cream</option><option value="lavender">Lavender</option><option value="mint">Mint</option></select></label><button className="secondary full" onClick={()=>setSettingsOpen(false)}>Back to games</button></section>:<>{selected!=='library'&&selected!=='classic-library'&&<><section className="hero home-hero"><div className="hero-octo"><img src={mascot} alt="Puzzle Octo mascot"/><span className="hero-spark spark-one">✚</span><span className="hero-spark spark-two">✚</span><span className="hero-spark spark-three">✚</span></div><h1 className="home-brand-title">Puzzle <em>{professorTheme?"Professor":"Octo"}</em></h1></section><div className="home-game-list">{getActive('sudoku')||getActive('futoshiki')||getActive('word-puzzle')?<button className="continue-game" onClick={()=>{const last=localStorage.getItem('puzzle-octo:last-game');if(last){setGameInstance(v=>v+1);setSelected(last)}}}>Continue {gameLabel(localStorage.getItem('puzzle-octo:last-game')||'')} <ChevronRight size={20}/></button>:null}<div className="daily-streak"><span className="streak-icon">{summary.todaySeconds>=300?'★':'☆'}</span><div><strong>{summary.streak} day streak</strong><small>{Math.min(5,Math.floor(summary.todaySeconds/60))}/5 minutes today · {summary.todayPuzzles} puzzles completed</small></div></div>
<button className="home-game-card" onClick={()=>{setMode('classic');requestGame('classic-library')}}><span className="home-game-icon"><img className="game-art-image" src={gameArtBase+'classic-sudoku.svg'} alt="Classic Sudoku grid"/></span><strong>Classic Sudoku</strong><ChevronRight className="home-chevron" size={27}/></button>
<button className="home-game-card" onClick={()=>{setMode('som');requestGame('library')}}><span className="home-game-icon"><img className="game-art-image" src={gameArtBase+'killer-sudoku.svg'} alt="Killer Sudoku cage grid"/></span><strong>Killer Sudoku</strong><ChevronRight className="home-chevron" size={27}/></button>
<button className="home-game-card" onClick={()=>hasExisting('futoshiki-5')?requestGame('futoshiki-5'):choose('futoshiki-5')}><span className="home-game-icon"><img className="game-art-image" src={gameArtBase+'futoshiki.svg'} alt="Futoshiki inequality grid"/></span><strong>Futoshiki 5×5</strong><ChevronRight className="home-chevron" size={27}/></button>
<button className="home-game-card" onClick={()=>hasExisting('futoshiki-8')?requestGame('futoshiki-8'):choose('futoshiki-8')}><span className="home-game-icon"><img className="game-art-image" src={gameArtBase+'futoshiki.svg'} alt="Futoshiki inequality grid"/></span><strong>Futoshiki 8×8</strong><ChevronRight className="home-chevron" size={27}/></button>
<button className="home-game-card" onClick={()=>hasExisting('wordle')?requestGame('wordle'):choose('wordle')}><span className="home-game-icon"><img className="game-art-image" src={gameArtBase+'wordle.svg'} alt="Wordle letter tiles"/></span><strong>Word Puzzle</strong><ChevronRight className="home-chevron" size={27}/></button>
</div></>}</>}{pendingGame&&<div className="modal-backdrop" onClick={()=>setPendingGame(null)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="eyebrow">GAME OPTIONS</div><h2>{pendingGame==='wordle'?'Word Puzzle':pendingGame.startsWith('futoshiki')?'Futoshiki':'Sudoku'}</h2><p>Continue your saved game or start a fresh one.</p><button className="modal-level" onClick={()=>startPending(false)}>Continue existing game <ChevronRight size={17}/></button><button className="modal-level" onClick={()=>startPending(true)}>Start a new game <ChevronRight size={17}/></button><button className="secondary full" onClick={()=>setPendingGame(null)}>Cancel</button></div></div>}{(selected==='library'||selected==='classic-library')&&<section className="puzzle-select"><div className="eyebrow">{mode==='som'?'KILLER SUDOKU':'CLASSIC SUDOKU'}</div><h1>Choose a puzzle</h1>{activePuzzle&&<div className="active-puzzle"><div><small>ACTIVE PUZZLE</small><h2>Puzzle {puzzleIndices.indexOf(Number(activePuzzle.id.split('-').pop())-1)+1}</h2><span>{activePuzzle.difficulty} · {puzzleProgress(activePuzzle).percent}% complete</span></div><button className="primary" onClick={()=>choose(activePuzzle.id)}>Continue</button><button className="secondary" onClick={()=>choose(activePuzzle.id,true)}>New game</button></div>}<div className="puzzle-options">{puzzleIndices.map((index,i)=>{const p=sudokuPool[index];if(activePuzzle?.id===p.id)return null;const progress=puzzleProgress(p);return <button className="puzzle-option" key={p.id} onClick={()=>choose(p.id,progress.completed)}><div><strong>Puzzle {i+1}</strong><small>{p.difficulty}</small></div><div className="puzzle-status"><strong>{progress.status}</strong><small>{progress.percent}%</small><div className="progress-track"><span style={{width:progress.percent+'%'}}/></div></div><ChevronRight size={19}/></button>})}</div><button className="secondary full" onClick={()=>setSelected(null)}>Back to games</button></section>}</main>;
 return <main className="play-shell"><header className="topbar"><button className="back-btn" onClick={()=>setSelected(null)}><ArrowLeft size={18}/> Library</button><div className="brand compact"><img className="brand-mascot small" src={mascot} alt=""/> {isCage?"SomSudoku":"Classic Sudoku"}</div><button className="icon-btn" onClick={()=>setSettingsOpen(!settingsOpen)} aria-label="Settings"><Settings size={19}/></button></header>{settingsOpen&&<div className="settings-pop"><label className="setting-row"><span>Direct error checking</span><input type="checkbox" checked={!!settings.errors} onChange={e=>setSettings({...settings,errors:e.target.checked})}/></label><label className="setting-row"><span>Highlight related cells</span><input type="checkbox" checked={settings.relatedHighlights!==false} onChange={e=>setSettings({...settings,relatedHighlights:e.target.checked})}/></label><label className="setting-row"><span>Board background</span><select value={settings.boardColor||'white'} onChange={e=>setSettings({...settings,boardColor:e.target.value})}><option value="white">White</option><option value="soft">Soft grey</option><option value="cream">Cream</option><option value="lavender">Lavender</option><option value="mint">Mint</option></select></label></div>}<div className="play-heading"><div><div className="eyebrow">{puzzle.difficulty.toUpperCase()} · {puzzle.id.slice(-2)}</div><h1>{isCage?'SomSudoku':'Classic Sudoku'}</h1></div><div className="timer">{String(Math.floor(elapsed/60)).padStart(2,'0')}:{String(elapsed%60).padStart(2,'0')}</div></div>{save?.completed&&<div className="octo-celebration"><div className="octo-confetti">✦　·　✧　·　✦</div><img className="octo-dance" src={mascot} alt="Dancing Puzzle Octo"/><div><strong>Gefeliciteerd!</strong><span>Puzzel voltooid!</span><small>{Math.floor(elapsed/60)}m {elapsed%60}s</small><button className="primary full" onClick={anotherSudoku}>Nieuwe puzzel</button><button className="secondary full" onClick={()=>setSelected(null)}>Ander spel</button></div></div>}<div className="board-wrap"><div className={'board '+(isCage?'som-board':'classic-board')+' board-'+(settings.boardColor||'white')}>{Array.from({length:81},(_,i)=>{const given=!!puzzle.givens[i],value=save?.values[i]||0,wrong=!!(settings.errors&&value&&!given&&value!==puzzle.solution[i]);const same=active!==null&&value!==0&&value===save?.values[active];const cage=puzzle.cages.find(c=>c.cells.includes(i));const label=cage&&Math.min(...cage.cells)===i?cage.sum:null;return <button key={i} className={['cell',given?'given':'',active===i?'active':'',settings.relatedHighlights!==false&&active!==null&&Math.floor(active/9)===Math.floor(i/9)?'related':'',settings.relatedHighlights!==false&&active!==null&&active%9===i%9?'related':'',settings.relatedHighlights!==false&&same?'same':'',wrong?'wrong':'',cageClasses(i)].join(' ')} onClick={()=>setActive(i)}>{label!==null&&<span className="cage-sum">{label}</span>}{value||''}{!value&&save?.notes[i]?.length?<span className="notes">{save.notes[i].join(' ')}</span>:null}</button>})}{isCage&&<svg className="cage-overlay" viewBox="0 0 900 900" preserveAspectRatio="none" aria-hidden="true"><path d={cagePath(puzzle)}/></svg>}</div><div className="cage-caption">{isCage?'No starting digits. Each dashed cage has a target sum; digits cannot repeat within a cage.':'Each row, column and 3×3 box must contain 1–9 once.'}</div></div><div className="number-pad">{Array.from({length:9},(_,i)=><button key={i+1} onClick={()=>put(i+1)}>{i+1}</button>)}</div><div className="tools"><button onClick={undo} disabled={!history.length}><Undo2 size={17}/>Undo</button><button onClick={()=>setNoteMode(!noteMode)} className={noteMode?'tool-active':''} disabled={!settings.notes}><span className="note-icon">✎</span>Notes</button><button onClick={hint} disabled={!settings.hints||save?.completed}><Lightbulb size={17}/>Hint</button><button onClick={()=>setConfirmReset(true)}><RotateCcw size={17}/>Restart</button></div>{confirmReset&&<div className="modal-backdrop"><div className="modal"><div className="eyebrow">RESET PUZZLE</div><h2>Start over?</h2><p>Your current progress on this puzzle will be cleared.</p><div className="modal-actions"><button className="secondary" onClick={()=>setConfirmReset(false)}>Cancel</button><button className="primary" onClick={()=>{clearSave(puzzle.id);setSave({...empty(),values:[...puzzle.givens]});setHistory([]);setActive(null);setConfirmReset(false)}}>Restart puzzle</button></div></div></div>}<div className="play-foot"><LockKeyhole size={13}/> Progress saves automatically on this device.</div></main>;
}
