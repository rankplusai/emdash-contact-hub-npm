/*
 * Contact Hub: logic with no WordPress and no page in it.
 * Opening hours in the branch's own time zone, link anchors, distance.
 */
(function (w) {
  'use strict';

  var PARTS = ['hours', 'order', 'navigate', 'form', 'social', 'branches'];

  function toMin(hhmm) { var p = String(hhmm).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function clock(min, h12) {
    min = ((min % 1440) + 1440) % 1440;
    var h = Math.floor(min / 60), m = ('0' + (min % 60)).slice(-2);
    return h12 ? (h % 12 || 12) + ':' + m + ' ' + (h < 12 ? 'AM' : 'PM') : ('0' + h).slice(-2) + ':' + m;
  }
  function dayIndex(iso) { var p = String(iso).split('-'); return Date.UTC(+p[0], p[1] - 1, +p[2]) / 864e5; }
  function dowOf(idx) { return (((idx + 4) % 7) + 7) % 7; }

  /** What the wall clock says in a time zone. */
  var clocks = {}; // building one is slow, and a chain asks for the same zone hundreds of times
  function clockFor(tz) {
    var o = { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' };
    try { o.timeZone = tz; return new Intl.DateTimeFormat('en-GB', o); } catch (e) { o.timeZone = 'UTC'; return new Intl.DateTimeFormat('en-GB', o); }
  }
  function clockIn(tz, instant) {
    var parts = {}, f = clocks['z' + tz] || (clocks['z' + tz] = clockFor(tz));
    f.formatToParts(instant).forEach(function (p) { parts[p.type] = p.value; });
    var idx = dayIndex(parts.year + '-' + parts.month + '-' + parts.day);
    return { idx: idx, dow: dowOf(idx), min: (+parts.hour % 24) * 60 + (+parts.minute) };
  }

  /** A special date replaces the weekly hours. When two overlap, the shorter one wins. */
  function specialFor(b, idx) {
    var best = null, len = Infinity;
    (b.special || []).forEach(function (s) {
      var from = dayIndex(s.date), to = s.to ? dayIndex(s.to) : from;
      if (idx >= from && idx <= to && to - from < len) { best = s; len = to - from; }
    });
    return best;
  }
  function dayInfo(b, idx) {
    var sp = specialFor(b, idx);
    return { idx: idx, dow: dowOf(idx), special: sp, ranges: (sp ? sp.ranges : (b.hours || [])[dowOf(idx)]) || [] };
  }
  function hasHours(b) { return (b.hours || []).some(function (r) { return r && r.length; }); }

  function intervals(b, today, from, to) {
    var out = [];
    for (var d = from; d <= to; d++) {
      dayInfo(b, today + d).ranges.forEach(function (r) {
        var a = toMin(r[0]), z = toMin(r[1]);
        if (z <= a) { z += 1440; } // closes after midnight
        out.push([d * 1440 + a, d * 1440 + z]);
      });
    }
    out.sort(function (x, y) { return x[0] - y[0]; });
    return out.reduce(function (acc, cur) {
      var last = acc[acc.length - 1];
      if (last && cur[0] <= last[1]) { last[1] = Math.max(last[1], cur[1]); } else { acc.push(cur.slice()); }
      return acc;
    }, []);
  }

  /** { known, open, soon, always, until, next, now, special } */
  function status(b, instant) {
    if (!hasHours(b)) { return { known: false }; }
    var now = clockIn(b.tz, instant), list = intervals(b, now.idx, -1, 30);
    var out = { known: true, open: false, now: now, special: specialFor(b, now.idx) };
    var at = function (m) { var day = Math.floor(m / 1440); return { inDays: day, idx: now.idx + day, dow: dowOf(now.idx + day), min: ((m % 1440) + 1440) % 1440, away: m - now.min }; };
    for (var i = 0; i < list.length; i++) {
      if (now.min >= list[i][0] && now.min < list[i][1]) {
        out.open = true;
        out.always = list[i][1] - now.min > 8 * 1440;
        out.until = at(list[i][1]);
        out.soon = list[i][1] - now.min <= 30;
        return out;
      }
      if (list[i][0] > now.min) { out.next = at(list[i][0]); return out; }
    }
    return out;
  }

  function fill(text) {
    var args = [].slice.call(arguments, 1), n = 0;
    return String(text).replace(/%(?:(\d)\$)?s/g, function (_, k) { return args[k ? k - 1 : n++]; });
  }
  function shortDate(idx, lang) {
    var o = { day: 'numeric', month: 'short', timeZone: 'UTC' };
    try { return new Intl.DateTimeFormat(lang, o).format(new Date(idx * 864e5)); } catch (e) { return new Intl.DateTimeFormat('en-GB', o).format(new Date(idx * 864e5)); }
  }

  /** { tone, word, detail }; c is the public config (t, days, h12, lang). */
  function statusText(st, c) {
    var t = c.t;
    if (!st.known) { return null; }
    if (st.open) {
      if (st.always) { return { tone: 'open', word: t.open, detail: t.always }; }
      var at = clock(st.until.min, c.h12);
      if (st.soon) { return { tone: 'soon', word: t.soon, detail: fill(t.soonAt, at) }; }
      return { tone: 'open', word: t.open, detail: st.until.away > 1200 ? fill(t.closesDay, c.days[st.until.dow], at) : fill(t.closesAt, at) };
    }
    var n = st.next, d = '';
    if (n) {
      var o = clock(n.min, c.h12);
      d = n.inDays <= 0 ? fill(t.opensAt, o) : n.inDays === 1 ? fill(t.opensTomorrow, o) : n.inDays < 7 ? fill(t.opensDay, c.days[n.dow], o) : fill(t.opensDate, shortDate(n.idx, c.lang), o);
    }
    return { tone: 'closed', word: t.closed, detail: d };
  }

  /** ['07:00–13:00', '16:00–21:00'], ['Open 24 hours'] or ['Closed'] */
  function rangesText(ranges, c) {
    if (!ranges.length) { return [c.t.closed]; }
    return ranges.map(function (r) {
      return r[0] === '00:00' && r[1] === '24:00' ? c.t.all24 : clock(toMin(r[0]), c.h12) + '–' + clock(toMin(r[1]), c.h12);
    });
  }

  /** The seven days of the current week, from the site's first weekday. */
  function week(b, instant, weekStart) {
    var now = clockIn(b.tz, instant), first = now.idx - ((now.dow - weekStart + 7) % 7), days = [];
    for (var i = 0; i < 7; i++) { var d = dayInfo(b, first + i); d.today = d.idx === now.idx; days.push(d); }
    return days;
  }

  /** True when the visitor's clock differs from the branch's. */
  function otherZone(tz, instant) {
    var here = clockIn(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', instant), there = clockIn(tz, instant);
    return here.idx !== there.idx || here.min !== there.min;
  }

  /**
   * '#contact-hub-branch-chicago-hours' → { branch: 'chicago', part: 'hours' }.
   * null when the anchor is not ours; ours but unknown opens the main view.
   */
  function parseAnchor(hash, branches) {
    var h = String(hash || '').replace(/^#/, '');
    try { h = decodeURIComponent(h); } catch (e) {}
    h = h.toLowerCase();
    if (h === 'contact-hub') { return { branch: null, part: null }; }
    if (h.indexOf('contact-hub-') !== 0) { return null; }
    var rest = h.slice(12);
    if (PARTS.indexOf(rest) !== -1) { return { branch: null, part: rest }; }
    if (rest.indexOf('branch-') !== 0) { return { branch: null, part: null }; }
    rest = rest.slice(7);
    var find = function (s) { var b = (branches || []).filter(function (x) { return x.slug === s; })[0]; return b ? b.id : null; };
    // The whole text first: a branch may really be called "after-hours".
    if (find(rest)) { return { branch: find(rest), part: null }; }
    for (var i = 0; i < PARTS.length; i++) {
      var end = '-' + PARTS[i], cut = rest.slice(0, -end.length);
      if (rest.slice(-end.length) === end && find(cut)) { return { branch: find(cut), part: PARTS[i] }; }
    }
    return { branch: null, part: null };
  }

  function km(a, b) {
    var r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2), y = Math.sin((b.lng - a.lng) * r / 2);
    return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a.lat * r) * Math.cos(b.lat * r) * y * y));
  }

  w.RPCH = {
    PARTS: PARTS, toMin: toMin, clock: clock, clockIn: clockIn, dayInfo: dayInfo, hasHours: hasHours, status: status, statusText: statusText,
    rangesText: rangesText, week: week, otherZone: otherZone, shortDate: shortDate, parseAnchor: parseAnchor, km: km, fill: fill
  };
})(typeof window !== 'undefined' ? window : globalThis);
