process.chdir(__dirname);   // primero hay que ejecutar build.py
const fs=require('fs');
global.DATA=JSON.parse(fs.readFileSync('data.json','utf8'));
const src=fs.readFileSync('vm.js','utf8');
const ui=fs.readFileSync('ui.js','utf8');
const cat=ui.slice(0,ui.indexOf('/* ============ Estado'));
const {F,Board,Machine,SixServos}=new Function(src+cat+';return {F:FIRMWARES,Board,Machine,SixServos}')();
for(const f of F){
  let n={on:0,off:0,rt:0,cc:0}; const out=[];
  const hw=new Board({out:b=>{out.push(b); if(b[0]>=0xF8)n.rt++; else if((b[0]&0xF0)==0x90&&b[2])n.on++; else if((b[0]&0xF0)==0xB0)n.cc++; else n.off++;}});
  hw.pots=f.pots.slice(); const m=new Machine(f.cls,hw,f.cfg);
  let next=0,tail='';
  try{
  for(let t=0;t<20000;t+=4){
    if(f.clock){ if(t>=next){ next+=20; if(f.clock==='pin8'){m.advance(t);hw.clockPin=1;m.advance(t+5);hw.clockPin=0;} else {m.advance(t);m.fw.midiIn([0xF8]);} } }
    if(t===2000){hw.pots=hw.pots.map(v=>v>500?v-150:v+150);}
    if(f.notesIn){ const c=f.notesIn-1; if(t%400===0) m.fw.midiIn([0x90|c,f.notesIn===10?36:60,100]); if(t%400===200) m.fw.midiIn([0x80|c,f.notesIn===10?36:60,0]); }
    m.advance(t);
    if(m.fw.e){let peak=0; for(let i=0;i<62;i++){const s=m.fw.e.sample(); peak=Math.max(peak,Math.abs(s-2048));} m.peak=Math.max(m.peak||0,peak);}
  }
  console.log(f.id.padEnd(10),JSON.stringify(n),m.peak!==undefined?'peak '+m.peak:'',hw.cv?JSON.stringify(hw.cv):'',JSON.stringify(m.fw.state()).slice(0,170));
  const bad=out.filter(b=>b.some(x=>!Number.isInteger(x))); if(bad.length)console.log('  BYTES MALOS',bad.slice(0,3));
  }catch(e){console.log(f.id,'ERROR',e.stack)}
}
