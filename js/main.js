(function(){
  var root=document.documentElement;

  /* Theme toggle */
  var themeBtn=document.getElementById('theme');
  function isDark(){
    var t=root.getAttribute('data-theme');
    if(t)return t==='dark';
    return !!(window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);
  }
  themeBtn.addEventListener('click',function(){
    root.setAttribute('data-theme',isDark()?'light':'dark');
  });

  /* Scroll reveals: content stays readable if the observer never runs */
  var targets=[].slice.call(document.querySelectorAll('.reveal,.draw'));
  if(!window.gsap&&'IntersectionObserver' in window){
    root.classList.add('js');
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}
      });
    },{rootMargin:'0px 0px -8% 0px',threshold:0.08});
    targets.forEach(function(el){io.observe(el);});
  }

    /* ===== GSAP + ScrollTrigger animations ===== */
    if(window.gsap&&window.ScrollTrigger){
    gsap.registerPlugin(ScrollTrigger);
    var EASE='power4.out';          /* strong ease-out, close to the site's --ease-out */
    var mm=gsap.matchMedia();

    /* Full motion */
    mm.add('(prefers-reduced-motion: no-preference)',function(){

      /* 1. Hero intro: rare, once per visit, so a longer duration is fine */
      var lines = gsap.utils.toArray('.hero .line');
      gsap.set(lines, { visibility: 'visible' });

      var intro = gsap.timeline({
        defaults: { ease: EASE }
      });

      intro
        .from(lines, {
          yPercent: 105,
          duration: 1.05,
          stagger: .14
        }, .1)
        .fromTo('.hero .fade-in',
          { opacity: 0, y: 16 },
          {
            opacity: 1,
            y: 0,
            duration: .7,
            stagger: .08
          },
          .45
        );

      /* 2. Scroll reveals: batched so items entering together stagger 60ms */
      ScrollTrigger.batch('.reveal',{
        start:'top 88%',
        once:true,
        onEnter:function(batch){
          gsap.fromTo(batch,
            {opacity:0,y:24},
            {opacity:1,y:0,duration:.7,ease:EASE,stagger:.06,overwrite:true,
              onComplete:function(){gsap.set(batch,{clearProps:'transform'});}});
        }
      });

      /* 3. Timeline lines draw as you scroll (one trigger per timeline) */
      gsap.utils.toArray('.tl').forEach(function(tl){
        gsap.fromTo(tl.querySelector('.tl-fill'),
          {scaleY:0},
          {scaleY:1,ease:'none',
           scrollTrigger:{trigger:tl,start:'top 70%',end:'bottom 70%',scrub:.4}});
      });

      /* 4. Screenshot galleries: soft rise and fade, staggered */
      gsap.utils.toArray('.shots').forEach(function(group){
        gsap.fromTo(group.querySelectorAll('.shot-fig'),
          {opacity:0,y:20},
          {opacity:1,y:0,duration:.7,ease:EASE,stagger:.07,
           scrollTrigger:{trigger:group,start:'top 85%',once:true}});
      });

      /* 5. Certificate + product carousel cards */
      gsap.utils.toArray('.certs, .prod-grid').forEach(function(carousel){

      var cards = carousel.querySelectorAll('.cert, .prod');

      if(!cards.length) return;

      gsap.fromTo(cards,
        {
          y:24,
          rotateY:4,
          scale:.97
        },
        {
          y:0,
          rotateY:0,
          scale:1,
          duration:.65,
          ease:EASE,
          stagger:.07,
          clearProps:'transform',
          scrollTrigger:{
            trigger:carousel,
            start:'top 90%',
            once:true
          }
        }
      );

      });


      /* Direction-aware carousel movement */
      gsap.utils.toArray('.carousel-wrap').forEach(function(wrapper){

      var cards = wrapper.querySelectorAll('.cert, .prod');

      if(!cards.length) return;

      ScrollTrigger.create({
        trigger:wrapper,
        start:'top 90%',
        end:'bottom 10%',

        onUpdate:function(self){

          var amount = Math.min(
            Math.abs(self.getVelocity()) / 7000,
            1
          );

          if(amount < 0.05) return;

          var movement = self.direction === 1
            ? -3 * amount
            : 3 * amount;

          cards.forEach(function(card){

            gsap.to(card,{
              y:movement,
              duration:.2,
              overwrite:true,
              ease:'power2.out'
            });

          });

        }

      });

      });
    });

    ScrollTrigger.config({ignoreMobileResize:true});
    window.addEventListener('load',function(){ScrollTrigger.refresh();});
    /* Reduced motion: fades only, no movement */
    mm.add('(prefers-reduced-motion: reduce)',function(){
      gsap.to('.hero .fade-in',{opacity:1,duration:.3,stagger:.05});
      ScrollTrigger.batch('.reveal',{
        start:'top 90%',once:true,
        onEnter:function(b){gsap.to(b,{opacity:1,duration:.3,stagger:.05});}
      });
    });
  }else{
    /* GSAP failed to load: show everything, old animations take over */
    root.classList.remove('gs');
  }

  /* Horizontal carousels */
  [].slice.call(document.querySelectorAll('.carousel-wrap')).forEach(function(wrapper){

  var carousel = wrapper.querySelector('.certs, .prod-grid');
  var prev = wrapper.querySelector('.carousel-prev');
  var next = wrapper.querySelector('.carousel-next');

  if(!carousel || !prev || !next) return;

  function getStep(){
    var card = carousel.querySelector('.cert, .prod');

    if(!card) return carousel.clientWidth * .8;

    return card.getBoundingClientRect().width + 20;
  }

  prev.addEventListener('click',function(){
    carousel.scrollBy({
      left:-getStep(),
      behavior:'smooth'
    });
  });

  next.addEventListener('click',function(){
    carousel.scrollBy({
      left:getStep(),
      behavior:'smooth'
    });
  });

  });

    /* Product covers: box follows the image shape */
    [].slice.call(document.querySelectorAll('.prod-img img')).forEach(function(img){
    function fit(){
      if(!img.naturalWidth)return;
      var r=img.naturalWidth/img.naturalHeight;
      img.parentNode.style.aspectRatio=img.naturalWidth+' / '+img.naturalHeight;
      img.closest('.prod').classList.add(r>1.05?'is-landscape':r<.95?'is-portrait':'is-square');
      if(window.ScrollTrigger)ScrollTrigger.refresh();
    }
    if(img.complete)fit();else img.addEventListener('load',fit);
  });

    /* Timeline: mark entries that are current */
    [].slice.call(document.querySelectorAll('.tl-date')).forEach(function(d){
    if(/\b(now|present)\b/i.test(d.textContent))d.closest('.tl-item').classList.add('now');
  });

  /* Clock and time zone comparison */
  var MANILA='Asia/Manila';
  var phtEl=document.getElementById('pht');
  var tzSel=document.getElementById('tz');
  var tzOut=document.getElementById('tz-out');

  function offsetMin(tz,d){
    var f=new Intl.DateTimeFormat('en-US',{timeZone:tz,hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'});
    var p={};
    f.formatToParts(d).forEach(function(x){p[x.type]=x.value;});
    var asUTC=Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
    return Math.round((asUTC-Math.floor(d.getTime()/1000)*1000)/60000);
  }
  function fmt(tz,opts,d){return new Intl.DateTimeFormat('en-US',Object.assign({timeZone:tz},opts)).format(d);}
  function deviceZone(){
    try{return Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';}catch(e){return 'UTC';}
  }
  var lastPht='',lastOut='';
  function tick(){
    if(document.hidden)return;var now=new Date();
    try{
      var pht=fmt(MANILA,{hour:'numeric',minute:'2-digit',hour12:true},now)+' Philippine Time';
      if(pht!==lastPht){phtEl.textContent=pht;lastPht=pht;}
      var tz=tzSel.value==='local'?deviceZone():tzSel.value;
      var theirs=fmt(tz,{weekday:'short',hour:'numeric',minute:'2-digit',hour12:true},now);
      var diff=offsetMin(MANILA,now)-offsetMin(tz,now);
      var msg;
      if(diff===0){msg='It is '+theirs+' where you are, the same time as Tagum City.';}
      else{
        var h=Math.abs(diff)/60;
        var hs=(h%1)?h.toFixed(1):String(h);
        msg='It is '+theirs+' where you are. Tagum City is '+hs+(h===1?' hour ':' hours ')+(diff>0?'ahead of you.':'behind you.');
      }
      if(msg!==lastOut){tzOut.textContent=msg;lastOut=msg;}
    }catch(e){}
  }
  tzSel.addEventListener('change',function(){lastOut='';tick();});
  tick();
  setInterval(tick,5000);

  /* Screenshot viewer */
  var lb=document.getElementById('lb');
  var lbImg=document.getElementById('lb-img');
  var lbCap=document.getElementById('lb-cap');
  var lbClose=document.getElementById('lb-close');
  var lastFocus=null,lbTimer=0;
  function openLb(btn){
    var im=btn.querySelector('img');
    lbImg.src=im.src;lbImg.alt=im.alt;lbCap.textContent=btn.getAttribute('data-cap')||'';
    lastFocus=btn;clearTimeout(lbTimer);lb.hidden=false;
    requestAnimationFrame(function(){requestAnimationFrame(function(){lb.classList.add('open');});});
    lbClose.focus();
  }
  function closeLb(){
    lb.classList.remove('open');
    lbTimer=setTimeout(function(){lb.hidden=true;lbImg.removeAttribute('src');},220);
    if(lastFocus)lastFocus.focus();
  }
  [].slice.call(document.querySelectorAll('.shot')).forEach(function(b){
    b.addEventListener('click',function(){openLb(b);});
  });
  lbClose.addEventListener('click',closeLb);
  lb.addEventListener('click',function(e){if(e.target===lb)closeLb();});
  document.addEventListener('keydown',function(e){
    if(lb.hidden)return;
    if(e.key==='Escape')closeLb();
    if(e.key==='Tab'){e.preventDefault();lbClose.focus();}
  });

  /* Copy buttons */
  var live=document.getElementById('live');
  [].slice.call(document.querySelectorAll('.copy')).forEach(function(btn){
    btn.addEventListener('click',function(){
      var text=btn.getAttribute('data-copy');
      function done(){
        btn.classList.add('done');
        live.textContent='Copied '+text;
        setTimeout(function(){btn.classList.remove('done');live.textContent='';},1600);
      }
      function fallback(){
        var el=document.getElementById(btn.getAttribute('data-target'));
        if(el&&window.getSelection){
          var r=document.createRange();r.selectNodeContents(el);
          var s=window.getSelection();s.removeAllRanges();s.addRange(r);
        }
      }
      try{
        navigator.clipboard.writeText(text).then(done,fallback);
      }catch(e){fallback();}
    });
  });

  /* Portfolio navigation, reading progress and compact return-to-top control */
  var progressBar=document.getElementById('reading-progress-bar');
  var backToTop=document.querySelector('.back-to-top');
  var navLinks=[].slice.call(document.querySelectorAll('.nav-links a[href^="#"]'));
  var sections=navLinks.map(function(link){
    return document.querySelector(link.getAttribute('href'));
  }).filter(Boolean);
  var scrollQueued=false;
  function updateReadingProgress(){
    var max=document.documentElement.scrollHeight-window.innerHeight;
    var progress=max>0?Math.min(1,Math.max(0,window.scrollY/max)):0;
    if(progressBar)progressBar.style.transform='scaleX('+progress+')';
    if(backToTop)backToTop.classList.toggle('is-visible',window.scrollY>640);
    scrollQueued=false;
  }
  window.addEventListener('scroll',function(){
    if(!scrollQueued){
      scrollQueued=true;
      window.requestAnimationFrame(updateReadingProgress);
    }
  },{passive:true});
  window.addEventListener('resize',updateReadingProgress);
  updateReadingProgress();

  if('IntersectionObserver' in window){
    var sectionObserver=new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if(!entry.isIntersecting)return;
        navLinks.forEach(function(link){
          if(link.getAttribute('href')==='#'+entry.target.id){
            link.setAttribute('aria-current','location');
          }else{
            link.removeAttribute('aria-current');
          }
        });
      });
    },{rootMargin:'-18% 0px -68% 0px',threshold:0});
    sections.forEach(function(section){sectionObserver.observe(section);});
  }

})();

/* Mobile safety refresh */
window.addEventListener('load', function(){

if(typeof ScrollTrigger !== 'undefined'){
  ScrollTrigger.refresh();
}

});
