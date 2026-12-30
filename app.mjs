import {hz,round} from './model.mjs'
import * as sound from './audio.mjs'
const $=s=>document.querySelector(s), main=$('main')
const pages={test:'Sound test'}
let gains=[],trial=round(),step=0,vol=.035,fileName=''
const heading=(tag,title,copy)=>'<span class="tag">'+tag+'</span><h1>'+title+'</h1><p>'+copy+'</p>'
function chart(y){
 const line=y.map((v,i)=>[42+i*105,78-v*6].join(',')).join(' ')
 return '<svg viewBox="0 0 505 175" role="img" aria-label="Relative gain in dB"><path d="M20 78H485" stroke="#bcc9c4" stroke-dasharray="4"/><polyline points="'+line+'" fill="none" stroke="#107464" stroke-width="4"/>'+y.map((v,i)=>'<g transform="translate('+(42+i*105)+',0)" fill="#103f39" text-anchor="middle"><circle cy="'+(78-v*6)+'" r="5"/><text y="'+(63-v*6)+'">'+v.toFixed(1)+'</text><text y="161">'+hz[i]+' Hz</text></g>').join('')+'</svg>'
}
function controls(){
 return '<label>Playback level<input type="range" min="0" max=".20" step=".005" value="'+vol+'" id="volume"></label><button id="stop">Stop audio</button><output role="status"></output>'
}
function bind(){
 $('#volume').oninput=e=>sound.volume(vol=+e.target.value)
 $('#stop').onclick=halt
}
function halt(){sound.cancel();document.querySelectorAll('.playing').forEach(b=>b.classList.remove('playing'))}
function test(){
 main.innerHTML=heading('Listening lab','Find your sound.','Turn your device volume down first. Use the same headphones throughout. Compare the same short passage and pick the version you enjoy more.')
 if(gains.length===5){
  main.innerHTML+='<section class="card"><h2>Your preference</h2><p>Relative changes in dB on your current setup. This is a listening preference, not a hearing test.</p>'+chart(gains)+'<div class="row"><a class="btn primary" href="#match">See matches →</a><button id="again">Start over</button></div></section>'
  $('#again').onclick=()=>{gains=[];step=0;trial=round();test()}
  return
 }
 const n=gains.length*2+step
 main.innerHTML+='<div class="grid"><section class="card"><small>Comparison '+(n+1)+' / 10</small><progress max="10" value="'+n+'"></progress><div class="pair">'+['A','B'].map(a=>'<div><button class="listen">▷ '+a+'</button><button disabled class="pick">Prefer '+a+'</button></div>').join('')+'</div><button disabled class="pick">No preference</button></section><section class="card"><h3>Listening source</h3><p id="now"></p><label>Local audio · up to 40 MB<input id="file" type="file" accept="audio/*"></label><button id="reset">Use pink noise</button>'+controls()+'</section></div>'
 $('#now').textContent=fileName||'Built-in pink noise'
 bind()
 $('#reset').onclick=()=>{halt();sound.load(null);fileName='';test()}
 $('#file').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  halt();fileName='';$('#now').textContent='Loading…'
  try{await sound.load(f);fileName=f.name}catch{if($('#now'))$('#now').textContent='Unsupported file. Using pink noise.';return}
  if($('#now'))test()
 }
 const heard=new Set()
 document.querySelectorAll('.listen').forEach((b,i)=>b.onclick=async()=>{
  halt()
  const eq=hz.map((_,k)=>k===gains.length?trial.pair[i]:0)
  await sound.play(eq,vol)
  b.classList.add('playing');heard.add(i)
  if(heard.size===2)document.querySelectorAll('.pick').forEach(p=>p.disabled=false)
 })
 document.querySelectorAll('.pick').forEach((b,i)=>b.onclick=()=>{
  halt()
  const [a,z]=trial.choose(i)
  if(step){gains.push((a+z)/2);trial=round();step=0}
  else{trial=round(a,z);step=1}
  test()
 })
}
function render(){
 halt()
 const page=location.hash.slice(1)||'test'
 $('nav').innerHTML=Object.entries(pages).map(([key,title])=>'<a class="'+(key===page?'active':'')+'" href="#'+key+'">'+title+'</a>').join('')
 ;({test}[page]||test)()
 window.scrollTo(0,0)
}
window.onhashchange=render
render()
