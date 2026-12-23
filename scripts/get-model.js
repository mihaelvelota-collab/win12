// Скачивает русскую голосовую модель Vosk для Кружка (≈45 МБ) и упаковывает в models/vosk-ru.tar.gz
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const out = path.join(__dirname, '..', 'models', 'vosk-ru.tar.gz');
if (fs.existsSync(out)) { console.log('Голосовая модель уже есть'); process.exit(0); }
(async () => {
  const name = 'vosk-model-small-ru-0.22';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vosk-'));
  console.log('Скачиваю голосовую модель для Кружка…');
  const r = await fetch(`https://alphacephei.com/vosk/models/${name}.zip`);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  fs.writeFileSync(path.join(tmp, 'm.zip'), Buffer.from(await r.arrayBuffer()));
  execFileSync('tar', ['-xf', 'm.zip'], { cwd: tmp });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  execFileSync('tar', ['-czf', out, '-C', tmp, name]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('Готово:', out);
})().catch(e => { console.warn('Не удалось скачать голосовую модель (Кружок будет работать без голоса):', e.message); });
