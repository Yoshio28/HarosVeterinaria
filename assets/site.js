(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.getElementById('year').textContent = new Date().getFullYear();

  /* Video: con reduced-motion solo el póster */
  var v = document.getElementById('hero-video');
  function syncVideo(){
    if(!v) return;
    if(reduce.matches){ v.removeAttribute('autoplay'); v.pause(); }
    else { var p = v.play(); if(p && p.catch) p.catch(function(){}); }
  }
  syncVideo();

  /* Horario: día actual y estado, en hora de Hermosillo (UTC-7, sin horario de verano) */
  var H = {0:[],1:[[9,15],[16,19]],2:[[9,15],[16,19]],3:[[9,15],[16,19]],4:[[9,15],[16,19]],5:[[9,15],[16,19]],6:[[9,15]]};
  var now = new Date(Date.now() - 7*3600e3);
  var day = now.getUTCDay(), h = now.getUTCHours() + now.getUTCMinutes()/60;
  var row = document.querySelector('#hours tr[data-day="'+day+'"]');
  if(row){
    row.classList.add('today');
    var b = document.createElement('span'); b.className = 'badge'; b.textContent = 'Hoy';
    row.querySelector('th').appendChild(b);
  }
  var open = H[day].some(function(r){ return h >= r[0] && h < r[1]; });
  var st = document.getElementById('status'), tx = document.getElementById('status-text');
  if(open){ st.classList.add('open'); var end = H[day].filter(function(r){return h>=r[0]&&h<r[1];})[0][1]; tx.textContent = 'Abierto ahora · hasta las ' + end + ':00'; }
  else {
    var next = H[day].filter(function(r){ return h < r[0]; })[0];
    tx.textContent = next ? 'Cerrado ahora · abre hoy a las ' + next[0] + ':00' : 'Cerrado ahora';
  }

  /* Reveals */
  var els = [].slice.call(document.querySelectorAll('.reveal'));
  if(reduce.matches || !('IntersectionObserver' in window)){ els.forEach(function(e){ e.classList.add('in'); }); }
  else {
    var io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } }); }, {rootMargin:'0px 0px -8% 0px'});
    els.forEach(function(e){ io.observe(e); });
  }

  /* Parallax: solo transform translate3d, rAF + IntersectionObserver */
  var layers = [].slice.call(document.querySelectorAll('[data-depth]'));
  var active = new Set(), ticking = false;
  function strength(){ return window.innerWidth < 760 ? 0.55 : 1; }
  function update(){
    ticking = false;
    if(reduce.matches) return;
    var vh = window.innerHeight, k = strength();
    active.forEach(function(el){
      var d = parseFloat(el.dataset.depth) * k, off;
      if(el.closest('.hero')){ off = window.scrollY * d; }
      else { var host = el.parentElement.getBoundingClientRect(); off = (host.top + host.height/2 - vh/2) * d; }
      el.style.transform = 'translate3d(0,' + off.toFixed(1) + 'px,0)';
    });
  }
  function req(){ if(!ticking){ ticking = true; requestAnimationFrame(update); } }
  if('IntersectionObserver' in window){
    var pio = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(e.isIntersecting){ active.add(e.target); e.target.style.willChange = 'transform'; }
        else { active.delete(e.target); e.target.style.willChange = ''; }
      });
      req();
    });
    layers.forEach(function(l){ pio.observe(l); });
  }
  window.addEventListener('scroll', req, {passive:true});
  window.addEventListener('touchmove', req, {passive:true});
  window.addEventListener('resize', req);
  function onReduce(){ syncVideo(); if(reduce.matches) layers.forEach(function(l){ l.style.transform = ''; }); else req(); }
  if(reduce.addEventListener) reduce.addEventListener('change', onReduce); else if(reduce.addListener) reduce.addListener(onReduce);
})();
