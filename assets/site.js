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

  /* Promociones: /api/promos (Netlify Function + Blobs) */
  var API = '/api/promos', WA = 'https://wa.me/526623250020?text=';
  var list = document.getElementById('promo-list'), empty = document.getElementById('promo-empty');
  var bar = document.getElementById('admin-bar');
  var waIcon = document.querySelector('.btn-wa svg').outerHTML;
  var MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  function todayH(){ return new Date(Date.now() - 7*3600e3).toISOString().slice(0,10); }
  function fmt(d){ var a = d.split('-'); return (+a[2]) + ' ' + MES[+a[1]-1] + ' ' + a[0]; }
  function pw(){ try { return sessionStorage.getItem('haros-admin') || ''; } catch(e){ return ''; } }
  function setPw(v){ try { v ? sessionStorage.setItem('haros-admin', v) : sessionStorage.removeItem('haros-admin'); } catch(e){} }
  function el(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }

  function card(pr, admin){
    var a = el('article', 'promo');
    a.appendChild(el('span', 'badge', 'Promoción'));
    var h = el('h3', null, pr.title);
    if(admin){
      var t = todayH(), st = pr.end < t ? 'Vencida' : pr.start > t ? 'Programada' : 'Activa';
      h.appendChild(el('span', 'chip', st));
    }
    a.appendChild(h);
    if(pr.description) a.appendChild(el('p', null, pr.description)); else a.appendChild(el('p'));
    var d = el('p', 'dates');
    d.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
    d.appendChild(document.createTextNode('Válida del ' + fmt(pr.start) + ' al ' + fmt(pr.end)));
    a.appendChild(d);
    var w = el('a', 'btn btn-wa');
    w.href = WA + encodeURIComponent('Hola, Haros Veterinaria. Me interesa la promoción "' + pr.title + '". ¿Me pueden dar más información?');
    w.target = '_blank'; w.rel = 'noopener';
    w.setAttribute('aria-label', 'Pedir por WhatsApp la promoción ' + pr.title);
    w.innerHTML = waIcon; w.appendChild(document.createTextNode('Pedir por WhatsApp'));
    a.appendChild(w);
    if(admin){
      var del = el('button', 'del', 'Eliminar promoción'); del.type = 'button';
      del.addEventListener('click', function(){ removePromo(pr); });
      a.appendChild(del);
    }
    return a;
  }

  function render(items, admin){
    list.textContent = '';
    items.sort(function(x, y){ return x.start < y.start ? -1 : x.start > y.start ? 1 : 0; })
      .forEach(function(pr){ list.appendChild(card(pr, admin)); });
    empty.hidden = items.length > 0;
  }

  function load(){
    var admin = !!pw();
    bar.hidden = !admin;
    fetch(API + (admin ? '?all=1' : ''), { headers: admin ? { 'x-admin-password': pw() } : {}, cache: 'no-store' })
      .then(function(r){ if(r.status === 401){ setPw(''); bar.hidden = true; return fetch(API).then(function(r2){ return r2.json(); }); } if(!r.ok) throw r; return r.json(); })
      .then(function(items){ render(Array.isArray(items) ? items : [], !!pw()); })
      .catch(function(){ render([], false); });
  }

  function removePromo(pr){
    if(!window.confirm('¿Eliminar la promoción "' + pr.title + '"?')) return;
    fetch(API + '?id=' + encodeURIComponent(pr.id), { method: 'DELETE', headers: { 'x-admin-password': pw() } })
      .then(function(){ load(); });
  }

  var dLogin = document.getElementById('dlg-login'), dPromo = document.getElementById('dlg-promo');
  [dLogin, dPromo].forEach(function(d){
    d.querySelectorAll('[data-close]').forEach(function(b){ b.addEventListener('click', function(){ d.close(); }); });
  });
  function openLogin(e){
    if(e) e.preventDefault();
    if(pw()){ bar.hidden = false; document.getElementById('promociones').scrollIntoView(); return; }
    document.getElementById('login-err').textContent = '';
    dLogin.showModal();
  }
  document.getElementById('admin-link').addEventListener('click', openLogin);
  if(location.hash === '#admin') openLogin();

  document.getElementById('form-login').addEventListener('submit', function(e){
    e.preventDefault();
    var v = document.getElementById('pw').value, err = document.getElementById('login-err');
    err.textContent = 'Verificando…';
    fetch(API + '?all=1', { headers: { 'x-admin-password': v }, cache: 'no-store' }).then(function(r){
      if(r.status === 401){ err.textContent = 'Contraseña incorrecta.'; return; }
      if(!r.ok){ err.textContent = 'No se pudo conectar con el servidor de promociones.'; return; }
      setPw(v); dLogin.close(); document.getElementById('pw').value = '';
      load(); document.getElementById('promociones').scrollIntoView();
    }).catch(function(){ err.textContent = 'No se pudo conectar con el servidor de promociones.'; });
  });
  document.getElementById('admin-exit').addEventListener('click', function(){ setPw(''); if(location.hash === '#admin') history.replaceState(null, '', location.pathname); load(); });

  var fStart = document.getElementById('p-start'), fEnd = document.getElementById('p-end');
  document.getElementById('add-promo').addEventListener('click', function(){
    document.getElementById('form-promo').reset();
    document.getElementById('promo-err').textContent = '';
    fStart.value = todayH(); fEnd.min = fStart.value;
    dPromo.showModal();
  });
  fStart.addEventListener('change', function(){ fEnd.min = fStart.value; if(fEnd.value && fEnd.value < fStart.value) fEnd.value = fStart.value; });
  document.getElementById('form-promo').addEventListener('submit', function(e){
    e.preventDefault();
    var err = document.getElementById('promo-err'), btn = document.getElementById('promo-save');
    var data = { title: document.getElementById('p-title').value.trim(), description: document.getElementById('p-desc').value.trim(), start: fStart.value, end: fEnd.value };
    if(!data.title){ err.textContent = 'Escribe el nombre de la promoción.'; return; }
    if(!data.start || !data.end){ err.textContent = 'Indica la fecha de inicio y la de terminación.'; return; }
    if(data.end < data.start){ err.textContent = 'La fecha de terminación no puede ser antes de la de inicio.'; return; }
    btn.disabled = true; err.textContent = 'Guardando…';
    fetch(API, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-password': pw() }, body: JSON.stringify(data) })
      .then(function(r){ return r.json().then(function(j){ return { ok: r.ok, j: j }; }); })
      .then(function(res){ btn.disabled = false; if(!res.ok){ err.textContent = res.j.error || 'No se pudo guardar.'; return; } dPromo.close(); load(); })
      .catch(function(){ btn.disabled = false; err.textContent = 'No se pudo conectar con el servidor de promociones.'; });
  });
  load();
})();
