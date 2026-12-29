const hosted = location.protocol === 'https:';
const mapsService = '';
let paired;
if (hosted) {
  const match = location.hash.match(/^#maps=(\d{1,5}):([0-9a-f-]{36})$/);
  if (match) {
    history.replaceState(null, '', location.pathname);
    paired = { port: Number(match[1]), token: match[2] };
    try {
      sessionStorage.setItem('didau-maps', JSON.stringify(paired));
    } catch {}
  } else {
    try {
      paired = JSON.parse(sessionStorage.getItem('didau-maps'));
    } catch {}
  }
}
function getSession() {
  if (hosted) return paired ? Promise.resolve(paired) : Promise.reject(Error());
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'map-session.js?' + Date.now();
    script.onload = () => {
      script.remove();
      resolve(window.mapSession);
    };
    script.onerror = () => {
      script.remove();
      reject(Error());
    };
    document.head.append(script);
  });
}
function setupMaps(form, editing) {
  const fields = form.elements,
    link = fields.link,
    status = $('#map-status'),
    preview = $('#map-preview'),
    retry = $('#retry');
  const hint =
    hosted && !paired && !mapsService
      ? 'Link dài có thể tự điền tên. Để lấy đủ thông tin trên máy tính, mở “Di Dau Online.cmd”.'
      : status.textContent;
  status.textContent = hint;
  const keys = ['name', 'address', 'area', 'img'];
  const auto = {};
  let timer, request;
  function imagePreview() {
    preview.hidden = true;
    if (/^https:\/\//.test(fields.img.value)) preview.src = fields.img.value;
    else preview.removeAttribute('src');
  }
  preview.onload = () => {
    preview.hidden = false;
  };
  preview.onerror = () => {
    preview.hidden = true;
    status.textContent = 'Không tải được ảnh. Bạn có thể thay link ảnh.';
  };
  fields.img.addEventListener('input', imagePreview);
  imagePreview();
  for (const key of keys) {
    if (editing) auto[key] = fields[key].value;
    fields[key].addEventListener('input', () => delete auto[key]);
  }
  function stop() {
    clearTimeout(timer);
    request?.abort();
  }
  dialog.addEventListener('close', stop, { once: true });
  form.addEventListener('submit', () => {
    if (!dialog.open) stop();
  });
  function start(force = false) {
    stop();
    const raw = link.value.trim(),
      url = mapsURL(raw);
    retry.hidden = !url;
    if (!url) {
      status.textContent = raw
        ? 'Dùng liên kết chia sẻ của một địa điểm trên Google Maps.'
        : hint;
      return;
    }
    if (!force)
      for (const key of keys) {
        if (fields[key].value === auto[key]) fields[key].value = '';
      }
    imagePreview();
    status.textContent = 'Đang tìm địa điểm trên Google Maps…';
    const controller = (request = new AbortController());
    const active = () =>
      form.isConnected &&
      dialog.open &&
      !controller.signal.aborted &&
      link.value.trim() === raw;
    function fill(data) {
      for (const key of keys) {
        if (
          data[key] &&
          (!fields[key].value || fields[key].value === auto[key])
        ) {
          auto[key] = fields[key].value = data[key];
        }
      }
      imagePreview();
    }
    timer = setTimeout(
      async () => {
        let error = hosted
          ? 'Nhập thông tin còn thiếu hoặc chạy “Di Dau Online.cmd” trên máy tính để tự điền.'
          : 'Chạy “Mo Di Dau.cmd” trong thư mục web rồi bấm Thử lại để tự điền.';
        try {
          const remote = hosted && !paired && mapsService;
          if (remote)
            error =
              'Chưa kết nối được máy chủ tra cứu. Bạn có thể thử lại hoặc nhập tay.';
          const { port, token } = remote ? {} : await getSession();
          if (!active()) return;
          const response = await fetch(
            remote
              ? mapsService + '/place'
              : 'http://127.0.0.1:' + port + '/place',
            {
              method: 'POST',
              headers: remote
                ? { 'Content-Type': 'application/json' }
                : { 'X-Session': token },
              body: remote ? JSON.stringify({ url: url.href }) : url.href,
              signal: AbortSignal.any
                ? AbortSignal.any([
                    controller.signal,
                    AbortSignal.timeout(40000),
                  ])
                : controller.signal,
              referrerPolicy: 'no-referrer',
              credentials: 'omit',
            },
          );
          if (!response.ok) {
            error =
              response.status === 429
                ? 'Máy chủ đang bận. Hãy thử lại sau ít phút.'
                : 'Chưa đọc được địa điểm. Kiểm tra mạng và dùng link chia sẻ của một quán cụ thể hoặc nhập tay.';
            throw Error();
          }
          const data = await response.json();
          if (!active()) return;
          fill(data);
          status.textContent = keys.every((k) => fields[k].value)
            ? 'Đã tìm thấy địa điểm. Kiểm tra thông tin trước khi lưu.'
            : 'Đã điền thông tin tìm được. Bạn có thể bổ sung các ô còn trống.';
        } catch {
          if (!active()) return;
          status.textContent = error;
          const name = url.pathname.match(/\/place\/([^/]+)/)?.[1];
          if (name)
            try {
              fill({ name: decodeURIComponent(name.replace(/\+/g, ' ')) });
            } catch {}
        }
      },
      force ? 0 : 450,
    );
  }
  link.oninput = () => start();
  retry.onclick = () => start(true);
  retry.hidden = !mapsURL(link.value);
}
