// DENGE TESTİ — binlerce maçı simüle edip kazanma oranlarını yazar.
// Çalıştır: proje klasöründe  node tools/denge-testi.mjs 150
// (sayı = her eşleşme için maç sayısı; büyüdükçe yavaşlar ama daha kesin olur)
import { Sim } from '../js/game/sim.js';
import { ORDER, ANTI } from '../js/characters/index.js';
const N=+process.argv[2]||150;
const wins={}; for (const a of ORDER) wins[a]={w:0,g:0};
let aw=0,ag=0; const dur=[];
for (const a of ORDER) for (const b of ORDER) { if (a>=b) continue;
  for (let s=0;s<N;s++){ const sim=new Sim(s*7919+a.length*31+b.length*7, [{key:'a',char:a,name:'a'},{key:'b',char:b,name:'b'}]);
    const r=sim.runToEnd(); dur.push(r.duration); const w=r.ranking[0]==='a'?a:b;
    wins[a].g++;wins[b].g++;wins[w].w++;
    if (ANTI[a]===b||ANTI[b]===a){ag++; const x=ANTI[a]===b?'a':'b'; if(r.ranking[0]===x) aw++;}
  }}
const line=(o)=>ORDER.map(k=>k.slice(0,4)+':'+(o[k].w/o[k].g*100).toFixed(0)).join(' ');
console.log('1v1  ', line(wins)); console.log('anti win%', (aw/ag*100).toFixed(1));
dur.sort((x,y)=>x-y); console.log('1v1 dur med',dur[dur.length>>1],'p90',dur[Math.floor(dur.length*.9)]);
const fw={}; for(const k of ORDER) fw[k]={w:0,g:0}; const fd=[];
let seed=1; const rnd=()=>{seed=(seed*1103515245+12345)%2147483648; return seed/2147483648;};
for(let s=0;s<N*10;s++){ const pick=[]; for(let i=0;i<6;i++) pick.push({key:'p'+i,name:'p'+i,char:ORDER[Math.floor(rnd()*8)]});
  const sim=new Sim(s*13+1,pick); const r=sim.runToEnd(); fd.push(r.duration);
  for(const p of pick) fw[p.char].g++; fw[r.stats[r.ranking[0]].char].w++; }
console.log('6p(17)', line(fw));
fd.sort((x,y)=>x-y); console.log('6p dur med',fd[fd.length>>1],'p90',fd[Math.floor(fd.length*.9)]);
