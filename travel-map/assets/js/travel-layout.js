(function(root){
'use strict';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

const finite = v => typeof v === 'number' && Number.isFinite(v);

function location(p) {
  return p && finite(p.lat) && finite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180
    ? { lat: p.lat, lng: p.lng, label: String(p.label || ''), ...(p.labelZh ? { labelZh: String(p.labelZh) } : {}) }
    : null;
}

function widgets(input, preserveDisabled = false) {
  const w = input || {};
  const out = {};
  if (w.route?.enabled === true || (preserveDisabled && w.route)) {
    out.route = { enabled: w.route.enabled === true };
  }
  if ((w.sleep?.enabled === true || (preserveDisabled && w.sleep)) && Array.isArray(w.sleep.nights)) {
    const nights = w.sleep.nights
      .filter(n => n && typeof n.date === 'string' && finite(n.hours) && n.hours >= 0 && n.hours <= 24)
      .map(n => ({
        date: n.date,
        place: String(n.place || ''),
        ...(n.placeZh ? { placeZh: String(n.placeZh) } : {}),
        hours: n.hours,
        quality: String(n.quality || ''),
        ...(n.qualityZh ? { qualityZh: String(n.qualityZh) } : {}),
        location: location(n.location)
      }));
    if (nights.length) out.sleep = { enabled: w.sleep.enabled === true, nights };
  }
  if (w.heartRate?.enabled === true || (preserveDisabled && w.heartRate)) {
    const h = w.heartRate;
    if (finite(h.average) && h.average > 0 && h.average <= 300) {
      out.heartRate = {
        enabled: w.heartRate.enabled === true,
        average: h.average,
        ...(finite(h.min) && finite(h.max) && h.min > 0 && h.min <= h.average && h.max >= h.average && h.max <= 300
          ? { min: h.min, max: h.max }
          : {})
      };
    }
  }
  if ((w.steps?.enabled === true || (preserveDisabled && w.steps)) && Array.isArray(w.steps.days)) {
    const days = w.steps.days
      .filter(d => d && typeof d.date === 'string' && Number.isInteger(d.count) && d.count >= 0 && d.count <= 200000)
      .map(d => ({ date: d.date, count: d.count }));
    if (days.length) out.steps = { enabled: w.steps.enabled === true, days };
  }
  return out;
}

function points(r) {
  const fromPhotos = (r.photos || [])
    .map((p, i) => ({ index: i + 1, at: p.takenAt || '', location: location(p.location), source: 'photo' }))
    .filter(p => p.location);
  const raw = fromPhotos.length
    ? fromPhotos
    : (r.places || [])
        .map((p, i) => ({ index: i + 1, at: p.at || '', location: location(p), source: 'place' }))
        .filter(p => p.location);
  return raw.sort((a, b) => {
    const x = Date.parse(a.at);
    const y = Date.parse(b.at);
    return Number.isFinite(x) && Number.isFinite(y) ? x - y : a.index - b.index;
  });
}

function sidebar(r, zh = false) {
  const w = widgets(r.widgets);
  const pts = points(r);
  const blocks = [];

  if (w.route && pts.length) {
    const isPhoto = pts[0].source === 'photo';
    const title = zh ? (isPhoto ? '照片地点' : '记录地点') : (isPhoto ? 'Photo locations' : 'Recorded places');
    const note = zh
      ? '按时间顺序连接的地点坐标，并非连续行走轨迹。'
      : 'Recorded places connected in order; not a tracked walking route.';
    const listHtml = `<ol class="place-list">${pts.map((p, idx) => {
      const label = (zh && p.location.labelZh) ? p.location.labelZh : (p.location.label || `${p.location.lat.toFixed(3)}, ${p.location.lng.toFixed(3)}`);
      return `<li><button type="button" data-stop-index="${idx}"><span class="stop-num">${idx + 1}</span><span>${esc(label)}</span></button></li>`;
    }).join('')}</ol>`;
    blocks.push(
      `<section class="story-widget"><h3>${title}</h3><div id="trip-route-map" class="trip-route-map" aria-label="${title}"></div>${listHtml}<p class="widget-note">${note}</p></section>`
    );
  }

  if (w.sleep) {
    const title = zh ? '住宿与睡眠' : 'Overnight stays';
    const fallbackPlace = zh ? '未提供地点' : 'Place not provided';
    blocks.push(
      `<section class="story-widget"><h3>${title}</h3>${w.sleep.nights.map(n => {
        const place = (zh && n.placeZh) ? n.placeZh : (n.place || fallbackPlace);
        const quality = (zh && n.qualityZh) ? n.qualityZh : n.quality;
        return `<div class="night-row"><div>${esc(n.date)}<span>${esc(place)}</span></div><div>${esc(n.hours)} h${quality ? '<span>' + esc(quality) + '</span>' : ''}</div></div>`;
      }).join('')}</section>`
    );
  }

  if (w.heartRate) {
    const h = w.heartRate;
    const title = zh ? '心率摘要' : 'Heart rate';
    const avgLabel = zh ? '次/分 平均' : 'bpm average';
    const rangeLabel = zh ? `${esc(h.min)}–${esc(h.max)} 次/分 区间` : `${esc(h.min)}–${esc(h.max)} bpm range`;
    blocks.push(
      `<section class="story-widget"><h3>${title}</h3><div class="widget-value">${esc(h.average)} <small>${avgLabel}</small></div>${h.min !== undefined ? `<p class="widget-sub">${rangeLabel}</p>` : ''}</section>`
    );
  }

  if (w.steps) {
    const sum = w.steps.days.reduce((s, d) => s + d.count, 0);
    const title = zh ? '每日步数' : 'Steps';
    const totalLabel = zh ? '步 合计' : 'total';
    blocks.push(
      `<section class="story-widget"><h3>${title}</h3><div class="widget-value">${sum.toLocaleString('en-US')} <small>${totalLabel}</small></div>${w.steps.days.map(d => `<div class="step-row"><span>${esc(d.date)}</span><span>${d.count.toLocaleString('en-US')}</span></div>`).join('')}</section>`
    );
  }

  return blocks.join('');
}

function content(r, zh = false) {
  const bodyText = (zh && r.bodyZh) ? r.bodyZh : (r.body || '');
  const body = `<div class="readbody">${esc(bodyText)}</div>`;
  const photos = (r.photos || []).map((p, i) =>
    `<figure class="readphoto" id="travel-photo-${i + 1}"><img src="${esc(p.src)}" alt="${esc(p.caption || p.name)}" loading="lazy">${p.caption ? '<figcaption>' + esc(p.caption) + '</figcaption>' : ''}</figure>`
  ).join('');
  const side = sidebar(r, zh);
  return `<div class="story-layout ${side ? 'has-sidebar' : ''}"><div class="story-main">${body}${photos}</div>${side ? '<aside class="story-sidebar">' + side + '</aside>' : ''}</div>`;
}

function publicRecord(r) {
  const w = widgets(r.widgets);
  const out = {
    id: r.id,
    kind: r.kind,
    status: r.status,
    codes: r.codes,
    title: r.title,
    ...(r.titleZh ? { titleZh: r.titleZh } : {}),
    body: r.body,
    ...(r.bodyZh ? { bodyZh: r.bodyZh } : {}),
    start: r.start,
    end: r.end,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    widgets: w,
    photos: (r.photos || []).map(p => {
      const photo = { src: p.src, name: p.name, ...(p.caption ? { caption: String(p.caption) } : {}) };
      if (w.route) {
        const loc = location(p.location);
        if (loc) photo.location = loc;
        if (p.takenAt) photo.takenAt = p.takenAt;
      }
      return photo;
    })
  };
  if (w.route && Array.isArray(r.places) && r.places.length) {
    out.places = r.places.map(p => ({ ...location(p), ...(p.at ? { at: p.at } : {}) })).filter(p => p.lat !== undefined);
  }
  return out;
}

root.TravelLayout = { location, widgets, points, content, publicRecord };
})(window);
