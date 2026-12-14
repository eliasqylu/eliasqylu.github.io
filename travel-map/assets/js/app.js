(async function(){
'use strict';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

const layout = window.TravelLayout;
const travelPanel = $('travel');
const editable = Boolean($('editor'));
const geo = window.COUNTRIES_GEOJSON;
const key = window.PERSONAL_TRAVEL?.snapshotId
  ? 'yuanxing-shared-' + window.PERSONAL_TRAVEL.snapshotId
  : 'yuanxing-travel-v2';

let records = [];
let showSample = false;
let selected = '';
let editing = null;
let picked = [];
let photos = [];
let busy = false;
let db = null;
let loaded = false;
let confirmResolve = null;
let detailMap = null;
let currentReaderRecord = null;
let zh = true;

try {
  zh = localStorage.getItem('homepage-lang') !== 'en';
} catch {}

const t = (en, cn) => (zh ? cn : en);

function displayNames() {
  try {
    return new Intl.DisplayNames([zh ? 'zh-Hans' : 'en'], { type: 'region' });
  } catch {
    return null;
  }
}

const enDisplay = (() => {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }); } catch { return null; }
})();

const zhDisplay = (() => {
  try { return new Intl.DisplayNames(['zh-Hans'], { type: 'region' }); } catch { return null; }
})();

const MERGE_TO_CHN = new Set(['TWN', 'HKG', 'MAC']);
const normalizeCode = c => (MERGE_TO_CHN.has(c) ? 'CHN' : c);
const normalizeCodes = list => [...new Set((list || []).map(normalizeCode))];

const countries = geo.features
  .filter(f => f.properties.ADM0_A3 !== 'ATA' && !MERGE_TO_CHN.has(f.properties.ADM0_A3))
  .map(f => {
    const p = f.properties;
    const iso2 = /^[A-Z]{2}$/.test(p.ISO_A2) ? p.ISO_A2 : '';
    const enName = (iso2 && enDisplay?.of(iso2)) || p.ADMIN;
    const cnName = (iso2 && zhDisplay?.of(iso2)) || enName;
    return {
      code: p.ADM0_A3,
      en: enName,
      cn: cnName,
      continent: p.CONTINENT,
      feature: f
    };
  })
  .filter((c, i, a) => a.findIndex(x => x.code === c.code) === i)
  .sort((a, b) => a.en.localeCompare(b.en, 'en'));

const byCode = Object.fromEntries(countries.map(c => [c.code, c]));
const countryName = c => {
  const item = byCode[normalizeCode(c)];
  return item ? (zh ? item.cn : item.en) : c;
};
const names = codes => normalizeCodes(codes).map(countryName).join(' · ');
const recTitle = r => (zh && r.titleZh) ? r.titleZh : (r.title || t('Untitled trip', '未命名行程'));
const recBody = r => (zh && r.bodyZh) ? r.bodyZh : (r.body || '');

function sampleRecords() {
  return Array.isArray(window.TRAVEL_DEMO_RECORDS) ? window.TRAVEL_DEMO_RECORDS : [];
}

function isUsingSample() {
  if (showSample) return true;
  return !records.length && sampleRecords().length > 0;
}

let toastTimer;
function toast(s) {
  $('toast').textContent = s;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4000);
}

function ask(s) {
  $('confirm-text').textContent = s;
  $('confirm-dialog').showModal();
  return new Promise(r => { confirmResolve = r; });
}

function resolveAsk(v) {
  $('confirm-dialog').close();
  confirmResolve?.(v);
  confirmResolve = null;
}

try {
  db = await new Promise((resolve, reject) => {
    const r = indexedDB.open(key, 1);
    r.onupgradeneeded = () => r.result.createObjectStore('state');
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  records = await new Promise((resolve, reject) => {
    const r = db.transaction('state').objectStore('state').get('records');
    r.onsuccess = () => {
      loaded = r.result !== undefined;
      resolve(r.result || []);
    };
    r.onerror = () => reject(r.error);
  });
} catch (e) {
  if (editable) {
    toast(t(
      'Browser storage is unavailable. Keep this page open if saving fails.',
      '当前浏览器存储不可用，保存可能失败。'
    ));
  }
}

if (!loaded && window.PERSONAL_TRAVEL?.records) {
  records = window.PERSONAL_TRAVEL.records;
}

async function persist(next) {
  if (!db) throw Error(t('Browser storage is unavailable.', '浏览器本地存储不可用。'));
  await new Promise((resolve, reject) => {
    const tx = db.transaction('state', 'readwrite');
    tx.objectStore('state').put(next, 'records');
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
  records = next;
  showSample = false;
  window.PERSONAL_TRAVEL = undefined;
}

function current() {
  return isUsingSample() ? sampleRecords() : records;
}

function published() {
  return current().filter(r => r.status === 'published');
}

const map = L.map('map', {
  minZoom: travelPanel ? 0 : 1,
  maxZoom: 7,
  zoomSnap: travelPanel ? 0.25 : 1,
  zoomControl: false,
  attributionControl: true,
  scrollWheelZoom: false,
  maxBounds: [[-85, -220], [85, 220]],
  maxBoundsViscosity: .8
}).setView([24, 96], 2);

function resetMap() {
  if (travelPanel) {
    map.fitBounds([[-57, -180], [81, 180]], { padding: [8, 8], animate: false });
  } else {
    map.setView([24, 96], 2);
  }
}

if (travelPanel) {
  const mapElement = map.getContainer();
  let firstView = true;
  new ResizeObserver(() => {
    if (!mapElement.clientWidth) return;
    map.invalidateSize();
    if (firstView) {
      resetMap();
      firstView = false;
    }
  }).observe(mapElement);
}

L.control.zoom({ position: 'topright' }).addTo(map);
map.attributionControl.addAttribution('Natural Earth');

const atlasStyles = getComputedStyle(document.documentElement);
const mapColors = {
  border: atlasStyles.getPropertyValue('--map-border').trim(),
  land: atlasStyles.getPropertyValue('--map-land').trim(),
  visited: atlasStyles.getPropertyValue('--visited').trim(),
  selected: atlasStyles.getPropertyValue('--link').trim()
};
let layers = {};
function style(f) {
  const c = normalizeCode(f.properties.ADM0_A3);
  const visited = new Set(published().flatMap(r => normalizeCodes(r.codes)));
  return {
    color: mapColors.border,
    weight: .7,
    fillColor: selected === c ? mapColors.selected : visited.has(c) ? mapColors.visited : mapColors.land,
    fillOpacity: 1
  };
}

const world = L.geoJSON(geo, {
  filter: f => f.properties.ADM0_A3 !== 'ATA',
  style,
  onEachFeature: (f, l) => {
    const c = normalizeCode(f.properties.ADM0_A3);
    (layers[c] ||= []).push(l);
    l.bindTooltip(() => esc(countryName(c)), { sticky: true });
    l.on('mouseover', () => {
      (layers[c] || [l]).forEach(part => part.setStyle({ weight: 1.4, color: mapColors.selected }));
    });
    l.on('mouseout', () => {
      (layers[c] || [l]).forEach(part => world.resetStyle(part));
    });
    l.on('click', () => select(c));
  }
}).addTo(map);

function select(c) {
  selected = c ? normalizeCode(c) : '';
  world.resetStyle();
  render();
  if (selected && layers[selected]?.length) {
    map.fitBounds(L.featureGroup(layers[selected]).getBounds(), { maxZoom: 4, padding: [26, 26] });
  }
}

$('world').onclick = () => {
  select('');
  resetMap();
};

function matching(q) {
  q = q.trim().toLowerCase();
  return countries.filter(c =>
    !q || [c.en, c.cn, c.code].some(s => s.toLowerCase().includes(q))
  );
}

function widgetTags(r) {
  const w = layout.widgets(r.widgets);
  const tags = [];
  if (w.route && layout.points(r).length) tags.push(t('Recorded places', '记录地点'));
  if (w.sleep) tags.push(t('Overnight', '住宿睡眠'));
  if (w.heartRate) tags.push(t('Heart rate', '心率'));
  if (w.steps) tags.push(t('Steps', '步数'));
  if (r.photos?.length) tags.push(t(`${r.photos.length} ${r.photos.length === 1 ? 'photo' : 'photos'}`, `${r.photos.length} 张照片`));
  return tags;
}

function applyStaticLabels() {
  document.documentElement.lang = zh ? 'zh-CN' : 'en';
  document.title = zh ? '旅行地图 · 陆启源' : 'Travel · Qiyuan Lu';
  $('language')?.setAttribute('aria-label', t('切换到中文', 'Switch to English'));

  if ($('journal-search')) $('journal-search').placeholder = t('Search notes', '搜索游记正文或标题');
  if ($('search')) $('search').placeholder = t('Jump to country or territory', '定位国家或地区');
  if ($('country-search')) $('country-search').placeholder = t('Search by name or code', '输入中英文名称或国家码');
  if ($('title')) $('title').placeholder = t('e.g. Wuxi — Autumn Walk', '例如：无锡 · 秋日徒步');
  if ($('body')) $('body').placeholder = t('Write about the trip…', '记下这趟路上的片段……');

  const statusSel = $('status');
  if (statusSel) {
    statusSel.options[0].textContent = t('Published', '已发布');
    statusSel.options[1].textContent = t('Drafts', '草稿');
  }

  if ($('create')) $('create').textContent = t('Add trip', '新增行程');
  if ($('backup')) $('backup').textContent = t('Back up JSON', '备份数据');
  if ($('restore')) $('restore').textContent = t('Import backup', '导入备份');
  if ($('export-site')) $('export-site').textContent = t('Export webpage', '导出独立网页');
  if ($('world')) $('world').textContent = t('Show all places', '查看全部地区');
  if ($('storage-hint')) {
    $('storage-hint').textContent = t(
      'Your own entries are saved locally in this browser. Back up before clearing browser data or moving files.',
      '你新增的记录保存在当前浏览器本地，不会直接写入项目目录。清理浏览器数据前请先备份 JSON。'
    );
  }
}

function render() {
  applyStaticLabels();

  const sampleMode = isUsingSample();
  const all = published();
  const codes = [...new Set(all.flatMap(r => r.codes))];
  const journalCount = all.filter(r => r.kind === 'journal').length;
  const footprintCount = all.filter(r => r.kind === 'footprint').length;

  $('stats').innerHTML = [
    [codes.length, t(codes.length === 1 ? 'country / territory' : 'countries / territories', '个国家或地区')],
    [journalCount, t(journalCount === 1 ? 'travel note' : 'travel notes', '篇游记')],
    ...(footprintCount ? [[footprintCount, t(footprintCount === 1 ? 'map-only footprint' : 'map-only footprints', '处纯足迹')]] : [])
  ].map(([n, label]) => `<span><strong>${n}</strong>${label}</span>`).join('');

  if(sampleMode){
    const sample = document.createElement('span');
    sample.dataset.sample = '';
    sample.textContent = t('Sample entries', '示例记录');
    $('stats').prepend(sample);
  }
  $('countrybar').hidden = !selected;
  if (selected) {
    const countHere = all.filter(r => r.codes.includes(selected)).length;
    $('countrybar').innerHTML = `<span>${esc(countryName(selected))}</span>`;
    if (editable || countHere > 0) {
      const btn = document.createElement('button');
      btn.className = 'chip';
      btn.textContent = countHere
        ? t(`View trips (${countHere})`, `查看此处记录（${countHere}）`)
        : t('Add trip here', '在此处新增记录');
      btn.onclick = () => showCountry(selected);
      $('countrybar').append(btn);
    }
  }

  $('world').hidden = !selected;

  const status = $('status')?.value || 'published';
  $('list-title').textContent = status === 'draft'
    ? t('Drafts', '草稿')
    : selected
      ? countryName(selected)
      : t('Travel notes', '旅行笔记');

  const modeNote = $('mode-note');
  if (sampleMode) {
    modeNote.hidden = false;
    modeNote.textContent = records.length
      ? t('Viewing sample records. Your own local entries are untouched.', '当前正在预览示例数据，你的本地记录不受影响。')
      : t('Showing sample records (images left empty). Add your own trip in Manage records below.', '当前展示示例数据（图片统一留空）。可在下方「管理记录」中添加你自己的行程。');
  } else {
    modeNote.hidden = true;
  }

  world.resetStyle();

  const q = ($('journal-search')?.value || '').trim().toLowerCase();
  const list = current()
    .filter(r =>
      r.status === status &&
      (!selected || r.codes.includes(selected)) &&
      (r.kind === 'journal' || r.status === 'draft') &&
      (!q || (recTitle(r) + ' ' + recBody(r) + ' ' + (r.title || '') + ' ' + (r.body || '')).toLowerCase().includes(q))
    )
    .sort((a, b) => (b.start || '').localeCompare(a.start || ''));

  $('count').textContent = list.length ? `${list.length}` : '';

  $('cards').innerHTML = list.length
    ? list.map(r => {
        const hasCover = Boolean(r.photos?.[0]?.src);
        const tags = widgetTags(r);
        const dateRange = r.start ? (r.end && r.end !== r.start ? `${r.start}` : r.start) : t('Undated', '未标注日期');
        return `<button class="card ${hasCover ? 'has-cover' : ''}" data-id="${esc(r.id)}">` +
          `<div class="card-aside"><strong>${esc(dateRange)}</strong><span>${esc(names(r.codes))}</span></div>` +
          `<div class="cardbody">` +
            `<h3>${esc(recTitle(r))}</h3>` +
            `<p>${esc(recBody(r) || t('No notes yet.', '暂无正文。'))}</p>` +
            `<div class="cardtags">${sampleMode ? `<span class="badge-sample">${t('Sample', '示例')}</span>` : ''}${tags.map(x => `<span>${esc(x)}</span>`).join('')}</div>` +
          `</div>` +
          (hasCover ? `<img class="cover" src="${esc(r.photos[0].src)}" alt="${esc(recTitle(r))}" loading="lazy">` : '') +
        `</button>`;
      }).join('')
    : `<div class="empty"><h3>${
        status === 'draft'
          ? t('No drafts.', '暂无草稿。')
          : selected
            ? t('No travel notes for this place yet.', '该地区暂无游记条目。')
            : t('No travel notes yet.', '暂无游记记录。')
      }</h3><p>${
        selected && all.some(r => r.codes.includes(selected))
          ? t('A map-only footprint is recorded here—click "View trips" under the map to inspect it.', '此处有一条纯足迹记录，可点击地图下方按钮查看。')
          : t('Open Manage records below to add a trip.', '可在下方「管理记录」中新增行程。')
      }</p></div>`;

  if ($('demo')) {
    if (!sampleRecords().length) {
      $('demo').hidden = true;
    } else if (!records.length) {
      $('demo').hidden = true;
    } else {
      $('demo').hidden = false;
      $('demo').textContent = showSample
        ? t('Back to my records', '返回我的记录')
        : t('Preview sample records', '查看示例数据');
    }
  }
}

function openEditor(r) {
  editing = r?.id || null;
  picked = r ? [...r.codes] : selected ? [selected] : [];
  photos = r?.photos ? structuredClone(r.photos) : [];
  $('form').reset();
  $('start').value = /^\d{4}-\d{2}-\d{2}$/.test(r?.start || '') ? r.start : '';
  $('end').value = /^\d{4}-\d{2}-\d{2}$/.test(r?.end || '') ? r.end : '';
  $('title').value = r?.title || '';
  $('body').value = r?.body || '';
  $('editor-title').textContent = r ? t('Edit trip', '编辑行程') : t('Add trip', '新增行程');
  document.querySelector(`input[name=kind][value="${r?.kind || 'footprint'}"]`).checked = true;
  $('form-error').textContent = '';
  $('writing').hidden = (r?.kind || 'footprint') !== 'journal';

  for (const k of ['route', 'sleep', 'heartRate', 'steps']) {
    const input = $('show-' + k);
    input.checked = r?.widgets?.[k]?.enabled === true;
    input.disabled = k === 'route'
      ? !(r?.photos?.some(p => layout.location(p.location)) || r?.places?.some(p => layout.location(p)))
      : !r?.widgets?.[k];
  }

  renderPicker();
  renderPhotos();
  $('editor').showModal();
}

function renderPicker() {
  const q = $('country-search').value;
  $('country-options').innerHTML = (q.trim() ? matching(q) : [])
    .filter(c => !picked.includes(c.code))
    .slice(0, 20)
    .map(c => `<button type="button" data-code="${c.code}">+ ${esc(zh ? c.cn : c.en)}</button>`)
    .join('');
  $('picked').innerHTML = picked
    .map(c => `<button type="button" class="chip" data-code="${c}">${esc(countryName(c))} ×</button>`)
    .join('');
}

function renderPhotos() {
  $('photo-preview').innerHTML = photos
    .map((p, i) => `<div><img src="${esc(p.src)}" alt="${esc(p.name)}"><button type="button" data-index="${i}" aria-label="Remove photo ${i + 1}">×</button></div>`)
    .join('');
}

function setBusy(on) {
  busy = on;
  ['publish', 'save-draft', 'close-editor', 'choose-photos'].forEach(id => { $(id).disabled = on; });
  $('photos').disabled = on;
}

async function readPhoto(file) {
  if (file.size > 30 * 1024 * 1024) {
    throw Error(t(`${file.name} is larger than 30 MB.`, `${file.name} 超过 30 MB，请先压缩。`));
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(Error(t(`${file.name} could not be opened.`, `无法读取 ${file.name}，请转换为 JPG/PNG/WebP。`)));
      i.src = url;
    });
    const scale = Math.min(1, 1800 / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { src: canvas.toDataURL('image/jpeg', .84), name: file.name };
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function save(status) {
  if (busy) return;
  const kind = document.querySelector('[name=kind]:checked').value;
  const start = $('start').value.trim();
  const end = $('end').value.trim();
  const validDate = v => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + 'T00:00:00Z')) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v);

  if (!validDate(start) || !validDate(end)) {
    $('form-error').textContent = t('Use a valid date in YYYY-MM-DD format.', '日期格式请使用 YYYY-MM-DD。');
    return;
  }
  if (!picked.length) {
    $('form-error').textContent = t('Select at least one country or territory.', '请至少选择一个国家或地区。');
    return;
  }
  if (end && start && end < start) {
    $('form-error').textContent = t('The end date cannot be before the start date.', '结束日期不能早于开始日期。');
    return;
  }
  if (status === 'published' && kind === 'journal' && !$('title').value.trim()) {
    $('form-error').textContent = t('Enter a title for the travel note.', '请为游记填写标题。');
    $('title').focus();
    return;
  }

  const old = records.find(r => r.id === editing);
  const r = {
    id: editing || crypto.randomUUID(),
    kind,
    status,
    codes: [...picked],
    start,
    end,
    title: $('title').value.trim(),
    body: $('body').value.trim(),
    photos: structuredClone(photos),
    ...(old?.places ? { places: structuredClone(old.places) } : {}),
    createdAt: old?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    widgets: Object.fromEntries(
      ['route', 'sleep', 'heartRate', 'steps']
        .filter(k => old?.widgets?.[k] || (k === 'route' && (photos.some(p => layout.location(p.location)) || old?.places?.some(p => layout.location(p)))))
        .map(k => [k, { ...old?.widgets?.[k], enabled: $('show-' + k).checked }])
    )
  };

  setBusy(true);
  try {
    await persist([...records.filter(x => x.id !== r.id), r]);
    $('editor').close();
    $('status').value = status;
    selected = '';
    render();
    toast(status === 'draft'
      ? t('Draft saved.', '草稿已保存。')
      : kind === 'footprint'
        ? t('Footprint saved on map.', '足迹已标记到地图。')
        : t('Travel note published locally.', '游记已保存到本页。'));
  } catch (e) {
    $('form-error').textContent = t('Could not save. Check browser storage.', '保存失败，请检查浏览器存储权限。');
  } finally {
    setBusy(false);
  }
}

$('cards').onclick = e => {
  const card = e.target.closest('[data-id]');
  if (card) readRecord(current().find(r => r.id === card.dataset.id));
};

function destroyDetailMap() {
  if (!detailMap) return;
  try { detailMap.remove(); } catch {}
  detailMap = null;
}

function readRecord(r) {
  if (!r) return;
  currentReaderRecord = r;
  destroyDetailMap();

  const sampleMode = isUsingSample();
  const dateText = r.start
    ? (r.end && r.end !== r.start ? `${r.start} — ${r.end}` : r.start)
    : t('Undated', '未标注日期');
  const typeText = r.kind === 'footprint'
    ? t('Map footprint', '地图足迹')
    : r.status === 'draft'
      ? t('Draft', '草稿')
      : t('Travel note', '旅行笔记');

  $('read-content').innerHTML =
    `<div class="readhead">` +
      `<button class="close" id="close-reader" aria-label="Close">×</button>` +
      `<div class="eyebrow">${esc(names(r.codes))} · ${esc(dateText)}</div>` +
      `<h2>${esc(recTitle(r))}</h2>` +
      `<p class="read-sub">${esc(typeText)}${sampleMode ? `<span class="sample-pill">${t('Sample record', '示例记录')}</span>` : ''}</p>` +
    `</div>` +
    layout.content(r, zh) +
    (editable && !sampleMode
      ? `<div class="reader-actions">` +
          `<button id="edit-record">${t('Edit', '编辑')}</button>` +
          `<button id="unpublish">${r.status === 'draft' ? t('Publish', '发布') : t('Move to drafts', '移至草稿')}</button>` +
          `<button id="delete-record">${t('Delete', '删除')}</button>` +
        `</div>`
      : '');

  $('close-reader').onclick = () => $('reader').close();

  if (editable && !sampleMode) {
    $('edit-record').onclick = () => {
      $('reader').close();
      openEditor(r);
    };
    $('unpublish').onclick = async () => {
      if (r.status === 'draft') {
        $('reader').close();
        openEditor(r);
        return;
      }
      try {
        await persist(records.map(x => x.id === r.id ? { ...x, status: 'draft' } : x));
        $('reader').close();
        render();
        toast(t('Moved to drafts.', '已移入草稿。'));
      } catch {
        toast(t('Could not save.', '保存失败。'));
      }
    };
    $('delete-record').onclick = async () => {
      if (!await ask(t('Delete this trip? Consider backing up first.', '确定删除这条记录吗？建议先导出备份。'))) return;
      try {
        await persist(records.filter(x => x.id !== r.id));
        $('reader').close();
        render();
        toast(t('Entry deleted.', '记录已删除。'));
      } catch {
        toast(t('Could not delete.', '删除失败。'));
      }
    };
  }

  if (!$('reader').open) $('reader').showModal();
  mountRoute(r);
}

function mountRoute(r) {
  const pts = layout.points(r);
  const w = layout.widgets(r.widgets);
  if (!w.route || !pts.length) return;
  const container = $('trip-route-map');
  if (!container) return;

  const line = pts.map(p => [p.location.lat, p.location.lng]);
  detailMap = L.map(container, {
    center: line[0],
    zoom: 12,
    zoomControl: true,
    scrollWheelZoom: false,
    attributionControl: true
  });

  // Put offline boundary fallback BELOW tilePane (200) so street tiles are never covered.
  const fallbackPane = detailMap.createPane('offlineFallback');
  fallbackPane.style.zIndex = '150';
  fallbackPane.style.pointerEvents = 'none';
  L.geoJSON(geo, {
    pane: 'offlineFallback',
    style: { color: '#b7c5c2', weight: .7, fillColor: '#f7f6ef', fillOpacity: 1 },
    interactive: false
  }).addTo(detailMap);

  const providers = [
    {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      opts: { maxZoom: 18, attribution: 'Tiles &copy; Esri' }
    },
    {
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      opts: { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }
    }
  ];

  let providerIndex = 0;
  let activeTiles = null;
  let fallbackNoted = false;

  function loadTiles(idx) {
    if (!detailMap) return;
    if (activeTiles) {
      detailMap.removeLayer(activeTiles);
      activeTiles = null;
    }
    if (idx >= providers.length) {
      if (!fallbackNoted) {
        fallbackNoted = true;
        const note = document.createElement('p');
        note.className = 'route-tiles-note';
        note.textContent = t(
          'Street tiles unavailable offline. Recorded places remain visible.',
          '离线状态下街道底图不可用，地点坐标仍正常显示。'
        );
        $('trip-route-map')?.after(note);
      }
      return;
    }
    let failed = false;
    const p = providers[idx];
    activeTiles = L.tileLayer(p.url, p.opts).addTo(detailMap);
    activeTiles.on('tileerror', () => {
      if (failed) return;
      failed = true;
      providerIndex = idx + 1;
      loadTiles(providerIndex);
    });
  }
  loadTiles(0);

  if (line.length > 1) {
    L.polyline(line, { color: '#b44121', weight: 2.2, dashArray: '5 5', opacity: .85 }).addTo(detailMap);
  }

  const markers = pts.map((p, idx) => {
    const label = (zh && p.location.labelZh) ? p.location.labelZh : p.location.label;
    return L.marker([p.location.lat, p.location.lng], {
      icon: L.divIcon({
        className: '',
        html: `<span class="route-pin">${idx + 1}</span>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11]
      })
    }).bindTooltip(esc(`${idx + 1}${label ? ' · ' + label : ''}`)).addTo(detailMap);
  });

  if (w.sleep) {
    w.sleep.nights.forEach(n => {
      const loc = layout.location(n.location);
      const place = (zh && n.placeZh) ? n.placeZh : n.place;
      if (loc) {
        L.circleMarker([loc.lat, loc.lng], {
          radius: 4.5,
          color: '#152628',
          fillColor: '#f7f6ef',
          weight: 1.8,
          fillOpacity: 1
        }).bindTooltip(esc(`${t('Overnight', '住宿')} · ${n.date}${place ? ' · ' + place : ''}`)).addTo(detailMap);
      }
    });
  }

  $('read-content').querySelectorAll('[data-stop-index]').forEach(btn => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.stopIndex);
      const m = markers[idx];
      if (m && detailMap) {
        detailMap.setView(m.getLatLng(), Math.max(detailMap.getZoom(), 13), { animate: true });
        m.openTooltip();
      }
    };
  });

  const fit = () => {
    if (!detailMap) return;
    detailMap.invalidateSize();
    if (line.length === 1) {
      detailMap.setView(line[0], 13, { animate: false });
    } else {
      detailMap.fitBounds(L.latLngBounds(line), { padding: [26, 26], maxZoom: 13, animate: false });
    }
  };
  fit();
  requestAnimationFrame(fit);
}

$('reader').addEventListener('close', () => {
  currentReaderRecord = null;
  destroyDetailMap();
});

$('reader').addEventListener('click', e => {
  const rect = $('reader').getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
    $('reader').close();
  }
});

function showCountry(c) {
  const list = current().filter(r => r.status === 'published' && r.codes.includes(c));
  if (!list.length) {
    if (editable) openEditor();
    return;
  }
  if (list.length === 1) {
    readRecord(list[0]);
    return;
  }
  $('read-content').innerHTML =
    `<div class="readhead">` +
      `<button class="close" id="close-reader" aria-label="Close">×</button>` +
      `<div class="eyebrow">${esc(countryName(c))}</div>` +
      `<h2>${t('Recorded trips', '该地区记录')}</h2>` +
      `<p class="read-sub">${t('Select an entry to open.', '选择一条记录查看。')}</p>` +
    `</div>` +
    `<div class="country-trip-list">${list.map(r =>
      `<button data-record="${esc(r.id)}">${esc(r.start || t('Undated', '未标注日期'))} · ${esc(recTitle(r))}</button>`
    ).join('')}</div>` +
    (editable ? `<div class="reader-actions"><button id="another">${t('Add another trip', '新增一条记录')}</button></div>` : '');

  $('close-reader').onclick = () => $('reader').close();
  if (editable && $('another')) {
    $('another').onclick = () => {
      $('reader').close();
      openEditor();
    };
  }
  $('read-content').querySelectorAll('[data-record]').forEach(b => {
    b.onclick = () => {
      const target = list.find(r => r.id === b.dataset.record);
      if (target) readRecord(target);
    };
  });
  $('reader').showModal();
}

function download(content, name, type) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(new Blob([content], { type }));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function validate(data) {
  if (data.version !== 2 || !Array.isArray(data.records)) {
    throw Error(t('Choose a version-2 Travel backup JSON file.', '请选择版本 2 的旅行备份 JSON 文件。'));
  }
  const ids = new Set();
  return data.records.map(r => {
    if (
      !r || typeof r.id !== 'string' || !r.id || ids.has(r.id) ||
      !Array.isArray(r.codes) || !r.codes.length || normalizeCodes(r.codes).some(c => !byCode[c]) ||
      !['published', 'draft'].includes(r.status) || !['journal', 'footprint'].includes(r.kind) ||
      !Array.isArray(r.photos) || r.photos.length > 12
    ) {
      throw Error(t('The backup contains invalid entries.', '备份文件包含无效条目。'));
    }
    ids.add(r.id);
    for (const k of ['title', 'body', 'start', 'end']) {
      if (typeof r[k] !== 'string') throw Error(t('The backup is missing required fields.', '备份缺少必要字段。'));
    }
    if (r.photos.some(p => !p || typeof p.name !== 'string' || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.src))) {
      throw Error(t('The backup contains an unsupported photo format.', '备份包含不支持的照片格式。'));
    }
    return {
      id: r.id,
      codes: normalizeCodes(r.codes),
      kind: r.kind,
      status: r.status,
      title: r.title,
      ...(r.titleZh ? { titleZh: String(r.titleZh) } : {}),
      body: r.body,
      ...(r.bodyZh ? { bodyZh: String(r.bodyZh) } : {}),
      start: r.start,
      end: r.end,
      photos: r.photos.map(p => ({ ...p, ...(p.caption ? { caption: String(p.caption) } : {}), location: layout.location(p.location) })),
      ...(Array.isArray(r.places) ? { places: r.places.map(p => ({ ...layout.location(p), ...(p.at ? { at: String(p.at) } : {}) })).filter(p => p.lat !== undefined) } : {}),
      widgets: layout.widgets(r.widgets, true),
      createdAt: r.createdAt,
      updatedAt: r.updatedAt
    };
  });
}

if ($('language')) {
  $('language').onclick = () => {
    zh = !zh;
    try { localStorage.setItem('homepage-lang', zh ? 'zh-CN' : 'en'); } catch {}
    render();
    if ($('reader').open && currentReaderRecord) {
      readRecord(currentReaderRecord);
    }
  };
}

if (editable) {
  $('confirm-yes').onclick = () => resolveAsk(true);
  $('confirm-no').onclick = () => resolveAsk(false);
  $('confirm-dialog').oncancel = e => { e.preventDefault(); resolveAsk(false); };

  $('search').oninput = () => {
    const q = $('search').value;
    $('results').hidden = !q;
    $('results').innerHTML = matching(q)
      .slice(0, 12)
      .map(c => `<button data-code="${c.code}">${esc(zh ? c.cn : c.en)} <small>${esc(zh ? c.en : c.code)}</small></button>`)
      .join('') || `<p>${t('No matching places.', '未找到匹配的地区。')}</p>`;
  };
  $('results').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    select(b.dataset.code);
    $('results').hidden = true;
    $('search').value = '';
  };
  document.addEventListener('click', e => {
    if (!e.target.closest('.mapsearch')) $('results').hidden = true;
  });

  $('journal-search').oninput = render;
  $('status').onchange = render;

  $('demo').onclick = () => {
    showSample = !showSample;
    select('');
  };

  $('create').onclick = () => openEditor();
  $('close-editor').onclick = () => { if (!busy) $('editor').close(); };
  $('editor').oncancel = e => { if (busy) e.preventDefault(); };

  $('country-search').oninput = renderPicker;
  $('country-options').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    picked.push(b.dataset.code);
    $('country-search').value = '';
    renderPicker();
  };
  $('picked').onclick = e => {
    const b = e.target.closest('button');
    if (b) {
      picked = picked.filter(c => c !== b.dataset.code);
      renderPicker();
    }
  };

  document.querySelectorAll('[name=kind]').forEach(i => {
    i.onchange = () => { $('writing').hidden = i.value !== 'journal'; };
  });

  $('photo-preview').onclick = e => {
    const b = e.target.closest('button');
    if (b) {
      photos.splice(Number(b.dataset.index), 1);
      renderPhotos();
    }
  };
  $('choose-photos').onclick = () => $('photos').click();
  $('photos').onchange = async () => {
    const files = [...$('photos').files];
    if (files.length + photos.length > 12) {
      $('form-error').textContent = t('Up to 12 photos per entry.', '每条记录最多 12 张照片。');
      $('photos').value = '';
      return;
    }
    setBusy(true);
    try {
      const added = [];
      for (const f of files) added.push(await readPhoto(f));
      photos.push(...added);
      renderPhotos();
      $('form-error').textContent = '';
    } catch (e) {
      $('form-error').textContent = e.message;
    } finally {
      setBusy(false);
      $('photos').value = '';
    }
  };

  $('form').onsubmit = e => { e.preventDefault(); save('published'); };
  $('save-draft').onclick = () => save('draft');

  $('backup').onclick = () => {
    const source = records.length ? records : current();
    download(
      JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), records: source }, null, 2),
      'travel-backup-' + new Date().toISOString().slice(0, 10) + '.json',
      'application/json'
    );
    toast(t('Backup JSON downloaded.', '已下载 JSON 备份文件。'));
  };

  $('restore').onclick = () => $('import-file').click();
  $('import-file').onchange = async () => {
    const f = $('import-file').files[0];
    if (!f) return;
    try {
      const next = validate(JSON.parse(await f.text()));
      if (await ask(t(
        `Import ${next.length} entries and replace the ${records.length} entries currently saved in this browser?`,
        `确定导入这 ${next.length} 条记录，并替换浏览器中现有的 ${records.length} 条本地记录吗？`
      ))) {
        await persist(next);
        select('');
        toast(t('Entries restored.', '备份已导入。'));
      }
    } catch {
      toast(t('Could not import. Choose a valid Travel backup JSON file.', '导入失败，请选择有效的旅行备份 JSON 文件。'));
    } finally {
      $('import-file').value = '';
    }
  };

  $('export-site').onclick = async () => {
    if (!await ask(t(
      'Export published places and notes as a standalone offline HTML file? Drafts are excluded.',
      '将已发布的足迹与游记导出为单个离线 HTML 文件吗？草稿不会包含在内。'
    ))) return;
    try {
      let texts;
      if (document.querySelector('script[data-share=app]')) {
        texts = [
          document.querySelector('style[data-share=css]').textContent,
          '',
          ...['leaflet', 'geo', 'app', 'layout'].map(k => document.querySelector('script[data-share=' + k + ']').textContent)
        ];
      } else {
        if (!window.SHARE_RESOURCES) {
          await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'assets/js/export-bundle.js';
            script.onload = resolve;
            script.onerror = reject;
            document.head.append(script);
          });
        }
        texts = window.SHARE_RESOURCES;
      }

      const clone = document.documentElement.cloneNode(true);
      clone.querySelectorAll('script,link[rel=stylesheet]').forEach(x => x.remove());
      clone.querySelectorAll('dialog').forEach(x => x.removeAttribute('open'));
      for (const id of ['cards', 'stats', 'countrybar', 'results', 'country-options', 'picked', 'photo-preview', 'read-content', 'form-error', 'map']) {
        clone.querySelector('#' + id)?.replaceChildren();
      }
      clone.querySelector('#map')?.removeAttribute('class');
      if (clone.querySelector('#toast')) {
        clone.querySelector('#toast').hidden = true;
        clone.querySelector('#toast').textContent = '';
      }
      clone.querySelectorAll('textarea').forEach(ta => { ta.textContent = ''; });
      clone.querySelectorAll('input:not([type=radio]),select').forEach(i => i.removeAttribute('value'));

      const styleEl = document.createElement('style');
      styleEl.dataset.share = 'css';
      styleEl.textContent = texts[0] + '\n' + texts[1];
      clone.querySelector('head').append(styleEl);

      const inline = (s, role) => '<script data-share="' + role + '">' + s.replace(/<\/script/gi, '<\\/script') + '<' + '/script>';
      let html = '<!doctype html>' + clone.outerHTML;
      const exportSource = records.length ? records : current();
      const data = {
        version: 2,
        snapshotId: crypto.randomUUID(),
        records: exportSource.filter(r => r.status === 'published').map(layout.publicRecord)
      };
      html = html.replace(
        '</body>',
        inline(texts[2], 'leaflet') +
        inline(texts[3], 'geo') +
        inline('window.PERSONAL_TRAVEL=' + JSON.stringify(data) + ';window.TRAVEL_DEMO_RECORDS=[];', 'data') +
        inline(texts[5], 'layout') +
        inline(texts[4], 'app') +
        '</body>'
      );
      download(html, 'qiyuan-travel.html', 'text/html');
      toast(t('Standalone webpage exported.', '已导出独立离线网页。'));
    } catch {
      toast(t('Could not export. Check that project files are complete.', '导出失败，请检查项目文件是否完整。'));
    }
  };
}

render();
})();
