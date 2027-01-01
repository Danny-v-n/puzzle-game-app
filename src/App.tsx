import {useEffect,useState} from 'react';
import {ArrowLeft,ChevronRight,Lightbulb,RotateCcw,Settings,Undo2,LockKeyhole} from 'lucide-react';
import {puzzles,classicPuzzles} from './puzzles';
import './cage.css';
import {clearSave,loadSave,loadSettings,storeSave,storeSettings} from './storage';
import {isSolved} from './logic';
import {FutoshikiGame,WordleGame} from './extraGames';
import type {Difficulty,SaveState,Puzzle} from './types';
const levels:Difficulty[]=['Beginner','Easy','Medium','Hard','Expert'];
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
 for(const e of merged){
  const crossings=merged.filter(o=>o.owner!==e.owner&&o.horizontal!==e.horizontal&&o.line>=e.from-0.01&&o.line<=e.to+0.01&&e.line>=o.from-0.01&&e.line<=o.to+0.01).map(o=>o.line);
  crossings.push(...Array.from({length:8},(_,i)=>(i+1)*100).filter(v=>v>e.from&&v<e.to));
  const points=[...new Set(crossings)].sort((a,b)=>a-b);
  let cursor=e.from+clearance;
  for(const point of points){const stop=point-clearance;if(stop>cursor)result.push(e.horizontal?`M ${cursor},${e.line} L ${stop},${e.line}`:`M ${e.line},${cursor} L ${e.line},${stop}`);cursor=point+clearance;}
  const finish=e.to-clearance;
  if(finish>cursor)result.push(e.horizontal?`M ${cursor},${e.line} L ${finish},${e.line}`:`M ${e.line},${cursor} L ${e.line},${finish}`);
 }
 return result.join(' ');
}
const empty=():SaveState=>({values:Array(81).fill(0),notes:Array.from({length:81},()=>[]),elapsed:0,hints:0,completed:false,startedAt:null});
export default function App(){
 const professorTheme=window.location.pathname.includes('/professor');
 const mascot=professorTheme?'/puzzle-game-app/professor-approved.webp':'/puzzle-game-app/octo-approved.webp';
 const gameArtBase='/puzzle-game-app/';
 useEffect(()=>{document.body.classList.toggle('professor-theme',professorTheme);return()=>document.body.classList.remove('professor-theme')},[professorTheme]);
 const [selected,setSelected]=useState<string|null>(null),[mode,setMode]=useState<'som'|'classic'>('som'),[settingsOpen,setSettingsOpen]=useState(false);
 const [settings,setSettings]=useState({errors:true,hints:true,notes:true,...loadSettings()}),[futoshikiErrors,setFutoshikiErrors]=useState(false),[,setTick]=useState(0),[save,setSave]=useState<SaveState|null>(null),[active,setActive]=useState<number|null>(null),[history,setHistory]=useState<number[][]>([]),[confirmReset,setConfirmReset]=useState(false),[noteMode,setNoteMode]=useState(false);
 const all=[...puzzles,...classicPuzzles];const puzzle=all.find(p=>p.id===selected);const isCage=!!puzzle?.cages.length;
 useEffect(()=>{const t=window.setInterval(()=>setTick(x=>x+1),1000);return()=>clearInterval(t)},[]);
 useEffect(()=>{if(puzzle){const saved=loadSave(puzzle.id);const fresh=empty();const initial=saved?{...saved,values:saved.values.map((v,i)=>v||puzzle.givens[i])}:{...fresh,values:[...puzzle.givens]};setSave(initial);setActive(null);setHistory([])}},[selected]);
 useEffect(()=>{storeSettings(settings)},[settings]);useEffect(()=>{if(puzzle&&save)storeSave(puzzle.id,save)},[puzzle,save]);
 const elapsed=save?save.elapsed+(save.startedAt&&!save.completed?Math.max(0,Math.floor((Date.now()-save.startedAt)/1000)):0):0;
 function choose(id:string){setSelected(id);setSettingsOpen(false)}
 function put(n:number){if(!puzzle||!save||active===null||puzzle.givens[active]||save.completed)return;setHistory(h=>[...h,save.values]);if(noteMode&&settings.notes){const ns=save.notes.map(a=>[...a]);ns[active]=ns[active].includes(n)?ns[active].filter(x=>x!==n):[...ns[active],n];setSave({...save,notes:ns});return;}const values=[...save.values];values[active]=n;const completed=isSolved(puzzle,values);setSave({...save,values,completed,elapsed:completed?elapsed:save.elapsed,startedAt:completed?null:(save.startedAt??Date.now())});}
 function hint(){if(!puzzle||!save||save.completed)return;const candidates=save.values.map((v,i)=>v===0&&!puzzle.givens[i]?i:-1).filter(i=>i>=0);if(!candidates.length)return;const i=candidates[Math.floor(Math.random()*candidates.length)];setHistory(h=>[...h,save.values]);const values=[...save.values];values[i]=puzzle.solution[i];const completed=isSolved(puzzle,values);setSave({...save,values,hints:save.hints+1,completed,elapsed:completed?elapsed:save.elapsed,startedAt:completed?null:(save.startedAt??Date.now())});setActive(i)}
 function undo(){if(!save||!history.length)return;setSave({...save,values:history[history.length-1]});setHistory(h=>h.slice(0,-1));}
 function cageClasses(i:number){if(!puzzle||!isCage)return '';const cage=puzzle.cages.find(c=>c.cells.includes(i));if(!cage)return '';const r=Math.floor(i/9),c=i%9;const has=(rr:number,cc:number)=>rr>=0&&rr<9&&cc>=0&&cc<9&&cage.cells.includes(rr*9+cc);return ['cage-cell',!has(r-1,c)?'cage-top':'',!has(r+1,c)?'cage-bottom':'',!has(r,c-1)?'cage-left':'',!has(r,c+1)?'cage-right':'',Math.min(...cage.cells)===i?'cage-start':''].filter(Boolean).join(' ')}
 if(selected==='futoshiki-5')return <FutoshikiGame size={5} errorsEnabled={futoshikiErrors} onToggleErrors={()=>setFutoshikiErrors(v=>!v)} onBack={()=>setSelected(null)}/>;
 if(selected==='futoshiki-8')return <FutoshikiGame size={8} errorsEnabled={settings.errors} onToggleErrors={()=>setSettings({...settings,errors:!settings.errors})} onBack={()=>setSelected(null)}/>;
 if(selected==='wordle')return <WordleGame onBack={()=>setSelected(null)}/>;
 if(!puzzle)return <main className="shell"><header className="topbar"><div className="brand"><img className="brand-mascot" src={mascot} alt=""/><span>Puzzle Octo</span></div><button className="icon-btn" onClick={()=>setSettingsOpen(!settingsOpen)} aria-label="Settings"><Settings size={20}/></button></header>{settingsOpen?<section className="panel settings"><div className="eyebrow">PREFERENCES</div><h1>Settings</h1>{(['errors','hints','notes'] as const).map(k=><label className="setting-row" key={k}><span>{k==='errors'?'Direct error checking':k==='hints'?'Allow hints':'Candidate notes'}</span><input type="checkbox" checked={!!settings[k]} onChange={e=>setSettings({...settings,[k]:e.target.checked})}/></label>)}<button className="secondary full" onClick={()=>setSettingsOpen(false)}>Back to games</button></section>:<><section className="hero home-hero"><div className="hero-octo"><img src={mascot} alt="Puzzle Octo mascot"/><span className="hero-spark spark-one">✚</span><span className="hero-spark spark-two">✚</span><span className="hero-spark spark-three">✚</span></div><h1 className="home-brand-title">Puzzle <em>{professorTheme?"Professor":"Octo"}</em></h1></section><div className="home-game-list">
<button className="home-game-card" onClick={()=>{setMode('classic');setSelected('classic-library')}}><span className="home-game-icon"><img className="game-art-image" src={gameArtBase+'classic-sudoku.svg'} alt="Classic Sudoku grid"/></span><strong>Classic Sudoku</strong><ChevronRight className="home-chevron" size={27}/></button>
<button className="home-game-card" onClick={()=>{setMode('som');setSelected('library')}}><span className="home-game-icon"><img className="game-art-image" src={gameArtBase+'killer-sudoku.svg'} alt="Killer Sudoku cage grid"/></span><strong>Killer Sudoku</strong><ChevronRight className="home-chevron" size={27}/></button>
<button className="home-game-card" onClick={()=>setSelected('futoshiki-5')}><span className="home-game-icon"><img className="game-art-image" src={gameArtBase+'futoshiki.svg'} alt="Futoshiki inequality grid"/></span><strong>Futoshiki 5×5</strong><ChevronRight className="home-chevron" size={27}/></button>
<button className="home-game-card" onClick={()=>setSelected('futoshiki-8')}><span className="home-game-icon"><img className="game-art-image" src={gameArtBase+'futoshiki.svg'} alt="Futoshiki inequality grid"/></span><strong>Futoshiki 8×8</strong><ChevronRight className="home-chevron" size={27}/></button>
<button className="home-game-card" onClick={()=>setSelected('wordle')}><span className="home-game-icon"><img className="game-art-image" src={gameArtBase+'wordle.svg'} alt="Wordle letter tiles"/></span><strong>Wordle</strong><ChevronRight className="home-chevron" size={27}/></button>
</div></>}{(selected==='library'||selected==='classic-library')&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><div className="modal" onClick={e=>e.stopPropagation()}><div className="eyebrow">{mode==='som'?'SOM SUDOKU':'CLASSIC SUDOKU'}</div><h2>Choose your level</h2><p>Each difficulty has two puzzles. {mode==='som'?'Levels are estimated from cage size and sum constraints: smaller cages are generally more restrictive, while larger cages leave more possible combinations.':'Levels increase as the number of starting clues decreases.'}</p>{levels.map(l=><button className="modal-level" key={l} onClick={()=>choose((mode==='som'?puzzles:classicPuzzles).find(p=>p.difficulty===l)!.id)}>{l}<ChevronRight size={17}/></button>)}<button className="secondary full" onClick={()=>setSelected(null)}>Cancel</button></div></div>}</main>;
 return <main className="play-shell"><header className="topbar"><button className="back-btn" onClick={()=>setSelected(null)}><ArrowLeft size={18}/> Library</button><div className="brand compact"><img className="brand-mascot small" src={mascot} alt=""/> {isCage?"SomSudoku":"Classic Sudoku"}</div><button className="icon-btn" onClick={()=>setSettingsOpen(!settingsOpen)} aria-label="Settings"><Settings size={19}/></button></header>{settingsOpen&&<div className="settings-pop">{(['errors','hints','notes'] as const).map(k=><label className="setting-row" key={k}><span>{k==='errors'?'Direct error checking':k==='hints'?'Allow hints':'Candidate notes'}</span><input type="checkbox" checked={!!settings[k]} onChange={e=>setSettings({...settings,[k]:e.target.checked})}/></label>)}</div>}<div className="play-heading"><div><div className="eyebrow">{puzzle.difficulty.toUpperCase()} · {puzzle.id.slice(-2)}</div><h1>{isCage?'SomSudoku':'Classic Sudoku'}</h1></div><div className="timer">{String(Math.floor(elapsed/60)).padStart(2,'0')}:{String(elapsed%60).padStart(2,'0')}</div></div>{save?.completed&&<div className="octo-celebration"><div className="octo-confetti">✦　·　✧　·　✦</div><img className="octo-dance" src={mascot} alt="Dancing Puzzle Octo"/><div><strong>Gefeliciteerd!</strong><span>Puzzel voltooid!</span><small>{Math.floor(elapsed/60)}m {elapsed%60}s</small></div></div>}<div className="board-wrap"><div className={'board '+(isCage?'som-board':'classic-board')}>{Array.from({length:81},(_,i)=>{const given=!!puzzle.givens[i],value=save?.values[i]||0,wrong=!!(settings.errors&&value&&!given&&value!==puzzle.solution[i]);const same=active!==null&&value!==0&&value===save?.values[active];const cage=puzzle.cages.find(c=>c.cells.includes(i));const label=cage&&Math.min(...cage.cells)===i?cage.sum:null;return <button key={i} className={['cell',given?'given':'',active===i?'active':'',active!==null&&Math.floor(active/9)===Math.floor(i/9)?'related':'',active!==null&&active%9===i%9?'related':'',active!==null&&Math.floor(active/27)===Math.floor(i/27)&&Math.floor(active%9/3)===Math.floor(i%9/3)?'related':'',same?'same':'',wrong?'wrong':'',cageClasses(i)].join(' ')} onClick={()=>setActive(i)}>{label!==null&&<span className="cage-sum">{label}</span>}{value||''}{!value&&save?.notes[i]?.length?<span className="notes">{save.notes[i].join(' ')}</span>:null}</button>})}{isCage&&<svg className="cage-overlay" viewBox="0 0 900 900" preserveAspectRatio="none" aria-hidden="true"><path d={cagePath(puzzle)}/></svg>}</div><div className="cage-caption">{isCage?'No starting digits. Each dashed cage has a target sum; digits cannot repeat within a cage.':'Each row, column and 3×3 box must contain 1–9 once.'}</div></div><div className="number-pad">{Array.from({length:9},(_,i)=><button key={i+1} onClick={()=>put(i+1)}>{i+1}</button>)}</div><div className="tools"><button onClick={undo} disabled={!history.length}><Undo2 size={17}/>Undo</button><button onClick={()=>setNoteMode(!noteMode)} className={noteMode?'tool-active':''} disabled={!settings.notes}><span className="note-icon">✎</span>Notes</button><button onClick={hint} disabled={!settings.hints||save?.completed}><Lightbulb size={17}/>Hint</button><button onClick={()=>setConfirmReset(true)}><RotateCcw size={17}/>Restart</button></div>{confirmReset&&<div className="modal-backdrop"><div className="modal"><div className="eyebrow">RESET PUZZLE</div><h2>Start over?</h2><p>Your current progress on this puzzle will be cleared.</p><div className="modal-actions"><button className="secondary" onClick={()=>setConfirmReset(false)}>Cancel</button><button className="primary" onClick={()=>{clearSave(puzzle.id);setSave({...empty(),values:[...puzzle.givens]});setHistory([]);setActive(null);setConfirmReset(false)}}>Restart puzzle</button></div></div></div>}<div className="play-foot"><LockKeyhole size={13}/> Progress saves automatically on this device.</div></main>;
}
