export type DailyRecord={date:string;activeSeconds:number;completed:Array<{id:string;durationSeconds:number;at:number}>};
const KEY='puzzle-octo:activity:v1';
const today=()=>new Date().toLocaleDateString('en-CA');
function read():Record<string,DailyRecord>{try{return JSON.parse(localStorage.getItem(KEY)||'{}')}catch{return {}}}
function write(data:Record<string,DailyRecord>){localStorage.setItem(KEY,JSON.stringify(data))}
export function recordActiveSecond(){const d=read(),date=today(),r=d[date]||{date,activeSeconds:0,completed:[]};r.activeSeconds+=1;d[date]=r;write(d)}
export function recordCompletion(id:string,durationSeconds:number){const d=read(),date=today(),r=d[date]||{date,activeSeconds:0,completed:[]};if(!r.completed.some(x=>x.id===id)){r.completed.push({id,durationSeconds,at:Date.now()});d[date]=r;write(d)}}
export function activitySummary(){const d=read(),dates=Object.keys(d).sort(),qualified=dates.filter(x=>(d[x]?.activeSeconds||0)>=300);let streak=0,day=new Date();for(;;){const key=day.toLocaleDateString('en-CA');if(qualified.includes(key)){streak++;day.setDate(day.getDate()-1)}else break;}return {todaySeconds:d[today()]?.activeSeconds||0,todayPuzzles:d[today()]?.completed.length||0,streak,totalPuzzles:dates.reduce((n,x)=>n+(d[x]?.completed.length||0),0),days:dates.length}}
export function setActive(category:string,id:string){const key='puzzle-octo:active:'+category,old=localStorage.getItem(key);if(old&&old!==id){const oldKey=category==='futoshiki'?'puzzle-octo:futoshiki-'+old.slice(-1):category==='word-puzzle'?'puzzle-octo:word-puzzle':'puzzle-club:save:'+old;localStorage.removeItem(oldKey)}localStorage.setItem(key,id);localStorage.setItem('puzzle-octo:last-game',id)}
export function getActive(category:string){return localStorage.getItem('puzzle-octo:active:'+category)}
export function clearActive(category:string){localStorage.removeItem('puzzle-octo:active:'+category)}
