const dialog=document.querySelector('.lightbox');
document.querySelectorAll('[data-lightbox]').forEach(button=>button.addEventListener('click',()=>{if(!dialog||!dialog.showModal)return;const image=button.querySelector('img');dialog.querySelector('img').src=image.src;dialog.querySelector('img').alt=image.alt;dialog.querySelector('p').textContent=image.alt;dialog.showModal()}));
if(dialog){dialog.querySelector('button').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})}
const filters=document.querySelectorAll('[data-filter]');filters.forEach(button=>button.addEventListener('click',()=>{filters.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));document.querySelectorAll('[data-category]').forEach(card=>card.hidden=button.dataset.filter!=='all'&&card.dataset.category!==button.dataset.filter)}));

const carousel=document.querySelector('[data-hero-slideshow]');
if(carousel){
  const slides=[...carousel.querySelectorAll('.hero-slide')];
  const caption=carousel.querySelector('[data-hero-caption]');
  const count=carousel.querySelector('[data-hero-count]');
  const status=carousel.querySelector('[data-hero-status]');
  const pause=carousel.querySelector('[data-hero-pause]');
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let index=0,timer,playing=!motion.matches;
  const pad=n=>String(n).padStart(2,'0');
  function display(next,manual=false){
    index=(next+slides.length)%slides.length;
    slides.forEach((slide,i)=>{
      const active=i===index;
      slide.classList.toggle('is-active',active);
      slide.setAttribute('aria-hidden',String(!active));
      if(slide.matches('a'))slide.tabIndex=active?0:-1;
    });
    caption.textContent=slides[index].dataset.caption;
    count.textContent=pad(index+1)+' / '+pad(slides.length);
    if(manual)status.textContent='Slide '+(index+1)+' of '+slides.length+': '+caption.textContent;
  }
  function schedule(){
    clearTimeout(timer);
    if(playing&&!document.hidden)timer=setTimeout(()=>{display(index+1);schedule()},4000);
  }
  function move(delta){display(index+delta,true);schedule()}
  function setPlaying(value){
    playing=value;
    pause.setAttribute('aria-label',playing?'Pause slideshow':'Play slideshow');
    pause.firstElementChild.textContent=playing?'Ⅱ':'▶';
    schedule();
  }
  carousel.querySelector('[data-hero-prev]').addEventListener('click',()=>move(-1));
  carousel.querySelector('[data-hero-next]').addEventListener('click',()=>move(1));
  pause.addEventListener('click',()=>setPlaying(!playing));
  carousel.addEventListener('keydown',e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
  });
  document.addEventListener('visibilitychange',schedule);
  motion.addEventListener('change',e=>setPlaying(!e.matches));
  setPlaying(playing);
}
