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

  /* ===== Promociones y servicios (Netlify Functions + Blobs) ===== */
  var WA = 'https://wa.me/526623250020?text=';
  var plist = document.getElementById('promo-list'), empty = document.getElementById('promo-empty');
  var slist = document.getElementById('serv-list');
  var bar = document.getElementById('admin-bar');
  var waIcon = document.querySelector('.btn-wa svg').outerHTML;
  var icons = {};
  [].forEach.call(slist.querySelectorAll('.card[data-id]'), function(c){ var i = c.querySelector('.ico'); if(i) icons[c.dataset.id] = i.outerHTML; });
  var GENERIC = '<svg class="ico" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="25" r="7"/><circle cx="10" cy="16" r="3.5"/><circle cx="16.5" cy="9.5" r="3.5"/><circle cx="23.5" cy="9.5" r="3.5"/><circle cx="30" cy="16" r="3.5"/></svg>';
  var MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  var money = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 2, minimumFractionDigits: 0 });
  function todayH(){ return new Date(Date.now() - 7*3600e3).toISOString().slice(0,10); }
  function fmt(d){ var a = d.split('-'); return (+a[2]) + ' ' + MES[+a[1]-1] + ' ' + a[0]; }
  function pw(){ try { return sessionStorage.getItem('haros-admin') || ''; } catch(e){ return ''; } }
  function setPw(v){ try { v ? sessionStorage.setItem('haros-admin', v) : sessionStorage.removeItem('haros-admin'); } catch(e){} }
  function isAdmin(){ return !!pw(); }
  function el(tag, cls, text){ var e = document.createElement(tag); if(cls) e.className = cls; if(text != null) e.textContent = text; return e; }
  function hdr(extra){ var h = extra || {}; if(isAdmin()) h['x-admin-password'] = pw(); return h; }
  function api(url, opt){
    return fetch(url, opt).then(function(r){
      return r.json().catch(function(){ return {}; }).then(function(j){ if(!r.ok){ var e = new Error(j.error || 'No se pudo conectar con el servidor.'); e.status = r.status; throw e; } return j; });
    });
  }
  function img(src, alt){ var i = el('img', 'card-img'); i.src = src; i.alt = alt; i.loading = 'lazy'; i.decoding = 'async'; i.width = 640; i.height = 400; return i; }
  function priceEl(v){ var p = el('p', 'price'); p.appendChild(document.createTextNode(money.format(v) + ' ')); p.appendChild(el('small', null, 'MXN')); return p; }
  function waBtn(label, msg, aria, cls){
    var w = el('a', cls || 'btn btn-wa'); w.href = WA + encodeURIComponent(msg); w.target = '_blank'; w.rel = 'noopener';
    if(aria) w.setAttribute('aria-label', aria);
    w.innerHTML = waIcon; w.appendChild(document.createTextNode(label)); return w;
  }
  function chip(text, warn){ return el('span', 'chip' + (warn ? ' warn' : ''), text); }

  /* --- Promociones --- */
  var promos = [];
  function promoCard(pr, admin){
    var a = el('article', 'promo');
    if(pr.image) a.appendChild(img(pr.image, pr.title));
    a.appendChild(el('span', 'badge', 'Promoción'));
    var h = el('h3', null, pr.title);
    if(admin){
      var t = todayH();
      h.appendChild(chip(pr.end < t ? 'Vencida' : pr.start > t ? 'Programada' : 'Activa'));
      if(pr.placeholder) h.appendChild(chip('Precio de ejemplo', true));
    }
    a.appendChild(h);
    a.appendChild(el('p', null, pr.description || ''));
    if(pr.price != null) a.appendChild(priceEl(pr.price));
    var d = el('p', 'dates');
    d.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M2 6.5h12M5 1.5v3M11 1.5v3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
    d.appendChild(document.createTextNode('Válida del ' + fmt(pr.start) + ' al ' + fmt(pr.end)));
    a.appendChild(d);
    a.appendChild(waBtn('Pedir por WhatsApp', 'Hola, Haros Veterinaria. Me interesa la promoción "' + pr.title + '". ¿Me pueden dar más información?', 'Pedir por WhatsApp la promoción ' + pr.title));
    if(admin){
      var act = el('div', 'actions');
      var ed = el('button', 'edit', 'Editar'); ed.type = 'button'; ed.addEventListener('click', function(){ openPromo(pr); });
      var del = el('button', 'del', 'Eliminar'); del.type = 'button'; del.addEventListener('click', function(){ removePromo(pr); });
      act.appendChild(ed); act.appendChild(del); a.appendChild(act);
    }
    return a;
  }
  function renderPromos(){
    var admin = isAdmin();
    plist.textContent = '';
    promos.slice().sort(function(x, y){ return x.start < y.start ? -1 : x.start > y.start ? 1 : 0; })
      .forEach(function(pr){ plist.appendChild(promoCard(pr, admin)); });
    empty.hidden = promos.length > 0;
  }
  function loadPromos(){
    var admin = isAdmin();
    return api('/api/promos' + (admin ? '?all=1' : ''), { headers: hdr(), cache: 'no-store' })
      .then(function(items){ promos = Array.isArray(items) ? items : []; renderPromos(); })
      .catch(function(e){ if(e.status === 401){ setPw(''); return load(); } promos = []; renderPromos(); });
  }
  function removePromo(pr){
    if(!window.confirm('¿Eliminar la promoción "' + pr.title + '"?')) return;
    api('/api/promos?id=' + encodeURIComponent(pr.id), { method: 'DELETE', headers: hdr() }).then(loadPromos, function(e){ alert(e.message); });
  }

  /* --- Servicios --- */
  var services = null;
  function serviceCard(sv, admin, i){
    var a = el('article', 'card reveal in' + (i ? ' d' + i : '')); a.dataset.id = sv.id;
    if(sv.image) a.appendChild(img(sv.image, sv.title));
    else { var t = document.createElement('template'); t.innerHTML = icons[sv.id] || GENERIC; a.appendChild(t.content.firstChild); }
    var h = el('h3', null, sv.title);
    if(admin && sv.placeholder) h.appendChild(chip('Precio de ejemplo', true));
    a.appendChild(h);
    a.appendChild(el('p', null, sv.description || ''));
    if(sv.price != null) a.appendChild(priceEl(sv.price));
    a.appendChild(waBtn('Preguntar', 'Hola, Haros Veterinaria. Quiero información sobre: ' + sv.title + '.', 'Preguntar por WhatsApp sobre ' + sv.title, 'btn btn-wa sm'));
    if(admin){
      var act = el('div', 'actions');
      var ed = el('button', 'edit', 'Editar'); ed.type = 'button'; ed.addEventListener('click', function(){ openService(sv); });
      var del = el('button', 'del', 'Eliminar'); del.type = 'button'; del.addEventListener('click', function(){ removeService(sv); });
      ed.setAttribute('aria-label', 'Editar servicio ' + sv.title); del.setAttribute('aria-label', 'Eliminar servicio ' + sv.title);
      act.appendChild(ed); act.appendChild(del); a.appendChild(act);
    }
    return a;
  }
  function renderServices(){
    if(!services) return;
    var admin = isAdmin();
    slist.textContent = '';
    services.forEach(function(sv, i){ slist.appendChild(serviceCard(sv, admin, i)); });
  }
  function loadServices(){
    var admin = isAdmin();
    return api('/api/services' + (admin ? '?all=1' : ''), { headers: hdr(), cache: 'no-store' })
      .then(function(items){ if(Array.isArray(items) && items.length){ services = items; renderServices(); } })
      .catch(function(){ /* se quedan los servicios escritos en el HTML */ });
  }

  function removeService(sv){
    if(!window.confirm('¿Eliminar el servicio "' + sv.title + '"?')) return;
    api('/api/services?id=' + encodeURIComponent(sv.id), { method: 'DELETE', headers: hdr() }).then(loadServices, function(e){ alert(e.message); });
  }
  var servBar = document.getElementById('serv-admin');
  function load(){ bar.hidden = servBar.hidden = !isAdmin(); return Promise.all([loadPromos(), loadServices()]); }

  /* --- Campo de foto (reutilizable) --- */
  function photoField(prefix){
    var box = document.querySelector('.photo-field[data-prefix="' + prefix + '"]');
    box.innerHTML = '<label for="' + prefix + '-photo">Fotografía <span class="muted">(opcional)</span></label>' +
      '<input id="' + prefix + '-photo" type="file" accept="image/*">' +
      '<div class="preview" hidden><img alt="Vista previa de la foto"><label class="rm"><input type="checkbox"> Quitar foto</label></div>';
    var input = box.querySelector('input[type=file]'), pv = box.querySelector('.preview'), pimg = pv.querySelector('img'), rm = pv.querySelector('.rm input');
    var current = '', objUrl = '';
    input.addEventListener('change', function(){
      if(objUrl) URL.revokeObjectURL(objUrl);
      if(input.files[0]){ objUrl = URL.createObjectURL(input.files[0]); pimg.src = objUrl; pv.hidden = false; rm.checked = false; rm.parentNode.hidden = true; }
      else show(current);
    });
    function show(url){ current = url || ''; input.value = ''; rm.checked = false; rm.parentNode.hidden = false; pv.hidden = !current; if(current) pimg.src = current; }
    return {
      set: show,
      // Devuelve la URL final de la foto: sube la nueva si hay, '' si se quitó, o la actual.
      value: function(){
        if(input.files[0]) return upload(input.files[0]);
        return Promise.resolve(rm.checked ? '' : current);
      }
    };
  }
  function shrink(file){
    return new Promise(function(res, rej){
      var im = new Image(), u = URL.createObjectURL(file);
      im.onload = function(){
        var max = 1400, k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
        var c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
        c.toBlob(function(b){
          if(b && b.type === 'image/webp') return res(b);
          c.toBlob(function(j){ j ? res(j) : rej(new Error('No se pudo procesar la imagen.')); }, 'image/jpeg', .85);
        }, 'image/webp', .82);
      };
      im.onerror = function(){ URL.revokeObjectURL(u); rej(new Error('No se pudo leer la imagen. Usa una foto JPG o PNG.')); };
      im.src = u;
    });
  }
  function upload(file){
    return shrink(file).then(function(b){
      return api('/api/img', { method: 'POST', headers: hdr({ 'content-type': b.type }), body: b });
    }).then(function(j){ return j.url; });
  }

  /* --- Diálogos --- */
  var dLogin = document.getElementById('dlg-login'), dPromo = document.getElementById('dlg-promo'), dServ = document.getElementById('dlg-service');
  [dLogin, dPromo, dServ].forEach(function(d){
    d.querySelectorAll('[data-close]').forEach(function(b){ b.addEventListener('click', function(){ d.close(); }); });
  });
  var promoPhoto = photoField('p'), servPhoto = photoField('s');

  function openLogin(e){
    if(e) e.preventDefault();
    if(isAdmin()){ bar.hidden = servBar.hidden = false; document.getElementById('promociones').scrollIntoView(); return; }
    document.getElementById('login-err').textContent = '';
    dLogin.showModal();
  }
  document.getElementById('admin-link').addEventListener('click', openLogin);
  if(location.hash === '#admin') openLogin();

  document.getElementById('form-login').addEventListener('submit', function(e){
    e.preventDefault();
    var v = document.getElementById('pw').value, err = document.getElementById('login-err');
    err.textContent = 'Verificando…';
    api('/api/promos?all=1', { headers: { 'x-admin-password': v }, cache: 'no-store' }).then(function(){
      setPw(v); dLogin.close(); document.getElementById('pw').value = '';
      load(); document.getElementById('promociones').scrollIntoView();
    }, function(e){ err.textContent = e.status === 401 ? 'Contraseña incorrecta.' : 'No se pudo conectar con el servidor de promociones.'; });
  });
  document.getElementById('admin-exit').addEventListener('click', function(){ setPw(''); if(location.hash === '#admin') history.replaceState(null, '', location.pathname); load(); });

  var editingPromo = null;
  var fStart = document.getElementById('p-start'), fEnd = document.getElementById('p-end');
  function openPromo(pr){
    editingPromo = pr || null;
    document.getElementById('form-promo').reset();
    document.getElementById('promo-err').textContent = '';
    document.getElementById('dlg-promo-title').textContent = pr ? 'Editar promoción' : 'Nueva promoción';
    document.getElementById('promo-save').textContent = pr ? 'Guardar cambios' : 'Guardar promoción';
    document.getElementById('p-title').value = pr ? pr.title : '';
    document.getElementById('p-desc').value = pr ? (pr.description || '') : '';
    document.getElementById('p-price').value = pr && pr.price != null ? pr.price : '';
    fStart.value = pr ? pr.start : todayH(); fEnd.value = pr ? pr.end : ''; fEnd.min = fStart.value;
    promoPhoto.set(pr ? pr.image : '');
    dPromo.showModal();
  }
  document.getElementById('add-promo').addEventListener('click', function(){ openPromo(null); });
  fStart.addEventListener('change', function(){ fEnd.min = fStart.value; if(fEnd.value && fEnd.value < fStart.value) fEnd.value = fStart.value; });
  document.getElementById('form-promo').addEventListener('submit', function(e){
    e.preventDefault();
    var err = document.getElementById('promo-err'), btn = document.getElementById('promo-save');
    var data = { title: document.getElementById('p-title').value.trim(), description: document.getElementById('p-desc').value.trim(),
      price: document.getElementById('p-price').value, start: fStart.value, end: fEnd.value };
    if(!data.title){ err.textContent = 'Escribe el nombre de la promoción.'; return; }
    if(data.price === ''){ err.textContent = 'Escribe el precio de la promoción.'; return; }
    if(!data.start || !data.end){ err.textContent = 'Indica la fecha de inicio y la de terminación.'; return; }
    if(data.end < data.start){ err.textContent = 'La fecha de terminación no puede ser antes de la de inicio.'; return; }
    btn.disabled = true; err.textContent = 'Guardando…';
    promoPhoto.value().then(function(url){
      data.image = url;
      var ed = editingPromo;
      return api('/api/promos' + (ed ? '?id=' + encodeURIComponent(ed.id) : ''), { method: ed ? 'PUT' : 'POST', headers: hdr({ 'content-type': 'application/json' }), body: JSON.stringify(data) });
    }).then(function(){ btn.disabled = false; dPromo.close(); loadPromos(); }, function(e2){ btn.disabled = false; err.textContent = e2.message; });
  });

  var editingServ = null;
  function openService(sv){
    editingServ = sv || null;
    document.getElementById('service-err').textContent = '';
    document.getElementById('dlg-service-title').textContent = sv ? 'Editar servicio' : 'Nuevo servicio';
    document.getElementById('service-save').textContent = sv ? 'Guardar cambios' : 'Agregar servicio';
    document.getElementById('s-title').value = sv ? sv.title : '';
    document.getElementById('s-desc').value = sv ? (sv.description || '') : '';
    document.getElementById('s-price').value = sv && sv.price != null ? sv.price : '';
    servPhoto.set(sv ? sv.image : '');
    dServ.showModal();
  }
  document.getElementById('add-service').addEventListener('click', function(){ openService(null); });
  document.getElementById('form-service').addEventListener('submit', function(e){
    e.preventDefault();
    var err = document.getElementById('service-err'), btn = document.getElementById('service-save');
    var data = { title: document.getElementById('s-title').value.trim(), description: document.getElementById('s-desc').value.trim(), price: document.getElementById('s-price').value };
    if(!data.title){ err.textContent = 'Escribe el nombre del servicio.'; return; }
    if(data.price === ''){ err.textContent = 'Escribe el precio del servicio.'; return; }
    btn.disabled = true; err.textContent = 'Guardando…';
    servPhoto.value().then(function(url){
      data.image = url;
      var ed = editingServ;
      return api('/api/services' + (ed ? '?id=' + encodeURIComponent(ed.id) : ''), { method: ed ? 'PUT' : 'POST', headers: hdr({ 'content-type': 'application/json' }), body: JSON.stringify(data) });
    }).then(function(){ btn.disabled = false; dServ.close(); loadServices(); }, function(e2){ btn.disabled = false; err.textContent = e2.message; });
  });

  load();
})();
