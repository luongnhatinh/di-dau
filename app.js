const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
  icons[k] +
  '</svg>';
$$('[data-i]').forEach((el) => (el.outerHTML = icon(el.dataset.i)));
const esc = (v) =>
  String(v)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('"', '&quot;')
    .replaceAll('>', '&gt;');
const norm = (v) =>
  v
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('đ', 'd');
const key = 'didau-places-v1',
  tabs = ['Đồ ăn', 'Chỗ chơi'],
  prices = ['Miễn phí', 'Dưới 50k', '50k - 100k', '100k - 200k', 'Trên 200k'];
const demo = [
  [0, 'Ramen Danbo', '8A/7B1 Thái Văn Lung', 'Quận 1', 'Món Nhật', 3, 0],
  [0, 'Pizza 4P’s', '8 Thủ Khoa Huân', 'Quận 1', 'Pizza', 4, 10],
  [0, 'Sushi Hokkaido Sachi', '139 Nguyễn Trãi', 'Quận 1', 'Món Nhật', 4, 2],
  [0, 'Burger Bros', 'Nguyễn Gia Trí', 'Bình Thạnh', 'Burger', 3, 3],
  [0, 'Cà phê sân vườn', 'Võ Văn Tần', 'Quận 3', 'Cà phê', 1, 4],
  [0, 'Pancake House', 'Thảo Điền', 'Thủ Đức', 'Bánh ngọt', 2, 5],
  [1, 'CGV Vincom Đồng Khởi', '72 Lê Thánh Tôn', 'Quận 1', 'Xem phim', 2, 6],
  [1, 'Công viên Tao Đàn', 'Trương Định', 'Quận 1', 'Ngoài trời', 0, 7],
  [1, 'Bảo tàng Mỹ thuật', '97A Phó Đức Chính', 'Quận 1', 'Triển lãm', 1, 8],
  [1, 'Board game café', 'Nguyễn Đình Chiểu', 'Quận 3', 'Giải trí', 2, 9],
].map(([tab, name, address, area, type, price, img], i) => ({
  tab,
  name,
  address,
  area,
  type,
  price: prices[price],
  img: String(img),
  link: '',
  fav: i % 3 === 0,
}));
let places,
  sample = true,
  tab = 0,
  onlyFav = false,
  list = [],
  last,
  timer;
try {
  const saved = localStorage.getItem(key);
  if (saved) {
    places = JSON.parse(saved);
    sample = false;
  }
} catch {}
places ??= demo;
const dialog = $('dialog'),
  content = $('#content');
function show(html) {
  $('#toast').textContent = '';
  content.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function notify(msg) {
  clearTimeout(timer);
  const t = $('#toast');
  (dialog.open ? dialog : document.body).append(t);
  t.textContent = msg;
  timer = setTimeout(() => (t.textContent = ''), 3000);
}
function save(next, isSample = false) {
  try {
    if (!isSample) localStorage.setItem(key, JSON.stringify(next));
  } catch {
    notify(
      'Không lưu được. Hãy kiểm tra dung lượng và quyền lưu của trình duyệt.',
    );
    return false;
  }
  places = next;
  sample = isSample;
  return true;
}
dialog.onclose = () => {
  if (!dialog.open) content.replaceChildren();
};
$('.close').onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog && !content.querySelector('form')) dialog.close();
};
function options(values, current, title) {
  return (
    (title ? '<option value="">' + title + '</option>' : '') +
    values
      .map(
        (v) =>
          '<option ' +
          (v === current ? 'selected' : '') +
          ' value="' +
          esc(v) +
          '">' +
          esc(v) +
          '</option>',
      )
      .join('')
  );
}
function values(k, t = tab) {
  return [
    ...new Set(
      places
        .filter((p) => p.tab === t)
        .map((p) => p[k])
        .filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
}
function render(reset = false) {
  if (reset) {
    $('#query').value = '';
    onlyFav = false;
  }
  $$('nav button').forEach((el, i) => {
    el.classList.toggle('active', tab === i);
    el.setAttribute('aria-pressed', tab === i);
  });
  $('#hero').classList.toggle('play', !!tab);
  $('#art').src = tab ? 'assets/play.svg' : 'assets/ramen.svg';
  $('h1').innerHTML = tab
    ? 'Hôm nay <span>đi đâu?</span>'
    : 'Hôm nay <span>ăn gì?</span>';
  for (const [k, label] of [
    ['area', 'Khu vực'],
    ['type', tab ? 'Loại hình' : 'Loại món'],
    ['price', 'Mức giá'],
  ]) {
    const el = $('#' + k);
    el.innerHTML = options(
      k === 'price' ? prices : values(k),
      reset ? '' : el.value,
      label,
    );
  }
  filter();
}
function filter() {
  const q = norm($('#query').value.trim()),
    selects = $$('#filters select');
  list = places.filter(
    (p) =>
      p.tab === tab &&
      (!onlyFav || p.fav) &&
      selects.every((el) => !el.value || p[el.id] === el.value) &&
      norm([p.name, p.address, p.area, p.type].join(' ')).includes(q),
  );
  selects.forEach((el) => el.parentElement.classList.toggle('on', !!el.value));
  $('#fav').classList.toggle('active', onlyFav);
  $('#fav').setAttribute('aria-pressed', onlyFav);
  $('#count').textContent = list.length;
  $('#summary').innerHTML =
    'Có <b>' + list.length + ' địa điểm</b> phù hợp để random.';
  $('#pick').disabled = !list.length;
  const any = places.some((p) => p.tab === tab);
  $('#grid').innerHTML =
    list
      .map(
        (p, i) =>
          '<article data-index="' + i + '">' + card(p, true) + '</article>',
      )
      .join('') ||
    '<div class="empty">' +
      (any
        ? 'Không có địa điểm phù hợp.<button class="outline" id="clear">Xóa bộ lọc</button>'
        : 'Chưa có địa điểm trong mục này.<button class="outline" id="new">Thêm địa điểm</button>') +
      '</div>';
  if ($('#clear')) $('#clear').onclick = () => render(true);
  if ($('#new')) $('#new').onclick = () => edit();
  $('footer').textContent = sample
    ? 'Bạn đang xem dữ liệu mẫu tại TP.HCM. Ảnh, địa chỉ và giá chỉ để minh họa.'
    : 'Danh sách được lưu trên trình duyệt này. Bạn có thể xuất file trong Quản lý dữ liệu.';
}
function mapUrl(p) {
  return (
    p.link ||
    'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent(
        [p.name, p.address, p.area, sample ? 'TP.HCM' : '']
          .filter(Boolean)
          .join(', '),
      )
  );
}
function card(p, inGrid = false) {
  const src = /^[0-9]$|^10$/.test(p.img) ? 'assets/' + p.img + '.jpg' : p.img;
  const address =
    [p.address, p.area && !norm(p.address).includes(norm(p.area)) ? p.area : '']
      .filter(Boolean)
      .join(', ') || 'Đã lưu liên kết Google Maps';
  return (
    '<div class="photo"><img referrerpolicy="no-referrer" alt="" data-tab="' +
    p.tab +
    '" ' +
    (src
      ? 'src="' + esc(src) + '"'
      : 'class="blank" src="assets/' + (p.tab ? 'play' : 'ramen') + '.svg"') +
    '><button class="circle heart ' +
    (p.fav ? 'liked' : '') +
    '" aria-label="' +
    (p.fav ? 'Bỏ yêu thích' : 'Yêu thích') +
    '">' +
    icon('Heart') +
    '</button></div>' +
    '<div class="info"><h3>' +
    (inGrid ? '<button>' + esc(p.name) + '</button>' : esc(p.name)) +
    '</h3><div class="address">' +
    icon('MapPin') +
    '<span>' +
    esc(address) +
    '</span></div><div class="tags">' +
    [p.type, p.price]
      .filter(Boolean)
      .map((v) => '<span>' + esc(v) + '</span>')
      .join('') +
    (inGrid
      ? '<a class="map" target="_blank" rel="noopener noreferrer" href="' +
        esc(mapUrl(p)) +
        '">Bản đồ ' +
        icon('ArrowUpRight') +
        '</a>'
      : '') +
    '</div></div>'
  );
}
document.addEventListener(
  'error',
  (e) => {
    const img = e.target;
    if (img.matches?.('.photo img:not(.blank)')) {
      img.className = 'blank';
      img.src =
        img.dataset.tab === '1' ? 'assets/play.svg' : 'assets/ramen.svg';
    }
  },
  true,
);
function toggle(p) {
  const next = { ...p, fav: !p.fav };
  if (
    !save(
      places.map((v) => (v === p ? next : v)),
      sample,
    )
  )
    return p;
  if (last === p) last = next;
  filter();
  return next;
}
$('#grid').onclick = (e) => {
  const item = e.target.closest('article');
  if (!item || e.target.closest('a')) return;
  const p = list[item.dataset.index];
  if (e.target.closest('.heart')) toggle(p);
  else detail(p);
};
function pick() {
  const pool = list.length > 1 ? list.filter((p) => p !== last) : list;
  if (!pool.length) return;
  last = pool[Math.floor(Math.random() * pool.length)];
  detail(last, true);
}
function detail(p, result = false) {
  show(
    card(p).replace(
      '<h3>',
      (result
        ? '<div class="result">' +
          icon('Sparkles') +
          ' Hôm nay chọn chỗ này!</div>'
        : '') + '<h3>',
    ) +
      '<div class="panel actions"><a target="_blank" rel="noopener noreferrer" href="' +
      esc(mapUrl(p)) +
      '" class="primary">' +
      icon('MapPin') +
      'Mở Google Maps</a>' +
      (result && list.some((v) => v !== p)
        ? '<button class="outline" id="again">' +
          icon('Dices') +
          'Random lại</button>'
        : '') +
      '<div class="row" style="margin-top:22px"><button id="edit">' +
      icon('Pencil') +
      (sample ? 'Lưu vào danh sách' : 'Chỉnh sửa') +
      '</button><button id="delete">' +
      icon('Trash2') +
      'Xóa</button></div></div>',
  );
  if ($('#again')) $('#again').onclick = pick;
  content.querySelector('.heart').onclick = () => detail(toggle(p), result);
  $('#edit').onclick = () => edit(p);
  $('#delete').onclick = () => {
    if (
      confirm('Xóa “' + p.name + '” khỏi danh sách?') &&
      save(
        places.filter((v) => v !== p),
        sample,
      )
    ) {
      dialog.close();
      render();
    }
  };
}
function validate(p) {
  if (!p.name || !(p.address || p.link))
    throw Error('Cần tên và địa chỉ hoặc link Google Maps.');
  if (p.link) {
    if (!mapsURL(p.link))
      throw Error('Hãy dùng link HTTPS từ nút Chia sẻ trên Google Maps.');
  }
  if (
    p.img &&
    !/^[0-9]$|^10$/.test(p.img) &&
    !/^https:\/\/[^\s]+$/i.test(p.img)
  )
    throw Error('Link ảnh cần bắt đầu bằng https://');
  if (p.price && !prices.includes(p.price))
    throw Error('Mức giá không hợp lệ.');
  return p;
}
function edit(old) {
  const p = old || { tab };
  const field = (k, title, ph = '') =>
    '<label>' +
    title +
    '<input name="' +
    k +
    '" ' +
    (k === 'name' ? 'required' : k === 'link' ? 'autofocus' : '') +
    ' value="' +
    esc(p[k] || '') +
    '" placeholder="' +
    ph +
    '" list="choices-' +
    k +
    '"></label>';
  show(
    '<div class="panel"><h2>' +
      (old && !sample ? 'Chỉnh sửa' : 'Thêm địa điểm') +
      '</h2>' +
      (sample
        ? '<p>Khi lưu, danh sách cá nhân sẽ thay thế dữ liệu mẫu ở cả hai tab.</p>'
        : '') +
      '<form><label>Danh mục<select name="tab">' +
      options(tabs, tabs[p.tab]) +
      '</select></label>' +
      field('link', 'Link Google Maps', 'Dán link từ Google Maps để tự điền') +
      '<div class="map-note"><img id="map-preview" referrerpolicy="no-referrer" hidden alt="Ảnh địa điểm"><span id="map-status" role="status">Dán link để tự điền tên, địa chỉ, khu vực và ảnh.</span><button id="retry" type="button" hidden>Thử lại</button></div>' +
      field('name', 'Tên địa điểm *', 'Tên quán hoặc chỗ chơi') +
      field(
        'address',
        'Địa chỉ' + (!p.link ? ' (nếu chưa có link)' : ''),
        'Số nhà, đường, thành phố',
      ) +
      '<div class="row">' +
      field('area', 'Khu vực', 'Quận, huyện...') +
      field('type', 'Loại hình', 'Lẩu, xem phim...') +
      '</div><label>Mức giá / người<select name="price">' +
      options(prices, p.price, 'Chưa xác định') +
      '</select></label>' +
      field('img', 'Link ảnh (tùy chọn)', 'https://...') +
      '<button class="primary">Lưu địa điểm</button></form><div id="choices"></div></div>',
  );
  const form = $('form');
  function suggestions() {
    $('#choices').innerHTML = ['area', 'type']
      .map(
        (k) =>
          '<datalist id="choices-' +
          k +
          '">' +
          options(values(k, form.elements.tab.selectedIndex)) +
          '</datalist>',
      )
      .join('');
  }
  suggestions();
  form.elements.tab.onchange = suggestions;
  if (sample && old) {
    form.elements.img.value = '';
    form.elements.link.value = mapUrl(p);
  }
  setupMaps(form, !!old);
  form.onsubmit = (e) => {
    e.preventDefault();
    const v = Object.fromEntries(
      [...new FormData(form)].map(([k, x]) => [k, x.trim()]),
    );
    v.tab = tabs.indexOf(v.tab);
    v.fav = !!old?.fav;
    if (sample && old && !v.img) v.img = old.img;
    try {
      validate(v);
    } catch (err) {
      return notify(err.message);
    }
    if (
      !save(
        sample
          ? [v]
          : old
            ? places.map((x) => (x === old ? v : x))
            : [v, ...places],
      )
    )
      return;
    tab = v.tab;
    dialog.close();
    render(true);
    notify('Đã lưu ' + v.name);
  };
}
$$('nav button').forEach(
  (el, i) =>
    (el.onclick = () => {
      if (i !== tab) {
        tab = i;
        render(true);
      }
    }),
);
$('#query').oninput = filter;
$$('#filters select').forEach((el) => (el.onchange = filter));
$('#fav').onclick = () => {
  onlyFav = !onlyFav;
  filter();
};
$('#add').onclick = () => edit();
$('#pick').onclick = pick;
render();
const headers = [
  'Danh mục',
  'Tên địa điểm',
  'Địa chỉ',
  'Khu vực',
  'Loại hình',
  'Mức giá',
  'Google Maps',
  'Link ảnh',
  'Yêu thích',
];
function download(template) {
  const rows = template
    ? [
        [
          tabs[0],
          'Quán của tôi',
          '123 Đường A, TP.HCM',
          'Quận 1',
          'Món Việt',
          prices[2],
          '',
          '',
          'Có',
        ],
      ]
    : places.map((p) => [
        tabs[p.tab],
        p.name,
        p.address,
        p.area,
        p.type,
        p.price,
        p.link,
        p.img,
        p.fav ? 'Có' : 'Không',
      ]);
  const csv = [headers, ...rows]
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            (/^[=+@-]/.test(v) ? "'" : '') +
            v.replaceAll('"', '""') +
            '"',
        )
        .join(','),
    )
    .join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }),
  );
  a.download = template ? 'mau-dia-diem.csv' : 'di-dau.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function readCSV(raw) {
  const data = raw.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n');
  const sep = data.split('\n')[0].includes(';') ? ';' : ',';
  let rows = [],
    row = [],
    field = '',
    quoted = false;
  for (let i = 0; i <= data.length; i++) {
    const c = data[i] ?? '\n';
    if (c === '"') {
      if (quoted && data[i + 1] === '"') {
        field += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === sep || c === '\n')) {
      row.push(field.trim().replace(/^'(?=[=+@-])/, ''));
      field = '';
      if (c === '\n') {
        if (row.some(Boolean)) rows.push(row);
        row = [];
      }
    } else field += c;
  }
  if (quoted || rows.length < 2 || headers.some((s, i) => s !== rows[0][i]))
    throw Error('Hãy dùng file CSV UTF-8 có tiêu đề như file mẫu.');
  return rows.slice(1).map((r, i) => {
    const [category, name, address, area, type, price, link, img, favorite] = r;
    const tab = tabs.indexOf(category);
    try {
      if (tab < 0 || r.length !== headers.length)
        throw Error('Kiểm tra danh mục và số cột.');
      return validate({
        tab,
        name,
        address,
        area,
        type,
        price,
        link,
        img,
        fav: ['co', 'true', '1'].includes(norm(favorite)),
      });
    } catch (err) {
      throw Error('Dòng ' + (i + 2) + ' – ' + err.message);
    }
  });
}
$('#data').onclick = () => {
  show(
    '<div class="panel"><h2>Quản lý dữ liệu</h2><p>' +
      (sample
        ? 'Bạn đang xem địa điểm mẫu. Nhập file sẽ thay thế các mẫu ở cả hai tab.'
        : 'Dữ liệu lưu trên trình duyệt này. Hãy xuất file trước khi đổi máy hoặc xóa dữ liệu duyệt web. Khi nhập, địa điểm trùng tên và địa chỉ hoặc link trong cùng tab sẽ được bỏ qua.') +
      '</p><button class="primary" id="import">' +
      icon('Upload') +
      'Nhập file CSV</button><input type="file" accept=".csv" hidden id="file"><button class="outline" id="template">' +
      icon('FileSpreadsheet') +
      'Tải file mẫu</button><button id="export" class="outline">' +
      icon('Download') +
      'Xuất danh sách CSV</button><details style="margin-top:20px"><summary>Cách điền file</summary><p>Giữ nguyên hàng tiêu đề. Dùng danh mục Đồ ăn hoặc Chỗ chơi. Điền tên và ít nhất một trong hai cột Địa chỉ, Google Maps. Cột Yêu thích điền Có hoặc Không. Mức giá chọn ' +
      prices.join(', ') +
      '. Các cột còn lại có thể để trống. Lưu dưới dạng CSV UTF-8.</p></details><p id="status" role="status" style="margin:16px 0 0;color:#bb3922"></p></div>',
  );
  $('#export').onclick = () => download(false);
  $('#template').onclick = () => download(true);
  $('#import').onclick = () => $('#file').click();
  $('#file').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    const status = $('#status');
    try {
      const incoming = readCSV(await file.text());
      if (!dialog.open || !status.isConnected) return;
      const id = (p) =>
        JSON.stringify([
          p.tab,
          norm(p.name),
          p.link || norm(p.address + ' ' + p.area),
        ]);
      const keep = sample ? [] : places,
        seen = new Set(keep.map(id));
      const fresh = incoming.filter((p) => {
        const k = id(p);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      if (!fresh.length) {
        status.textContent = 'Tất cả địa điểm đã có trong danh sách.';
        return;
      }
      if (save([...fresh, ...keep])) {
        tab = fresh[0].tab;
        dialog.close();
        render(true);
        notify(
          'Đã thêm ' +
            fresh.length +
            ' địa điểm, bỏ qua ' +
            (incoming.length - fresh.length) +
            ' mục trùng.',
        );
      }
    } catch (err) {
      status.textContent = err.message;
    }
  };
};
