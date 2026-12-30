import {target,rank} from "./model.mjs"
const items=await fetch("data/iems.json").then(r=>r.json()), ears=[null,null]
let base=-1,budget="",owned=0
import {hz,round} from './model.mjs'
import * as sound from './audio.mjs'
const $=s=>document.querySelector(s), main=$('main')
const pages={test:'Sound test',match:'Match',tune:'Tune'}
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
 ;({test,match,tune}[page]||test)()
 window.scrollTo(0,0)
}
window.onhashchange=render

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const names=()=>items.map((m,i)=>'<option value="'+i+'">'+esc(m.name)+'</option>').join('')
const goal=()=>target(items,base,gains.length===5?gains:[])
function baseline(){
 return '<label>Headphones used for test<select id="base"><option value="-1">Unknown · use catalogue median</option>'+names()+'</select></label>'
}
function match(){
 main.innerHTML=heading('Catalogue','Find a closer match.',gains.length===5?'Ranked against your five listening choices, refined over ten comparisons.':'Preview using the catalogue median or selected reference. Finish the sound test to personalize.')+
 '<div class="grid">'+baseline()+'<label>Budget in USD · optional<input id="budget" type="number" min="0" placeholder="Any budget" value="'+budget+'"></label></div><p>Prices are historical review figures or your own entries. Within budget comes first, then unknown, then over. Lower sound error is closer. Fit uses the smaller measured ear on each axis.</p><div class="row"><a href="#test">Sound test →</a><a href="#scan">Measure ears →</a></div><div class="grid" id="results"></div>'
 $('#base').value=base
 $('#base').onchange=e=>{base=+e.target.value;results()}
 $('#budget').oninput=e=>{budget=e.target.value;results()}
 results()
}
function results(){
 $('#results').innerHTML=rank(items,goal(),ears.filter(Boolean),+budget).map(({item:m,id,error,gap,tier},i)=>
 '<article class="card"><div class="row"><small>#'+(i+1)+' / '+error.toFixed(2)+' dB RMS error</small><b>'+(m.usd==null?'Price unknown':'$'+m.usd)+'</b></div><h3>'+esc(m.name)+'</h3><p>'+(tier===2?'Above budget. ':tier===1?'Budget uncertain. ':budget>0?'Within budget. ':'')+(gap==null?'Comfort unknown · '+(!m.shellMm?'missing shell dimensions':'scan needed'):(gap<0?'Possible pressure':'May fit')+' · '+gap.toFixed(1)+' mm minimum clearance')+'</p><p>Confidence · '+(base>=0&&gains.length===5&&ears.filter(Boolean).length===2&&gap!=null&&(!budget||m.usd!=null)?'moderate':'low')+' · '+(gains.length!==5?'no completed test':base<0?'assumed reference':'five sample points')+'</p><button data-tune="'+id+'">Tune this IEM ↗</button><details><summary>Price & shell details</summary><p>'+(m.source?'<a href="'+m.source+'" target="_blank" rel="noreferrer">Review price source</a>':'Published price unknown')+'. Enter your own figures for this session.</p><form data-id="'+id+'">'+['Price USD','Shell width mm','Shell height mm'].map((l,k)=>'<label>'+l+'<input type="number" step="any" min=".01" placeholder="Unknown" value="'+([m.usd,...(m.shellMm||[])][k]??'')+'"></label>').join('')+'<button>Update ranking</button></form></details>'+reviews(m)+'</article>').join('')
 document.querySelectorAll('form[data-id]').forEach(f=>f.onsubmit=e=>{
  e.preventDefault()
  const [price,w,h]=Array.from(f.querySelectorAll('input'),x=>+x.value)
  if(!!w!==!!h)return alert('Enter both shell dimensions or leave both blank.')
  const m=items[f.dataset.id]
  m.usd=price||null;m.shellMm=w?[w,h]:null;results()
 })
 document.querySelectorAll('[data-tune]').forEach(b=>b.onclick=()=>{owned=+b.dataset.tune;location.hash='tune'})
}
function reviews(){return ''}
import {eq} from './model.mjs'
function tune(){
 const m=items[owned], preset=eq(m,goal())
 main.innerHTML=heading('Parametric EQ','Tune your pair.',gains.length===5?'Your listening preference is applied to the selected test reference.':'Preview only. Complete the blind test for a personal target.')+
 '<div class="grid"><section class="card"><label>Owned IEM<select id="owned">'+names()+'</select></label>'+baseline()+chart(preset.gains)+'<p>Approximate gain in dB. Five peaks limited to ±6 dB each. Conservative preamp accounts for overlapping boosts.</p></section><section class="card"><h3>Equalizer APO</h3><pre>'+preset.text+'</pre><a class="btn primary" download="EarMatch-'+esc(m.name)+'.txt" href="data:text/plain;charset=utf-8,'+encodeURIComponent(preset.text)+'">Export EQ ↓</a></section></div>'
 $('#base').value=base;$('#owned').value=owned
 $('#base').onchange=e=>{base=+e.target.value;tune()}
 $('#owned').onchange=e=>{owned=+e.target.value;tune()}
}
render()
