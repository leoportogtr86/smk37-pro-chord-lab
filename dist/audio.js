(()=>{
const presets=[
{id:'piano',name:'Piano suave',family:'Teclas',description:'Ataque delicado e decaimento natural para estudar acordes.',wave:'sine',partials:[[1,1],[2,.3],[3,.13],[4,.06]],attack:.006,decay:.6,sustain:.12,cutoff:6500},
{id:'electric',name:'Piano elétrico',family:'Teclas',description:'Som arredondado com brilho metálico, ideal para jazz.',wave:'sine',partials:[[1,1],[2,.12],[3,.22],[7,.035]],attack:.008,decay:.9,sustain:.22,cutoff:5500},
{id:'organ',name:'Órgão',family:'Teclas',description:'Harmônicos sustentados para blues e acompanhamento.',wave:'sine',partials:[[.5,.3],[1,1],[2,.5],[3,.28],[4,.12]],attack:.015,decay:.1,sustain:.85,cutoff:6000},
{id:'strings',name:'Cordas',family:'Texturas',description:'Entrada gradual e som encorpado para harmonias longas.',wave:'sawtooth',partials:[[1,.5, -6],[1,.5,6],[2,.08]],attack:.16,decay:.25,sustain:.7,cutoff:2200},
{id:'pad',name:'Pad ambiente',family:'Texturas',description:'Camada suave e lenta para explorar progressões.',wave:'triangle',partials:[[1,.7,-8],[1,.7,8],[2,.15]],attack:.28,decay:.4,sustain:.65,cutoff:1400},
{id:'bell',name:'Sino',family:'Melódicos',description:'Som cristalino com harmônicos de campainha.',wave:'sine',partials:[[1,1],[2.76,.35],[5.4,.13]],attack:.004,decay:.45,sustain:.04,cutoff:12000},
{id:'bass',name:'Baixo sintético',family:'Sintetizadores',description:'Timbre grave e fechado para destacar o movimento do baixo.',wave:'triangle',partials:[[1,1],[.5,.5],[2,.1]],attack:.008,decay:.25,sustain:.4,cutoff:900},
{id:'chip',name:'Retro 8-bit',family:'Sintetizadores',description:'Onda quadrada de caráter retrô e ataque direto.',wave:'square',partials:[[1,1]],attack:.006,decay:.1,sustain:.5,cutoff:3800}
];
function synth(ctx,destination,n,duration,presetId='piano'){
const p=presets.find(p=>p.id===presetId)||presets[0],t=ctx.currentTime,end=t+duration,gain=ctx.createGain(),filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=p.cutoff;filter.Q.value=.5;filter.connect(gain);gain.connect(destination);const level=.23,pAttack=Math.min(p.attack,duration*.3),decay=Math.min(p.decay,duration*.4);
gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(level,t+pAttack);gain.gain.exponentialRampToValueAtTime(Math.max(.001,level*p.sustain),t+pAttack+decay);gain.gain.setValueAtTime(Math.max(.001,level*p.sustain),Math.max(t+pAttack+decay,end-.14));gain.gain.exponentialRampToValueAtTime(.0001,end);
const oscillators=p.partials.map(([ratio,amplitude,detune=0])=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=p.wave;o.frequency.value=440*2**((n-69)/12)*ratio;o.detune.value=detune;g.gain.value=amplitude/p.partials.reduce((sum,x)=>sum+x[1],0);o.connect(g);g.connect(filter);o.start(t);o.stop(end+.03);o.onended=()=>{o.disconnect();g.disconnect();};return o;});
let cleaned=0;oscillators.forEach(o=>{const old=o.onended;o.onended=()=>{old();if(++cleaned===oscillators.length){filter.disconnect();gain.disconnect();}};});return{gain,osc:{stop(time){oscillators.forEach(o=>{try{o.stop(time)}catch{}});}}};
}
function metronome(ctx,destination,onBeat){
let timer=null,next=0,beat=0,bpm=80,beats=4,ticks=0;const scheduled=new Set(),visualTimers=new Set();
function click(time,index){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=index===0?1500:1000;g.gain.setValueAtTime(.0001,time);g.gain.linearRampToValueAtTime(index===0?.35:.22,time+.002);g.gain.exponentialRampToValueAtTime(.0001,time+.045);o.connect(g);g.connect(destination);o.start(time);o.stop(time+.05);scheduled.add(o);o.onended=()=>{scheduled.delete(o);o.disconnect();g.disconnect();};const id=setTimeout(()=>{visualTimers.delete(id);ticks++;onBeat(index,ticks);},Math.max(0,(time-ctx.currentTime)*1000));visualTimers.add(id);}
function schedule(){if(ctx.state!=='running')return;while(next<ctx.currentTime+.1){if(next<ctx.currentTime-.1)next=ctx.currentTime+.02;click(next,beat);next+=60/bpm;beat=(beat+1)%beats;}}
function stop(){clearInterval(timer);timer=null;for(const o of scheduled){try{o.stop()}catch{}}scheduled.clear();for(const id of visualTimers)clearTimeout(id);visualTimers.clear();beat=0;}
return{start(){stop();next=ctx.currentTime+.03;timer=setInterval(schedule,25);schedule();},stop,setTempo(value){bpm=Math.max(40,Math.min(200,Number(value)||80));},setBeats(value){beats=Number(value);beat=0;},get running(){return timer!==null;},get ticks(){return ticks;}};
}
window.LabAudio={presets,synth,metronome};
})();
