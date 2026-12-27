/*
 * Contact Hub: the panel visitors see. Reads window.RPCH_CONFIG.
 * Nodes are built with createElement and textContent only.
 */
(function (w, d) {
  'use strict';
  var R = w.RPCH, NS = 'http://www.w3.org/2000/svg';
  var SEARCH_FROM = 5, KEY = 'rpch_branch';
  // The accessibility button: 60px tall, 100px above the bottom edge.
  var A11Y = { bottom: 100, height: 60 };

  function h(tag, attrs) {
    var el = d.createElement(tag), i, k;
    for (k in attrs || {}) {
      if (attrs[k] === null || attrs[k] === undefined || attrs[k] === false) { continue; }
      if (k === 'text') { el.textContent = attrs[k]; } else { el.setAttribute(k, attrs[k] === true ? '' : attrs[k]); }
    }
    for (i = 2; i < arguments.length; i++) { put(el, arguments[i]); }
    return el;
  }
  function put(el, kid) {
    if (Array.isArray(kid)) { kid.forEach(function (x) { put(el, x); }); } else if (kid || kid === 0) { el.appendChild(kid.nodeType ? kid : d.createTextNode(kid)); }
  }
  function fill(el, kids) { while (el.firstChild) { el.removeChild(el.firstChild); } put(el, kids); }
  function icon(name, cls) {
    var s = d.createElementNS(NS, 'svg'), u = d.createElementNS(NS, 'use');
    s.setAttribute('class', 'rpch-ic' + (cls ? ' ' + cls : '')); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    u.setAttribute('href', '#rpch-i-' + name); s.appendChild(u);
    return s;
  }
  function safe(url) { return /^(https:|tel:|sms:|mailto:)/.test(url) ? url : '#'; }
  function link(item, cls, label) {
    var a, i;
    if (item.view) { a = h('button', { type: 'button', 'class': cls, 'data-view': item.view, 'aria-label': label }); }
    else {
      var web = /^https:/.test(item.url);
      a = h('a', { 'class': cls, 'data-rpch-link': true, href: safe(item.url), target: web && '_blank', rel: web && 'noopener', 'aria-label': label });
    }
    for (i = 3; i < arguments.length; i++) { put(a, arguments[i]); }
    return a;
  }

  function Hub(root, cfg, opts) {
    this.o = opts || {};
    this.root = root;
    this.layer = root.querySelector('.rpch-layer');
    this.panel = root.querySelector('.rpch-panel');
    this.top = root.querySelector('.rpch-top');
    this.body = root.querySelector('.rpch-body');
    this.view = root.querySelector('.rpch-view');
    this.nav = root.querySelector('.rpch-nav');
    this.fab = root.querySelector('.rpch-fabwrap');
    this.s = { open: false, view: 'main', part: null, branch: null, query: '', near: null, ask: null, after: null };
    this.held = [];
    this.barH = 0;
    this.set(cfg);
    this.bind();
  }
  var P = Hub.prototype;

  P.now = function () { return this.o.now ? this.o.now() : new Date(); };
  P.set = function (cfg) {
    var self = this;
    this.c = cfg;
    this.root.dir = cfg.dir; this.root.lang = cfg.lang;
    if (this.s.branch && !cfg.branches.some(function (b) { return b.id === self.s.branch; })) { this.s.branch = null; }
    if (this.s.open && !this.s.branch && !this.multi()) { this.s.view = 'main'; }
    this.draw();
  };
  P.multi = function () { return this.c.branches.length > 1; };
  P.get = function (id) { return this.c.branches.filter(function (b) { return b.id === id; })[0]; };
  P.branch = function () { return this.get(this.s.branch) || this.get(this.c.mainBranch) || this.c.branches[0]; };
  P.phone = function () { return w.matchMedia('(max-width: 640px)').matches; };
  P.fabShown = function () { return this.phone() ? this.c.open.fabMobile : this.c.open.fabDesktop; };
  P.side = function () { var s = this.c.design.side; return s !== 'auto' ? s : this.c.a11y === 'right' ? 'left' : 'right'; };
  P.pick = function (id) { this.s.branch = id; if (!this.o.preview) { try { w.localStorage.setItem(KEY, id); } catch (e) {} } };
  P.recall = function () { if (this.o.preview) { return null; } try { return w.localStorage.getItem(KEY); } catch (e) { return null; } };
  P.slot = function (b) { return b.form ? [].filter.call(this.body.children, function (el) { return el.getAttribute('data-rpch-form') === b.form; })[0] : null; };

  /** What a branch offers now. While closed, whatever needs nobody at the phone goes first. */
  P.offer = function (b) {
    var t = this.c.t, st = R.status(b, this.now()), hasForm = !!this.slot(b);
    var form = { id: 'form', icon: 'form', label: t.form, value: t.formHint, view: 'form' };
    var main = b.main.map(function (m) { return m.id === 'form' ? (hasForm ? form : null) : m; }).filter(Boolean);
    if (st.known && !st.open) {
      if (hasForm && main.length < 4 && !main.some(function (m) { return m.id === 'whatsapp' || m.id === 'form'; })) { main.unshift(form); }
      var rank = { whatsapp: 0, form: 1, phone: 3 };
      main = main.map(function (m, i) { return [m, i, m.id in rank ? rank[m.id] : 2]; }).sort(function (x, y) { return x[2] - y[2] || x[1] - y[1]; }).map(function (x) { return x[0]; });
    }
    return { st: st, main: main, form: hasForm, hours: R.hasHours(b) };
  };

  /* ---------- small pieces ---------- */

  P.status = function (st, cls) {
    var x = R.statusText(st, this.c);
    if (!x) { return null; }
    return h('p', { 'class': 'rpch-status is-' + x.tone + ' ' + (cls || '') }, h('i', { 'class': 'rpch-dot', 'aria-hidden': 'true' }),
      h('span', null, h('b', { text: x.word }), x.detail ? ', ' + x.detail : null, st.special && st.special.label ? [' ', h('span', { 'class': 'rpch-tag', text: st.special.label })] : null));
  };
  P.weekRows = function (b) {
    var c = this.c;
    return R.week(b, this.now(), c.weekStart).map(function (x) {
      return h('tr', { 'class': (x.today ? 'is-today' : '') + (x.ranges.length ? '' : ' is-off'), 'aria-current': x.today && 'date' },
        h('th', { scope: 'row' }, c.days[x.dow], x.special ? h('small', { text: (x.special.label ? x.special.label + ', ' : '') + R.shortDate(x.idx, c.lang) }) : null),
        h('td', null, R.rangesText(x.ranges, c).map(function (r, i) { return [i ? h('br') : null, h('bdi', { text: r })]; })));
    });
  };
  P.zoneText = function (b) { return R.fill(this.c.t.zone, R.clock(R.clockIn(b.tz, this.now()).min, this.c.h12)); };
  P.week = function (b) {
    var now = this.now();
    return [h('table', { 'class': 'rpch-week', 'aria-label': this.c.t.hours }, h('tbody', null, this.weekRows(b))),
      R.otherZone(b.tz, now) ? h('p', { 'class': 'rpch-fine', 'data-zone': true, text: this.zoneText(b) }) : null];
  };
  P.dayBar = function (b, st) {
    if (!st.known || st.always) { return null; }
    var c = this.c, day = R.dayInfo(b, st.now.idx).ranges, pct = function (m) { return (m / 14.4).toFixed(2) + '%'; };
    if (!day.length || (day[0][0] === '00:00' && day[0][1] === '24:00')) { return null; }
    var line = h('div'), text = h('p'), seg = function (a, z) { var i = h('i'); i.style.insetInlineStart = pct(a); i.style.width = pct(z - a); line.appendChild(i); };
    R.dayInfo(b, st.now.idx - 1).ranges.forEach(function (r) { var z = R.toMin(r[1]); if (z <= R.toMin(r[0])) { seg(0, z); } });
    day.forEach(function (r) {
      var a = R.toMin(r[0]), z = R.toMin(r[1]); if (z <= a) { z = 1440; }
      seg(a, z);
      // Two labels need about 5 hours between them to stay apart.
      [[a, r[0], z - a > 300 || a < 1100], [z, r[1], z - a > 300]].forEach(function (x, i) {
        if (!x[2] || day.length > 2) { return; }
        var s = h('span', { 'class': i ? 'is-end' : null, text: R.clock(R.toMin(x[1]), c.h12) }); s.style.insetInlineStart = pct(x[0]); text.appendChild(s);
      });
    });
    var u = h('u'); u.style.insetInlineStart = pct(st.now.min); line.appendChild(u);
    return h('div', { 'class': 'rpch-bar', 'aria-hidden': 'true' }, line, text);
  };
  P.x = function () { return h('button', { type: 'button', 'class': 'rpch-x', 'data-close': true, 'aria-label': this.c.t.close }, icon('close')); };
  P.act = function (m, first) {
    return link(m, 'rpch-act' + (first ? ' is-first' : ''), null, icon(m.icon), h('span', null, h('b', { text: m.label }), m.value ? h('small', null, h('bdi', { text: m.value })) : null), icon('forward', 'rpch-flip rpch-chev'));
  };

  P.branchList = function () {
    var self = this, t = this.c.t, now = this.now(), near = this.s.near, at = near && near.lat !== undefined ? near : null, list = this.c.branches.slice(), tools = [];
    if (list.length >= SEARCH_FROM) {
      var q = h('input', { type: 'search', 'data-find': true, placeholder: t.find, autocomplete: 'off', 'aria-label': t.find });
      q.value = this.s.query;
      tools.push(h('div', { 'class': 'rpch-search' }, icon('search'), q));
    }
    if (list.some(function (b) { return b.lat !== null; }) && (this.o.preview || (w.isSecureContext && w.navigator.geolocation))) {
      tools.push(h('button', { type: 'button', 'class': 'rpch-near', 'data-near': true, 'aria-busy': near === 'busy' && 'true' }, icon('near'), h('span', { text: near === 'busy' ? t.nearing : t.near })));
    }
    var far = function (b) { return b.lat === null ? Infinity : R.km(at, b); };
    if (at) { list.sort(function (x, y) { return far(x) - far(y) || 0; }); }
    return [
      tools.length ? h('div', { 'class': 'rpch-tools' }, tools) : null,
      near ? h('p', { 'class': 'rpch-fine', text: near === 'fail' ? t.nearFail : t.nearNote }) : null,
      h('ul', { 'class': 'rpch-branches', 'data-list': true }, list.map(function (b, i) {
        var km = at && b.lat !== null ? R.fill(t.km, new Intl.NumberFormat(self.c.lang).format(Math.max(1, Math.round(far(b))))) : null;
        return h('li', { 'data-text': (b.name + ' ' + b.address).toLowerCase() }, h('button', { type: 'button', 'data-branch': b.id, 'aria-current': self.s.branch === b.id && 'true' },
          h('span', { 'class': 'rpch-b-main' }, h('b', null, h('bdi', { text: b.name })), km ? h('span', { 'class': 'rpch-km' }, i === 0 ? t.nearest + ', ' : null, h('bdi', { text: km })) : null,
            b.address ? h('span', { 'class': 'rpch-b-addr' }, h('bdi', { text: b.address })) : null, self.status(R.status(b, now), 'is-small')), icon('forward', 'rpch-flip')));
      })),
      h('div', { 'class': 'rpch-none', 'data-none': true, hidden: true }, h('p'), h('button', { type: 'button', 'class': 'rpch-textbtn', 'data-clear': true, text: t.showAll }))
    ];
  };
  /** Read aloud by screen readers. The element is always there: one that arrives with its text in it is often skipped. */
  P.say = function (text) { var el = this.panel.querySelector('.rpch-say'); if (el && el.textContent !== text) { el.textContent = text; } };
  P.filter = function () {
    var q = this.s.query.trim().toLowerCase(), shown = 0, none = this.view.querySelector('[data-none]');
    [].forEach.call(this.view.querySelectorAll('[data-list] li'), function (li) { var hit = !q || li.getAttribute('data-text').indexOf(q) !== -1; li.hidden = !hit; if (hit) { shown++; } });
    if (none) { none.hidden = shown > 0; none.querySelector('p').textContent = shown ? '' : R.fill(this.c.t.none, this.s.query); this.say(none.querySelector('p').textContent); }
  };

  /* ---------- the panel ---------- */

  P.render = function () {
    var b = this.branch(), o = this.offer(b), c = this.c, t = c.t, s = this.s, self = this, multi = this.multi();
    var tabs = [['main', 'chat', t.contact]];
    if (b.order.length) { tabs.push(['order', 'bag', t.orderTab]); }
    if (o.hours) { tabs.push(['hours', 'clock', t.hoursTab]); }
    if (o.form) { tabs.push(['form', 'form', t.formTab]); }
    if (multi) { tabs.push(['branches', 'shop', t.branches]); }
    if (!tabs.some(function (x) { return x[0] === s.view; })) { s.view = 'main'; }
    var v = s.view, x = R.statusText(o.st, c), head, body = [];
    var title = function (text, small) { return h('h2', { id: 'rpch-title', tabindex: '-1' }, text, small ? h('small', { text: small }) : null); };
    if (v === 'main') {
      head = h('header', { 'class': 'rpch-hero' },
        h('div', { 'class': 'rpch-hero-top' }, c.logo ? h('img', { 'class': 'rpch-logo', src: c.logo, alt: '', width: 32, height: 32 }) : null, title(c.name), this.x()),
        x ? [h('p', { 'class': 'rpch-big', text: x.word }), x.detail || (o.st.special && o.st.special.label) ? h('p', { 'class': 'rpch-hero-sub' }, x.detail.charAt(0).toUpperCase() + x.detail.slice(1), o.st.special && o.st.special.label ? [' ', h('span', { 'class': 'rpch-tag', text: o.st.special.label })] : null) : null, this.dayBar(b, o.st)] : null,
        multi ? h('button', { type: 'button', 'class': 'rpch-hero-branch', 'data-view': 'branches', 'aria-label': b.name + '. ' + t.change }, icon('pin'), h('b', { text: b.name }), icon('down')) : null);
      if (o.main.length) { body.push(h('div', { 'class': 'rpch-acts' }, o.main.map(function (m, i) { return self.act(m, i === 0); }))); }
      if (b.address || b.maps.length || b.notes.length) {
        body.push(h('section', { 'class': 'rpch-sec', 'data-part': 'navigate' }, h('h3', null, h('bdi', { text: b.address || t.location })),
          b.maps.length ? h('div', { 'class': 'rpch-chips' }, b.maps.map(function (m) { return link(m, 'rpch-chip', null, icon(m.icon), h('span', { text: m.label })); })) : null,
          b.notes.length ? h('ul', { 'class': 'rpch-notes' }, b.notes.map(function (n) { return h('li', null, icon(n.icon), h('span', null, h('bdi', { text: n.text }))); })) : null));
      }
      if (b.more.length) { body.push(h('section', { 'class': 'rpch-sec' }, b.more.map(function (m) { return link(m, 'rpch-value', null, h('h3', { text: m.label }), h('bdi', { text: m.value })); }))); }
      if (c.social.length) { body.push(h('section', { 'class': 'rpch-sec rpch-foot', 'data-part': 'social' }, h('h3', { text: t.social }), h('div', { 'class': 'rpch-social' }, c.social.map(function (m) { return link(m, 'rpch-soc', m.label, icon(m.icon)); })))); }
      if (c.credit) { body.push(h('p', { 'class': 'rpch-credit' }, h('a', { dir: 'ltr', lang: 'en', 'data-rpch-link': true, href: 'https://www.rankplus.io/', target: '_blank', rel: 'noopener', text: 'Powered by Rank+' }))); }
    } else {
      var ask = s.ask && t['choose' + s.ask.charAt(0).toUpperCase() + s.ask.slice(1)];
      var name = v === 'order' ? (b.order.some(function (m) { return m.booking; }) ? t.orderOrBook : t.order) : v === 'hours' ? t.hours : v === 'form' ? t.form : ask || t.choose;
      head = h('header', { 'class': 'rpch-hero is-slim' }, h('div', { 'class': 'rpch-hero-top' }, h('button', { type: 'button', 'class': 'rpch-x', 'data-view': 'main', 'aria-label': t.back }, icon('back', 'rpch-flip')), title(name, multi && v !== 'branches' ? b.name : null), this.x()));
      if (v === 'order') { body = [h('div', { 'class': 'rpch-acts' }, b.order.map(function (m) { return self.act(m.booking ? { url: m.url, icon: m.icon, label: t.book, value: m.label } : { url: m.url, icon: m.icon, label: m.label }); }))]; }
      if (v === 'hours') { body = [this.status(o.st, 'is-block'), this.week(b)]; }
      if (v === 'branches') { body = this.branchList(); }
    }
    fill(this.top, head);
    fill(this.view, body);
    this.view.hidden = v === 'form';
    // Forms stay where the server put them: moving one would reload its CAPTCHA.
    var slot = v === 'form' ? this.slot(b) : null;
    [].forEach.call(this.body.children, function (el) { if (el.hasAttribute('data-rpch-form')) { el.hidden = el !== slot; } });
    fill(this.nav, tabs.length > 1 ? h('nav', { 'class': 'rpch-tabs', 'aria-label': t.dialog }, tabs.map(function (x) {
      return h('button', { type: 'button', 'data-view': x[0], 'aria-current': x[0] === v && 'page' }, icon(x[1]), h('span', { text: x[2] }));
    })) : null);
    this.panel.classList.toggle('is-short', tabs.length < 2);
    if (v === 'branches') { this.filter(); }
  };

  P.dark = function () { var m = this.c.design.theme; return m === 'dark' || (m === 'auto' && w.matchMedia('(prefers-color-scheme: dark)').matches); };

  P.drawFab = function () {
    var g = this.c.design, phone = this.phone(), t = this.c.t, open = this.s.open, btn = this.fab.firstChild;
    if (!this.fabShown()) { fill(this.fab, null); return; }
    if (!btn) { btn = h('button', { type: 'button', 'data-fab': true, 'aria-haspopup': 'dialog' }); this.fab.appendChild(btn); }
    var side = this.side(), size = { s: 48, m: 56, l: 64 }[g.size], pill = g.shape === 'pill' && g.label;
    btn.className = 'rpch-fab is-' + (g.shape === 'pill' && !pill ? 'circle' : g.shape);
    btn.setAttribute('aria-expanded', String(open));
    // With text on the button, that text is its name, so it can be called by what it says; aria-expanded tells the rest.
    if (pill) { btn.removeAttribute('aria-label'); } else { btn.setAttribute('aria-label', open ? t.closeHub : (g.label || t.openHub)); }
    fill(btn, [icon(open ? 'close' : g.icon), pill ? h('span', { text: g.label }) : null, !open && R.status(this.branch(), this.now()).open ? h('i', { 'class': 'rpch-live', 'aria-hidden': 'true' }) : null]);
    // Clear of bars at the bottom of the page, then of the accessibility button.
    var bottom = (phone ? g.bottomMobile : g.bottomDesktop) + this.barH;
    if (this.c.a11y === side && bottom < A11Y.bottom + A11Y.height + 12 && bottom + size + 12 > A11Y.bottom) { bottom = A11Y.bottom + A11Y.height + 12; }
    this.lift = bottom + size + 12;
    btn.style.left = btn.style.right = 'auto';
    btn.style[side] = (phone ? 16 : 24) + 'px';
    btn.style.bottom = 'calc(' + bottom + 'px + env(safe-area-inset-bottom, 0px))';
    btn.style.setProperty('--fab', size + 'px');
  };

  P.draw = function (focus) {
    this.root.classList.toggle('is-dark', this.dark());
    this.drawFab();
    this.layer.hidden = !this.s.open;
    if (!this.s.open) { return; }
    var mode = this.phone() ? 'sheet' : this.fabShown() && !this.s.centre ? 'beside' : 'dialog', scroller = this.scroller(), top = focus ? 0 : scroller.scrollTop, p = this.panel.style;
    var self = this, spots = function () { return [].slice.call(self.panel.querySelectorAll('#rpch-title,a,button,input[data-find]')); }, held = spots().indexOf(d.activeElement);
    this.mode = mode;
    this.layer.className = 'rpch-layer is-' + mode;
    p.left = p.right = p.bottom = '';
    if (mode === 'beside') {
      p[this.side()] = (this.c.a11y === this.side() ? 56 : 24) + 'px';
      p.bottom = this.lift + 'px';
      p.setProperty('--room', this.lift + 16 + 'px');
    }
    this.render();
    this.seen = this.facts();
    scroller.scrollTop = top;
    if (focus && !this.o.preview) { this.focusPart(); }
    else if (held > -1 && spots().indexOf(d.activeElement) < 0) { held = spots()[held]; if (held) { held.focus({ preventScroll: true }); } } // drawn anew, so the place is found again
    if (this.s.view === 'form' && focus) { w.dispatchEvent(new Event('resize')); }
  };
  /** In a low window the whole panel scrolls (hub.css). */
  P.scroller = function () { return w.matchMedia('(max-height: 480px)').matches ? this.panel : this.body; };
  P.focusPart = function () {
    var part = this.s.view === 'main' && this.s.part && this.view.querySelector('[data-part="' + this.s.part + '"]');
    if (part) {
      var box = this.scroller();
      box.scrollTop = Math.max(0, part.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12);
      var f = part.querySelector('a, button');
      if (f) { f.focus({ preventScroll: true }); return; }
    }
    this.top.querySelector('#rpch-title').focus({ preventScroll: true });
  };

  /** Everything on the panel that depends on the time, except the time itself. */
  P.facts = function () {
    var self = this, now = this.now();
    return this.c.branches.map(function (b) { var st = R.status(b, now), x = R.statusText(st, self.c); return R.clockIn(b.tz, now).idx + (x ? x.word + x.detail : ''); }).join('|');
  };
  /** Follow the clock without disturbing what the visitor is doing. */
  P.tick = function () {
    var sig = Math.floor(this.now().getTime() / 6e4);
    if (sig === this.sig) { return; }
    this.sig = sig;
    var at = d.activeElement, facts = this.facts();
    if (facts !== this.seen && this.s.open && this.s.view !== 'form' && !(at && at.hasAttribute && at.hasAttribute('data-find'))) {
      this.draw();
    } else {
      // Drawing anew would lose the place of someone listening to the panel, so only the clock moves.
      this.drawFab();
      var b = this.branch(), mark = this.top.querySelector('.rpch-bar u'), zone = this.view.querySelector('[data-zone]');
      if (mark) { mark.style.insetInlineStart = (R.clockIn(b.tz, this.now()).min / 14.4).toFixed(2) + '%'; }
      if (zone) { zone.textContent = this.zoneText(b); }
    }
    pageStatus(this.c, this);
  };

  /* ---------- opening and closing ---------- */

  /** target: { branch, part }. from: 'fab', 'link' (adds a history entry) or 'landing' (the address already had it). */
  P.open = function (target, from, opener, hash) {
    var s = this.s, was = s.open, part = (target && target.part) || null, self = this;
    s.query = ''; s.near = null; s.ask = null; s.after = null;
    // Only what the visitor pressed is kept for next time. An address that was opened with a branch in it is not a choice.
    if (target && target.branch) { if (from === 'landing' && !opener) { s.branch = target.branch; } else { this.pick(target.branch); } }
    else if (!s.branch) { var saved = this.recall(); s.branch = this.get(saved) ? saved : this.multi() ? null : this.branch().id; }
    if (part === 'branches' && this.multi()) { s.view = 'branches'; }
    else if (!s.branch) { s.view = 'branches'; s.after = part; s.ask = part && part !== 'social' && part !== 'branches' ? part : null; } // ask once, then carry on to that part
    else { this.show(part); }
    if (!was) {
      s.open = true; s.from = from; s.pushed = false; this.opener = opener || null;
      s.centre = from !== 'fab' && !this.o.preview && !this.fabShown();
      if (!this.o.preview && from !== 'landing') { try { w.history.pushState({ rpch: 1 }, '', hash || w.location.href); s.pushed = true; } catch (e) {} }
      this.measure();
    }
    this.draw(true);
    this.lock();
    if (!was) { var l = this.layer; l.classList.add('is-entering'); setTimeout(function () { l.classList.remove('is-entering'); }, 320); d.documentElement.classList.add('rpch-open'); }
    if (this.o.onChange) { this.o.onChange(self.s.open); }
  };
  /** The view that holds a part. A part this branch does not have opens the main view. */
  P.show = function (part) {
    var s = this.s, b = this.branch(), o = this.offer(b);
    var has = { hours: o.hours, order: b.order.length, form: o.form, navigate: b.address || b.maps.length, social: this.c.social.length }[part];
    s.part = has ? part : null;
    s.view = has && (part === 'form' || part === 'hours' || part === 'order') ? part : 'main';
  };
  P.close = function () {
    if (!this.s.open) { return; }
    var pushed = this.s.pushed, landed = this.s.from === 'landing';
    this.finish();
    if (this.o.preview) { return; }
    if (pushed) { w.history.back(); } else if (landed) { try { w.history.replaceState(null, '', w.location.pathname + w.location.search); } catch (e) {} }
  };
  P.finish = function () {
    var op = this.opener;
    this.s.open = false; this.s.pushed = false; this.s.view = 'main'; this.s.part = null; this.s.ask = null;
    this.unlock();
    this.draw();
    d.documentElement.classList.remove('rpch-open');
    var back = op && d.contains(op) && op.getClientRects().length ? op : this.fab.querySelector('button');
    if (back && !this.o.preview) { back.focus({ preventScroll: true }); }
    if (this.o.onChange) { this.o.onChange(false); }
  };

  /**
   * The rest of the page is out of reach while the panel is open. Not in the
   * form view: CAPTCHA challenges, calendars and lists open outside the panel.
   */
  P.lock = function () {
    var self = this, html = d.documentElement, el = this.root;
    this.unlock();
    if (this.o.preview) { return; }
    if (this.s.view !== 'form') {
      while (el && el !== d.body && el.parentNode) {
        [].forEach.call(el.parentNode.children, function (x) {
          if (x !== el && !/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(x.tagName) && !x.hasAttribute('inert')) { x.setAttribute('inert', ''); self.held.push(x); }
        });
        el = el.parentNode;
      }
    }
    if (this.mode !== 'beside') { d.body.style.paddingInlineEnd = (w.innerWidth - html.clientWidth) + 'px'; html.classList.add('rpch-locked'); this.padded = true; }
  };
  P.unlock = function () {
    this.held.forEach(function (x) { x.removeAttribute('inert'); });
    this.held = [];
    if (this.padded) { d.body.style.paddingInlineEnd = ''; d.documentElement.classList.remove('rpch-locked'); this.padded = false; }
  };

  /** Height of a cookie or cart bar fixed to the bottom of the page. */
  P.measure = function () {
    if (this.o.preview || !d.elementsFromPoint) { return; }
    var self = this, vh = d.documentElement.clientHeight, vw = d.documentElement.clientWidth, best = 0;
    if (this.s.open && this.mode !== 'beside') { return; }
    d.elementsFromPoint(vw / 2, vh - 3).forEach(function (el) {
      for (; el && el !== d.body && el !== d.documentElement; el = el.parentElement) {
        if (self.root.contains(el)) { return; }
        var pos = w.getComputedStyle(el).position;
        if (pos !== 'fixed' && pos !== 'sticky') { continue; }
        var r = el.getBoundingClientRect(), tall = vh - r.top;
        if (r.width >= vw * 0.6 && r.bottom >= vh - 4 && tall <= vh * 0.45) { best = Math.max(best, tall); }
      }
    });
    best = Math.round(best);
    if (best !== this.barH) { this.barH = best; this.drawFab(); if (this.s.open) { this.draw(); } }
  };

  /* ---------- events ---------- */

  P.go = function (view) { var s = this.s; s.view = view; s.part = null; s.ask = null; s.after = null; s.query = ''; this.draw(true); this.lock(); };

  P.bind = function () {
    var self = this, s = this.s, clicked = null, timer, start = null;
    this.root.addEventListener('click', function (e) {
      var t = e.target.closest('[data-fab],[data-close],[data-scrim],[data-view],[data-branch],[data-near],[data-clear]');
      if (!t || t.closest('.rpch-formslot')) { return; }
      if (t.hasAttribute('data-fab')) { if (s.open) { self.close(); } else { self.open(null, 'fab', t); } }
      else if (t.hasAttribute('data-close') || t.hasAttribute('data-scrim')) { self.close(); }
      else if (t.hasAttribute('data-view')) { self.go(t.getAttribute('data-view')); }
      else if (t.hasAttribute('data-branch')) { var part = s.after; self.pick(t.getAttribute('data-branch')); s.after = null; s.ask = null; s.query = ''; self.show(part); self.draw(true); self.lock(); }
      else if (t.hasAttribute('data-clear')) { s.query = ''; self.draw(); self.refocus('[data-find]'); }
      else if (t.hasAttribute('data-near') && s.near !== 'busy') { self.locate(); }
    });
    this.root.addEventListener('input', function (e) { if (e.target.hasAttribute('data-find')) { s.query = e.target.value; self.filter(); } });

    d.addEventListener('keydown', function (e) {
      if (!s.open || e.defaultPrevented) { return; }
      if (e.key === 'Escape') { e.preventDefault(); self.close(); return; }
      if (e.key !== 'Tab') { return; }
      var f = [].filter.call(self.panel.querySelectorAll('a[href],button,input,select,textarea,iframe,[tabindex="0"]'), function (el) { return !el.disabled && el.getClientRects().length; });
      var at = d.activeElement, inside = self.panel.contains(at), first = f[0], last = f[f.length - 1];
      if (!f.length || (!inside && s.view === 'form' && at !== d.body)) { return; }
      if (e.shiftKey ? (at === first || !inside || at.id === 'rpch-title') : (at === last || !inside)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    });
    // A click beside the panel closes it, but never while a form is being filled in.
    d.addEventListener('pointerdown', function (e) {
      if (s.open && self.mode === 'beside' && s.view !== 'form' && !self.root.contains(e.target) && !self.o.preview) { self.close(); }
    });

    // Pull the sheet down to close it.
    this.panel.addEventListener('pointerdown', function (e) { if (self.mode === 'sheet' && e.target.closest('.rpch-grab,.rpch-hero') && !e.target.closest('button,a')) { start = e.clientY; } });
    d.addEventListener('pointermove', function (e) { if (start !== null) { self.panel.style.transform = 'translateY(' + Math.max(0, e.clientY - start) + 'px)'; } });
    var drop = function (e) { if (start === null) { return; } var far = e.clientY - start; start = null; self.panel.style.transform = ''; if (e.type === 'pointerup' && far > 90) { self.close(); } };
    d.addEventListener('pointerup', drop); d.addEventListener('pointercancel', drop);

    w.addEventListener('resize', function (e) { if (!e.isTrusted) { return; } clearTimeout(timer); timer = setTimeout(function () { self.measure(); self.draw(); if (s.open) { self.lock(); } }, 80); });
    setInterval(function () { self.tick(); }, 5000);
    if (this.o.preview) { return; }

    var idle, look = function () { clearTimeout(idle); idle = setTimeout(function () { self.measure(); }, 250); };
    w.addEventListener('scroll', look, { passive: true }); d.addEventListener('click', look); w.addEventListener('load', look);
    [400, 1500, 4000].forEach(function (ms) { setTimeout(look, ms); });

    if (!this.c.open.anchors) { return; }
    // Any link to #contact-hub… works, including links added to the page later.
    d.addEventListener('click', function (e) {
      var l = e.target.closest && e.target.closest('a[href*="#contact-hub"]'), t;
      if (!l || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || l.origin !== w.location.origin || l.pathname !== w.location.pathname || l.search !== w.location.search) { return; }
      t = R.parseAnchor(l.hash, self.c.branches);
      if (t) { e.preventDefault(); clicked = l; self.open(t, 'link', l, l.hash); }
    }, true);
    var sync = function () {
      var t = R.parseAnchor(w.location.hash, self.c.branches), mine = w.history.state && w.history.state.rpch;
      if (t && !s.open) { self.open(t, 'landing', clicked); } else if (s.open && !t && !mine) { self.finish(); }
    };
    w.addEventListener('hashchange', sync); w.addEventListener('popstate', sync);
    sync();
  };
  P.locate = function () {
    var self = this, s = this.s, done = function (r) { if (s.open && s.view === 'branches') { s.near = r; self.draw(); self.refocus('[data-near]'); self.say(r === 'fail' ? self.c.t.nearFail : self.c.t.nearNote); } };
    s.near = 'busy'; this.draw(); this.refocus('[data-near]'); this.say(this.c.t.nearing);
    if (this.o.preview) { done('fail'); return; }
    w.navigator.geolocation.getCurrentPosition(function (p) { done({ lat: p.coords.latitude, lng: p.coords.longitude }); }, function () { done('fail'); }, { timeout: 10000, maximumAge: 300000 });
  };
  P.refocus = function (q) { var el = this.view.querySelector(q); if (el) { el.focus({ preventScroll: true }); } };

  /* ---------- the block and shortcode: today's status and this week, over the server's text ---------- */

  /** Only when something differs: drawing the same again would lose the place of someone listening to the page. */
  function refill(el, kids) { var x = el.cloneNode(false); put(x, kids); if (x.innerHTML !== el.innerHTML) { fill(el, kids); } }
  function pageStatus(c, hub) {
    var self = hub || Object.assign(Object.create(P), { c: c, o: {}, s: {} });
    [].forEach.call(d.querySelectorAll('[data-rpch-status]'), function (el) {
      var b = self.get(el.getAttribute('data-rpch-status')), x = b && self.status(R.status(b, self.now()));
      refill(el, x); el.hidden = !x;
    });
    [].forEach.call(d.querySelectorAll('[data-rpch-week]'), function (el) { var b = self.get(el.getAttribute('data-rpch-week')); if (b) { refill(el, self.weekRows(b)); } });
  }

  R.Hub = Hub;
  function start() {
    var c = w.RPCH_CONFIG, root = d.querySelector('rpch-hub'), hub = null;
    if (!c || !c.branches.length || w.RPCH_HUB instanceof Hub) { return; }
    if (root) { hub = w.RPCH_HUB = new Hub(root, c); hub.sig = Math.floor(Date.now() / 6e4); }
    pageStatus(c, hub);
    if (!hub) { setInterval(function () { pageStatus(c); }, 60000); }
  }
  if (w.RPCH_PREVIEW === true) { return; }
  if (d.readyState === 'loading') { d.addEventListener('DOMContentLoaded', start); } else { start(); }
})(window, document);
