(function(){
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.getElementById('year').textContent = new Date().getFullYear();

  /* Navbar fijo: borde al bajar, menú en celular y sección activa */
  var nav = document.querySelector('.nav'), menuBtn = document.getElementById('menu-btn'), links = document.getElementById('nav-links');
  function onScrollNav(){ nav.classList.toggle('scrolled', window.scrollY > 8); }
  onScrollNav(); window.addEventListener('scroll', onScrollNav, { passive: true });
  function closeMenu(){ links.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); }
  menuBtn.addEventListener('click', function(){ var o = links.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', String(o)); });
  links.addEventListener('click', function(e){ if(e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', function(e){ if(e.key === 'Escape') closeMenu(); });
  document.addEventListener('click', function(e){ if(!nav.contains(e.target)) closeMenu(); });
  if('IntersectionObserver' in window){
    var navLinks = [].slice.call(links.querySelectorAll('a[href^="#"]'));
    var secIO = new IntersectionObserver(function(es){
      es.forEach(function(en){
        if(!en.isIntersecting) return;
        navLinks.forEach(function(a){ a.setAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id ? 'true' : 'false'); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function(a){ var sec = document.querySelector(a.getAttribute('href')); if(sec) secIO.observe(sec); });
  }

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

  /* --- Catálogos administrables: servicios y accesorios --- */
  function Catalog(o){
    var c = { o: o, items: null };
    function card(it, admin, i){
      var a = el('article', 'card reveal in' + (i % 4 ? ' d' + (i % 4) : '')); a.dataset.id = it.id;
      if(it.image) a.appendChild(img(it.image, it.title));
      else { var t = document.createElement('template'); t.innerHTML = (o.icons && o.icons[it.id]) || GENERIC; a.appendChild(t.content.firstChild); }
      var h = el('h3', null, it.title);
      if(admin && it.placeholder) h.appendChild(chip('Precio de ejemplo', true));
      a.appendChild(h);
      a.appendChild(el('p', null, it.description || ''));
      if(it.price != null) a.appendChild(priceEl(it.price));
      a.appendChild(waBtn(o.waLabel, o.waMsg(it.title), o.waLabel + ' por WhatsApp: ' + it.title, 'btn btn-wa sm'));
      if(admin){
        var act = el('div', 'actions');
        var ed = el('button', 'edit', 'Editar'); ed.type = 'button'; ed.addEventListener('click', function(){ openItem(c, it); });
        var del = el('button', 'del', 'Eliminar'); del.type = 'button'; del.addEventListener('click', function(){ c.remove(it); });
        ed.setAttribute('aria-label', 'Editar ' + o.noun + ' ' + it.title); del.setAttribute('aria-label', 'Eliminar ' + o.noun + ' ' + it.title);
        act.appendChild(ed); act.appendChild(del); a.appendChild(act);
      }
      return a;
    }
    c.render = function(){
      if(!c.items) return;
      var admin = isAdmin();
      o.list.textContent = '';
      c.items.forEach(function(it, i){ o.list.appendChild(card(it, admin, i)); });
    };
    c.load = function(){
      o.bar.hidden = !isAdmin();
      return api(o.api + (isAdmin() ? '?all=1' : ''), { headers: hdr(), cache: 'no-store' })
        .then(function(items){ if(Array.isArray(items)){ c.items = items; c.render(); } })
        .catch(function(){ /* se queda el contenido escrito en el HTML */ });
    };
    c.remove = function(it){
      if(!window.confirm('¿Eliminar ' + o.article + ' ' + o.noun + ' "' + it.title + '"?')) return;
      api(o.api + '?id=' + encodeURIComponent(it.id), { method: 'DELETE', headers: hdr() }).then(c.load, function(e){ alert(e.message); });
    };
    o.add.addEventListener('click', function(){ openItem(c, null); });
    return c;
  }
  var services = Catalog({ api: '/api/services', list: slist, bar: document.getElementById('serv-admin'), add: document.getElementById('add-service'),
    noun: 'servicio', article: 'el', icons: icons, waLabel: 'Preguntar',
    waMsg: function(t){ return 'Hola, Haros Veterinaria. Quiero información sobre: ' + t + '.'; } });
  var products = Catalog({ api: '/api/products', list: document.getElementById('prod-list'), bar: document.getElementById('prod-admin'), add: document.getElementById('add-product'),
    noun: 'accesorio', article: 'el', waLabel: 'Preguntar disponibilidad',
    waMsg: function(t){ return 'Hola, Haros Veterinaria. ¿Tienen disponible: ' + t + '? Me gustaría saber tallas, colores y precio.'; } });
  var catalogs = [services, products];

  function load(){ bar.hidden = !isAdmin(); return Promise.all([loadPromos()].concat(catalogs.map(function(c){ return c.load(); }))); }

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
  var dLogin = document.getElementById('dlg-login'), dPromo = document.getElementById('dlg-promo'), dItem = document.getElementById('dlg-service');
  [dLogin, dPromo, dItem].forEach(function(d){
    d.querySelectorAll('[data-close]').forEach(function(b){ b.addEventListener('click', function(){ d.close(); }); });
  });
  var promoPhoto = photoField('p'), itemPhoto = photoField('s');

  function openLogin(e){
    if(e) e.preventDefault();
    if(isAdmin()){ load(); document.getElementById('promociones').scrollIntoView(); return; }
    document.getElementById('login-err').textContent = '';
    dLogin.showModal();
  }
  document.getElementById('admin-link').addEventListener('click', openLogin);
  if(location.hash === '#admin') openLogin();
  window.addEventListener('hashchange', function(){ if(location.hash === '#admin') openLogin(); });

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

  var editing = { cat: null, item: null };
  function openItem(cat, it){
    editing = { cat: cat, item: it || null };
    var n = cat.o.noun;
    document.getElementById('service-err').textContent = '';
    document.getElementById('dlg-service-title').textContent = (it ? 'Editar ' : 'Nuevo ') + n;
    document.getElementById('s-title-label').textContent = 'Nombre del ' + n;
    document.getElementById('service-save').textContent = it ? 'Guardar cambios' : 'Agregar ' + n;
    document.getElementById('s-title').value = it ? it.title : '';
    document.getElementById('s-desc').value = it ? (it.description || '') : '';
    document.getElementById('s-price').value = it && it.price != null ? it.price : '';
    itemPhoto.set(it ? it.image : '');
    dItem.showModal();
  }
  document.getElementById('form-service').addEventListener('submit', function(e){
    e.preventDefault();
    var cat = editing.cat, n = cat.o.noun;
    var err = document.getElementById('service-err'), btn = document.getElementById('service-save');
    var data = { title: document.getElementById('s-title').value.trim(), description: document.getElementById('s-desc').value.trim(), price: document.getElementById('s-price').value };
    if(!data.title){ err.textContent = 'Escribe el nombre del ' + n + '.'; return; }
    if(data.price === ''){ err.textContent = 'Escribe el precio del ' + n + '.'; return; }
    btn.disabled = true; err.textContent = 'Guardando…';
    itemPhoto.value().then(function(url){
      data.image = url;
      var ed = editing.item;
      return api(cat.o.api + (ed ? '?id=' + encodeURIComponent(ed.id) : ''), { method: ed ? 'PUT' : 'POST', headers: hdr({ 'content-type': 'application/json' }), body: JSON.stringify(data) });
    }).then(function(){ btn.disabled = false; dItem.close(); cat.load(); }, function(e2){ btn.disabled = false; err.textContent = e2.message; });
  });

  load();
})();
