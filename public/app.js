const NUM='917306448145',CATS=[['Crochet','/images/crochet-yarn.png'],['Crochet Flowers','/images/crochet-flower.png'],['Pipe Cleaner Bouquets','/images/pipe-cleaner-bouquet.png'],['Keychains','/images/keychain.png'],['Hamper Boxes','/images/hamper-box.png'],['Gifts','/images/gift-box.png'],['Others','/images/others.png']];
let P=[],cur='All',W=JSON.parse(localStorage.getItem('w')||'[]');
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const wa=t=>'https://wa.me/'+NUM+'?text='+encodeURIComponent(t);
const emo=c=>`<img class="fb-ic" src="${(CATS.find(x=>x[0]===c)||CATS[0])[1]}" alt="" loading="lazy" decoding="async">`;
setTimeout(()=>$('intro').classList.add('hide'),1600);
$('cats').innerHTML=CATS.map(c=>`<div class="cat" data-c="${c[0]}"><span class="cat-ic"><img src="${c[1]}" alt="${c[0]}" loading="lazy" decoding="async"></span><span class="cat-name">${c[0]}</span></div>`).join('');
$('chips').innerHTML=['All',...CATS.map(c=>c[0])].map(c=>`<button class="chip${c=='All'?' on':''}" data-c="${c}">${c}</button>`).join('');
document.addEventListener('click',e=>{const b=e.target.closest('[data-c]');if(b){cur=b.dataset.c;document.querySelectorAll('.chip').forEach(x=>x.classList.toggle('on',x.dataset.c===cur));render();if(b.classList.contains('cat'))$('shop').scrollIntoView()}
 const h=e.target.closest('[data-h]');if(h){const i=h.dataset.h;W=W.includes(i)?W.filter(x=>x!==i):[...W,i];localStorage.setItem('w',JSON.stringify(W));render();wl()}});
const img=p=>p.image?`<img src="${p.image}" alt="${esc(p.name)} – handmade ${esc(p.category)}" loading="lazy">`:emo(p.category);
function render(){const L=P.filter(p=>cur=='All'||p.category==cur);
 $('grid').innerHTML=L.length?L.map(p=>{const d=p.oldPrice>p.price?Math.round(100-p.price/p.oldPrice*100):0;
 return`<article class="card rv"><div class="im">${img(p)}</div>${d?`<span class="tag">-${d}%</span>`:''}<button class="heart" data-h="${p.id}" aria-label="Wishlist">${W.includes(p.id)?'❤️':'🤍'}</button>
 <div class="info"><small>${esc(p.category)}</small><h3>${esc(p.name)}</h3><div class="pr">₹${p.price}${d?`<s>₹${p.oldPrice}</s>`:''}</div><a href="${wa('Hi Loopelle! I want to order: '+p.name+' (₹'+p.price+')')}" target="_blank" rel="noopener">Order on WhatsApp</a></div></article>`}).join(''):'<p class="sub">No products yet.</p>';
 $('wc').textContent=W.length;obs()}
function wl(){const L=P.filter(p=>W.includes(p.id));$('wl').innerHTML=L.length?L.map(p=>`<div class="wi"><i>${p.image?`<img src="${p.image}" alt="">`:emo(p.category)}</i><div><b>${esc(p.name)}</b><br>₹${p.price}</div><button class="ic" data-h="${p.id}">✕</button></div>`).join('')+`<a class="btn" style="display:block;text-align:center;margin-top:20px" target="_blank" href="${wa('Hi Loopelle! I am interested in: '+L.map(p=>p.name).join(', '))}">Enquire on WhatsApp</a>`:'<p class="sub" style="margin-top:30px">Tap 🤍 on a product to save it here.</p>'}
$('wbtn').onclick=()=>{wl();$('drawer').classList.add('open')};$('wx').onclick=()=>$('drawer').classList.remove('open');
const togSide=o=>{$('mside').classList.toggle('open',o);$('mback').classList.toggle('open',o);$('mbtn').classList.toggle('open',o);$('mbtn').setAttribute('aria-expanded',o);$('mside').setAttribute('aria-hidden',!o);$('mback').setAttribute('aria-hidden',!o);document.body.style.overflow=o?'hidden':''};
$('mbtn').onclick=()=>togSide(!$('mside').classList.contains('open'));
$('mx').onclick=$('mback').onclick=()=>togSide(false);
document.querySelectorAll('#mside .ms-nav a').forEach(a=>a.addEventListener('click',()=>togSide(false)));
document.addEventListener('keydown',e=>{if(e.key==='Escape')togSide(false)});
$('cf').onsubmit=e=>{e.preventDefault();open(wa(`New enquiry – Loopelle\nName: ${$('n').value}\nPhone: ${$('p').value}\nProduct: ${$('pd').value}\nMessage: ${$('m').value}`),'_blank')};
const io=new IntersectionObserver(a=>a.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{threshold:.12});
function obs(){document.querySelectorAll('.rv:not(.in)').forEach(e=>io.observe(e))}
fetch('/api/products').then(r=>r.json()).then(d=>{P=d;render()}).catch(()=>render());obs();
fetch('/api/gallery').then(r=>r.ok?r.json():[]).then(items=>{
  const g=$('gallery');if(!g)return;
  g.innerHTML=items.length?items.map(x=>`<div class="gal-item"><img src="${esc(x.image)}" alt="${esc(x.title||'Loopelle gallery')}" loading="lazy"></div>`).join(''):'<p class="sub" style="grid-column:1/-1;margin:10px 0 0">Gallery photos coming soon.</p>';
}).catch(()=>{});
const hf=document.querySelector('.hero-flower');
if(hf&&!matchMedia('(prefers-reduced-motion: reduce)').matches){let raf=0;const upd=()=>{raf=0;const p=Math.min(1,Math.max(0,scrollY/Math.max(1,innerHeight)));hf.style.setProperty('--scroll-rot',(p*45).toFixed(2)+'deg')};addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(upd)},{passive:true});upd()}
