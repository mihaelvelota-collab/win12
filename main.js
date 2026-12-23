// Win 12 Concept — оболочка Electron: настоящий браузерный движок + загрузки внутрь системы
const { app, BrowserWindow, ipcMain, session, Menu, clipboard, shell, nativeImage, protocol, safeStorage, systemPreferences } = require('electron');
const path = require('path');
const fs = require('fs');

let win;
const diskDir = () => {
  const d = path.join(app.getPath('userData'), 'disk');
  fs.mkdirSync(d, { recursive: true });
  return d;
};
const send = (ch, data) => { if (win && !win.isDestroyed()) win.webContents.send(ch, data); };
const safeId = id => typeof id === 'string' && path.basename(id) === id && !id.startsWith('.');

app.setName('Win 12');
// w12res:// — отдаёт голосовую модель Кружка (fetch не умеет file://)
protocol.registerSchemesAsPrivileged([{ scheme: 'w12res', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);
if (process.env.WIN12_HIDDEN) app.setPath('userData', path.join(app.getPath('temp'), 'win12-test'));

app.whenReady().then(() => {
  protocol.handle('w12res', async req => {
    const u = new URL(req.url);
    const file = path.basename(decodeURIComponent(u.pathname));
    if (u.hostname !== 'models' || !/^[\w.-]+\.tar\.gz$/.test(file)) return new Response('not found', { status: 404 });
    try {
      const buf = await fs.promises.readFile(path.join(__dirname, 'models', file));
      return new Response(buf, { headers: { 'content-type': 'application/gzip', 'access-control-allow-origin': '*' } });
    } catch { return new Response('not found', { status: 404 }); }
  });
  const web = session.fromPartition('persist:web');

  // Обычный Chrome user-agent, чтобы сайты не считали нас «странным» браузером
  web.setUserAgent(web.getUserAgent().replace(/\s(Electron|win12-concept)\/\S+/g, ''));

  // Сайты не получают камеру/микрофон/уведомления без спроса — разрешаем только безопасное
  const allowed = ['fullscreen', 'clipboard-sanitized-write', 'pointerLock'];
  web.setPermissionRequestHandler((wc, perm, cb) => cb(allowed.includes(perm)));
  web.setPermissionCheckHandler((wc, perm) => allowed.includes(perm));

  // Все загрузки сохраняются во внутренний «диск» системы и попадают в C:\Загрузки
  web.on('will-download', (e, item) => {
    const name = item.getFilename() || 'файл';
    const id = Date.now() + '_' + Math.random().toString(36).slice(2, 8) + path.extname(name).toLowerCase();
    item.setSavePath(path.join(diskDir(), id));
    const base = { id, name, mime: item.getMimeType(), url: item.getURL() };
    send('dl', { ...base, state: 'start', received: 0, total: item.getTotalBytes() });
    if (process.env.WIN12_DEBUG) { console.log('DL start', name, item.getSavePath(), item.getTotalBytes()); item.on('updated', (ev, st) => console.log('DL upd', st, item.getReceivedBytes(), item.isPaused(), item.canResume())); item.once('done', (ev, st) => console.log('DL done', st, item.getReceivedBytes())); }
    item.on('updated', () => send('dl', { ...base, state: 'progress', received: item.getReceivedBytes(), total: item.getTotalBytes() }));
    item.once('done', (ev, state) => send('dl', { ...base, state: state === 'completed' ? 'done' : 'failed', size: item.getReceivedBytes() }));
  });

  win = new BrowserWindow({
    width: 1440, height: 900, fullscreen: !process.env.WIN12_HIDDEN, show: !process.env.WIN12_HIDDEN, backgroundColor: '#000000', title: 'Win 12',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), webviewTag: true, contextIsolation: true, nodeIntegration: false }
  });
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Win 12', submenu: [
      { label: 'Полноэкранный режим', accelerator: 'F11', click: () => win.setFullScreen(!win.isFullScreen()) },
      { label: 'Перезапустить систему', accelerator: 'CmdOrCtrl+Shift+R', click: () => win.reload() },
      { type: 'separator' },
      { label: 'Выключить', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() }
    ]},
    { label: 'Правка', submenu: [{ role: 'undo', label: 'Отменить' }, { role: 'redo', label: 'Повторить' }, { type: 'separator' }, { role: 'cut', label: 'Вырезать' }, { role: 'copy', label: 'Копировать' }, { role: 'paste', label: 'Вставить' }, { role: 'selectAll', label: 'Выделить всё' }] }
  ]));
  win.loadFile('win12.html');

  // Сама система не уходит со своей страницы
  win.webContents.on('will-navigate', e => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => { send('open-tab', url); return { action: 'deny' }; });

  // Безопасные настройки для вкладок браузера
  win.webContents.on('will-attach-webview', (e, wp, params) => {
    delete wp.preload;
    wp.nodeIntegration = false;
    wp.contextIsolation = true;
    params.partition = 'persist:web';
    if (!/^(https?:|file:|about:)/i.test(params.src || 'about:blank')) e.preventDefault();
  });
});

// Вкладки: новые окна открываем как новые вкладки, правый клик — своё меню
app.on('web-contents-created', (e, contents) => {
  if (contents.getType() !== 'webview') return;
  contents.setWindowOpenHandler(({ url }) => { send('open-tab', url); return { action: 'deny' }; });
  contents.on('context-menu', (ev, p) => {
    const t = [];
    if (p.linkURL) t.push(
      { label: 'Открыть ссылку в новой вкладке', click: () => send('open-tab', p.linkURL) },
      { label: 'Скачать по ссылке', click: () => contents.downloadURL(p.linkURL) },
      { label: 'Копировать адрес ссылки', click: () => clipboard.writeText(p.linkURL) },
      { type: 'separator' });
    if (p.mediaType === 'image' && p.srcURL) t.push(
      { label: 'Сохранить картинку в «Загрузки»', click: () => contents.downloadURL(p.srcURL) },
      { label: 'Открыть картинку в новой вкладке', click: () => send('open-tab', p.srcURL) },
      { type: 'separator' });
    if ((p.mediaType === 'video' || p.mediaType === 'audio') && p.srcURL && !p.srcURL.startsWith('blob:')) t.push(
      { label: 'Скачать ' + (p.mediaType === 'video' ? 'видео' : 'аудио'), click: () => contents.downloadURL(p.srcURL) }, { type: 'separator' });
    if (p.isEditable) t.push({ role: 'cut', label: 'Вырезать' }, { role: 'copy', label: 'Копировать' }, { role: 'paste', label: 'Вставить' }, { type: 'separator' });
    else if (p.selectionText) t.push(
      { role: 'copy', label: 'Копировать' },
      { label: 'Найти в Google «' + p.selectionText.slice(0, 24) + (p.selectionText.length > 24 ? '…' : '') + '»', click: () => send('open-tab', 'https://www.google.com/search?q=' + encodeURIComponent(p.selectionText)) },
      { type: 'separator' });
    t.push(
      { label: 'Назад', enabled: contents.navigationHistory.canGoBack(), click: () => contents.navigationHistory.goBack() },
      { label: 'Вперёд', enabled: contents.navigationHistory.canGoForward(), click: () => contents.navigationHistory.goForward() },
      { label: 'Обновить', click: () => contents.reload() },
      { type: 'separator' },
      { label: 'Сохранить страницу в «Загрузки»', click: () => contents.downloadURL(contents.getURL()) });
    Menu.buildFromTemplate(t).popup();
  });
});

/* ---------- Кружок: ChatGPT (ключ хранится зашифрованным) ---------- */
const fromMain = e => win && e.sender === win.webContents;
const keyFile = () => path.join(app.getPath('userData'), 'openai.key');
const cfgFile = () => path.join(app.getPath('userData'), 'krug.json');
const cfg = () => { try { return JSON.parse(fs.readFileSync(cfgFile(), 'utf8')); } catch { return { model: 'gpt-4o-mini' }; } };
function getKey() {
  try { const b = fs.readFileSync(keyFile()); return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(b) : b.toString('utf8'); } catch { return ''; }
}
ipcMain.handle('ai-status', e => fromMain(e) ? { hasKey: !!getKey(), model: cfg().model } : {});
ipcMain.handle('ai-clear', e => { if (fromMain(e)) fs.rmSync(keyFile(), { force: true }); return true; });
ipcMain.handle('ai-set-key', async (e, key) => {
  if (!fromMain(e)) return { ok: false, error: 'нет доступа' };
  key = String(key || '').trim();
  if (!/^sk-[\w-]{20,}$/.test(key)) return { ok: false, error: 'Ключ должен начинаться с «sk-»' };
  try {
    const r = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: 'Bearer ' + key } });
    if (!r.ok) return { ok: false, error: r.status === 401 ? 'Ключ неверный (OpenAI ответил 401)' : 'OpenAI ответил ' + r.status };
    const ids = (await r.json()).data.map(x => x.id);
    const pref = ['gpt-5-mini', 'gpt-4.1-mini', 'gpt-4o-mini', 'gpt-4.1', 'gpt-4o'];
    const model = pref.find(p => ids.includes(p)) || ids.find(i => /^gpt-/.test(i)) || 'gpt-4o-mini';
    fs.writeFileSync(keyFile(), safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(key) : Buffer.from(key), { mode: 0o600 });
    fs.writeFileSync(cfgFile(), JSON.stringify({ model }));
    return { ok: true, model };
  } catch (err) { return { ok: false, error: 'Нет связи с OpenAI: ' + err.message }; }
});
ipcMain.handle('ai-chat', async (e, messages) => {
  if (!fromMain(e)) return { error: 'нет доступа' };
  const key = getKey(); if (!key) return { error: 'Ключ ChatGPT не добавлен' };
  if (!Array.isArray(messages) || messages.length > 80) return { error: 'плохой запрос' };
  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({ model: cfg().model, messages: messages.map(m => ({ role: m.role, content: String(m.content).slice(0, 60000) })), response_format: { type: 'json_object' } })
    });
    const j = await r.json();
    if (!r.ok) return { error: (j.error && j.error.message) || 'HTTP ' + r.status };
    return { content: j.choices[0].message.content };
  } catch (err) { return { error: err.message }; }
});
ipcMain.handle('mic-access', async e => {
  if (!fromMain(e)) return false;
  if (process.env.WIN12_HIDDEN) return false;
  if (process.platform !== 'darwin') return true;
  if (systemPreferences.getMediaAccessStatus('microphone') === 'granted') return true;
  return systemPreferences.askForMediaAccess('microphone');
});

ipcMain.on('disk-dir', e => { e.returnValue = diskDir(); });
ipcMain.on('read-text', (e, id) => {
  try { e.returnValue = safeId(id) ? fs.readFileSync(path.join(diskDir(), id), 'utf8') : ''; } catch { e.returnValue = ''; }
});
ipcMain.on('remove-file', (e, id) => { if (safeId(id)) fs.rm(path.join(diskDir(), id), { force: true }, () => {}); });
ipcMain.on('quit', () => app.quit());
ipcMain.on('dock-icon', (e, url) => { try { if (app.dock && typeof url === 'string' && url.startsWith('data:image/png')) app.dock.setIcon(nativeImage.createFromDataURL(url)); } catch {} });
ipcMain.on('fullscreen', () => win && win.setFullScreen(!win.isFullScreen()));

app.on('window-all-closed', () => app.quit());
