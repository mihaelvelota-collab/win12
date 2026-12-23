/* =====================================================================
   КРУЖОК — умный помощник Win 12
   • «Привет, Кружок» (голос, офлайн через Vosk) или Ctrl/Cmd+K, или кнопка на панели
   • Простые команды выполняет сам, сложные — ChatGPT: он видит элементы экрана
     и сам выбирает, куда кликать и что печатать.
   ===================================================================== */
(()=>{
const $=s=>document.querySelector(s);

/* ---------- стили ---------- */
document.head.append(h('style',{html:`
#krug{position:fixed;right:18px;bottom:66px;width:400px;max-width:calc(100vw - 32px);height:560px;max-height:calc(100vh - 90px);z-index:9700;display:flex;flex-direction:column;border-radius:22px;overflow:hidden;
  background:var(--glass);backdrop-filter:blur(40px) saturate(1.7);border:1px solid var(--line);box-shadow:0 30px 80px rgba(0,0,0,.4);transition:transform .35s cubic-bezier(.2,.9,.3,1.2),opacity .25s}
#krug.hide{transform:translateY(30px) scale(.9);opacity:0;pointer-events:none}
#krug .kh{display:flex;align-items:center;gap:12px;padding:14px 16px 8px}
#krug .kh b{flex:1;font-size:17px}
#krug .kh small{display:block;font-weight:normal;color:var(--muted);font-size:12px}
.orb{width:46px;height:46px;border-radius:50%;flex-shrink:0;position:relative;background:conic-gradient(from 0deg,#22d3ee,#8b5cf6,#ec4899,#f59e0b,#22d3ee);animation:orbspin 6s linear infinite;box-shadow:0 0 18px rgba(139,92,246,.55)}
.orb::after{content:"";position:absolute;inset:5px;border-radius:50%;background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.95),rgba(255,255,255,.25) 40%,transparent 70%),radial-gradient(circle,#4c1d95,#1e1b4b);}
.orb.listen{animation:orbspin 1.6s linear infinite,orbpulse 1s ease-in-out infinite}
.orb.think{animation:orbspin .8s linear infinite}
@keyframes orbspin{to{transform:rotate(360deg)}}
@keyframes orbpulse{50%{box-shadow:0 0 34px 8px rgba(236,72,153,.6)}}
#krug .klog{flex:1;overflow:auto;padding:8px 16px;display:flex;flex-direction:column;gap:8px;user-select:text}
.km{max-width:88%;padding:9px 13px;border-radius:16px;line-height:1.45;font-size:14px;white-space:pre-wrap;word-break:break-word}
.km.me{align-self:flex-end;background:var(--accent);color:#fff;border-bottom-right-radius:5px}
.km.k{align-self:flex-start;background:var(--win2);border:1px solid var(--line);border-bottom-left-radius:5px}
.km.step{align-self:flex-start;font-size:12px;color:var(--muted);padding:2px 6px}
.km.err{align-self:flex-start;background:#fee2e2;color:#991b1b}
#krug .kin{display:flex;gap:8px;padding:10px 12px 14px;align-items:center}
#krug .kin input{flex:1;padding:11px 16px;border-radius:22px;border:1px solid var(--line);background:var(--win2);outline:none}
#krug .kin input:focus{border-color:#8b5cf6}
.kb{width:42px;height:42px;border-radius:50%;border:0;background:var(--win2);font-size:18px;flex-shrink:0;border:1px solid var(--line)}
.kb:hover{filter:brightness(.95)}
.kb.go{background:linear-gradient(135deg,#8b5cf6,#ec4899);color:#fff;border:0}
.kb.on{background:#ef4444;color:#fff}
#krug .ksug{display:flex;gap:6px;flex-wrap:wrap;padding:0 16px 4px}
#krug .ksug span{font-size:12px;padding:5px 10px;border-radius:14px;border:1px solid var(--line);background:var(--win2);cursor:pointer}
#krug .ksug span:hover{border-color:#8b5cf6}
#krugSet{padding:4px 16px 12px;display:none;flex-direction:column;gap:8px;font-size:13px;border-bottom:1px solid var(--line)}
#krugSet input[type=password],#krugSet input[type=text]{width:100%;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:var(--win2);outline:none;user-select:text}
#krugSet label{display:flex;align-items:center;gap:8px}
#krugSet .row{display:flex;gap:6px}
#krugBtn{position:relative}
#krugBtn.listening::before{content:"";position:absolute;top:5px;right:6px;width:7px;height:7px;border-radius:50%;background:#22c55e;box-shadow:0 0 6px #22c55e}
#krugCursor{position:fixed;left:0;top:0;width:26px;height:26px;z-index:99970;pointer-events:none;opacity:0;transition:transform .5s cubic-bezier(.3,.8,.3,1),opacity .2s;filter:drop-shadow(0 2px 4px rgba(0,0,0,.4))}
#krugCursor.show{opacity:1}
.kripple{position:fixed;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;border:3px solid #ec4899;z-index:99969;pointer-events:none;animation:kr .5s ease-out forwards}
@keyframes kr{to{transform:scale(3.2);opacity:0}}
#krugGlow{position:fixed;inset:0;pointer-events:none;z-index:99960;opacity:0;transition:opacity .4s;box-shadow:inset 0 0 60px 10px rgba(139,92,246,.55),inset 0 0 120px 20px rgba(236,72,153,.25)}
#krugGlow.on{opacity:1}
`}));

/* ---------- иконка Кружка ---------- */
ICONS.krug=`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="kgA" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22d3ee"/><stop offset=".35" stop-color="#8b5cf6"/><stop offset=".7" stop-color="#ec4899"/><stop offset="1" stop-color="#f59e0b"/></linearGradient><radialGradient id="kgB" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#c4b5fd" stop-opacity=".7"/><stop offset="1" stop-color="#1e1b4b"/></radialGradient></defs><circle cx="32" cy="32" r="28" fill="url(#kgA)"/><circle cx="32" cy="32" r="22" fill="url(#kgB)"/><path d="M20 34c4-7 8 7 12 0s8 7 12 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;
APPS.krug={name:'Кружок',e:'🔮',open:()=>open()};
if(!PINNED.includes('krug'))PINNED.splice(1,0,'krug');

/* ---------- разметка ---------- */
const orb=h('div',{class:'orb'});
const status=h('small',{},'Скажите «Привет, Кружок» или напишите');
const log=h('div',{class:'klog'});
const input=h('input',{placeholder:'Что сделать? Например: «найди котиков»',autocomplete:'off'});
const micBtn=h('button',{class:'kb',title:'Говорить'},'🎤');
const sendBtn=h('button',{class:'kb go',title:'Отправить'},'➤');
const keyIn=h('input',{type:'password',placeholder:'Ключ OpenAI API (sk-…)'});
const keyInfo=h('div',{style:'color:var(--muted)'});
const voiceChk=h('input',{type:'checkbox'});
const ttsChk=h('input',{type:'checkbox'});
const setBox=h('div',{id:'krugSet'},
  h('b',{},'🧠 ChatGPT — чтобы Кружок сам кликал'),keyInfo,
  h('div',{class:'row'},keyIn,h('button',{class:'btn pri',onclick:saveKey},'Сохранить')),
  h('div',{style:'color:var(--muted);font-size:12px'},'Ключ создаётся на platform.openai.com → API keys. Он хранится зашифрованным только на этом компьютере.'),
  h('div',{class:'row'},h('button',{class:'btn',onclick:()=>launch('browser',{url:'https://platform.openai.com/api-keys'})},'🔑 Получить ключ'),h('button',{class:'btn',onclick:clearKey},'🗑️ Удалить ключ')),
  h('label',{},voiceChk,'🎤 Слушать «Привет, Кружок»'),
  h('label',{},ttsChk,'🔊 Озвучивать ответы'));
const sug=h('div',{class:'ksug'},['Найди котиков','Открой YouTube','Включи тёмную тему','Который час?','Смени обои','Создай заметку купить молоко'].map(t=>h('span',{onclick:()=>submit(t)},t)));
const panel=h('div',{id:'krug',class:'hide'},
  h('div',{class:'kh'},orb,h('b',{},'Кружок',status),
    h('button',{class:'btn',title:'Настройки',onclick:()=>{setBox.style.display=setBox.style.display==='flex'?'none':'flex';refreshKey()}},'⚙️'),
    h('button',{class:'btn',title:'Закрыть',onclick:()=>close()},'✕')),
  setBox,log,sug,h('div',{class:'kin'},micBtn,input,sendBtn));
const cursor=h('div',{id:'krugCursor',html:'<svg viewBox="0 0 24 24"><path d="M3 2l7 19 2.6-7.6L20 11z" fill="#fff" stroke="#7c3aed" stroke-width="1.6" stroke-linejoin="round"/></svg>'});
const glow=h('div',{id:'krugGlow'});
document.body.append(panel,cursor,glow);
panel.addEventListener('click',e=>e.stopPropagation());
panel.addEventListener('mousedown',e=>e.stopPropagation());

// кнопка на панели задач
const btn=h('button',{class:'tb',id:'krugBtn',title:'Кружок — помощник (Ctrl+K)',onclick:e=>{e.stopPropagation();toggle()}},ico('krug',28));
$('#searchPill').after(btn);

S.krug=S.krug||{voice:true,tts:true};
voiceChk.checked=!!S.krug.voice;ttsChk.checked=!!S.krug.tts;
voiceChk.onchange=()=>{S.krug.voice=voiceChk.checked;save();voiceChk.checked?startVoice():stopVoice()};
ttsChk.onchange=()=>{S.krug.tts=ttsChk.checked;save();if(!ttsChk.checked)speechSynthesis.cancel()};

function open(){panel.classList.remove('hide');if(!log.children.length)say('Привет! Я Кружок 👋 Скажи или напиши, что сделать: открыть приложение, найти что-нибудь в интернете, поменять обои… Если подключить ChatGPT (⚙️), я смогу сам кликать по экрану и выполнять сложные задачи.',false);setTimeout(()=>input.focus(),60)}
function close(){panel.classList.add('hide')}
function toggle(){panel.classList.contains('hide')?open():close()}
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&(e.key==='k'||e.key==='л')){e.preventDefault();toggle()}});

function add(cls,text){const m=h('div',{class:'km '+cls},text);log.append(m);log.scrollTop=log.scrollHeight;return m}
function say(text,speak=true){add('k',text);if(speak)talk(text)}
let speaking=false;
function talk(text){if(!S.krug.tts||!window.speechSynthesis)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text.replace(/[^\p{L}\p{N}\s.,!?:;—-]/gu,''));u.lang='ru-RU';const v=speechSynthesis.getVoices().find(v=>/^ru/i.test(v.lang));if(v)u.voice=v;u.rate=1.05;speaking=true;u.onend=u.onerror=()=>speaking=false;speechSynthesis.speak(u)}catch(e){}}
function setState(s){orb.className='orb'+(s?' '+s:'');glow.classList.toggle('on',s==='think');status.textContent=s==='listen'?'Слушаю…':s==='think'?'Работаю…':(voice.ready?'Скажите «Привет, Кружок» или напишите':'Напишите, что сделать')}

/* ---------- ключ ChatGPT ---------- */
async function refreshKey(){if(!APP||!APP.ai){keyInfo.textContent='ChatGPT работает в программе Win 12.';return}const st=await APP.ai.status();keyInfo.textContent=st.hasKey?'✅ ChatGPT подключён (модель '+st.model+')':'❌ Ключ не добавлен — работают только простые команды.'}
async function saveKey(){if(!APP||!APP.ai)return;const k=keyIn.value.trim();if(!k)return;keyInfo.textContent='Проверяю ключ…';const r=await APP.ai.setKey(k);keyIn.value='';if(r.ok){keyInfo.textContent='✅ ChatGPT подключён (модель '+r.model+')';say('Готово! Теперь я умею выполнять сложные задачи сам.')}else keyInfo.textContent='❌ '+r.error}
async function clearKey(){if(APP&&APP.ai){await APP.ai.clear();refreshKey()}}

/* ---------- простые команды (работают без ChatGPT) ---------- */
const APPMAP=[[/браузер|интернет|хром|браузер/,'browser'],[/проводник|провідник|файл/,'explorer'],[/блокнот|нотатк|заметк/,'notepad'],[/калькул/,'calc'],[/paint|пейнт|рисовал|малюв|рисован/,'paint'],
  [/термин|термін|консол|командн/,'terminal'],[/настрой|параметр|налашт|опци/,'settings'],[/фото|картинк|галере|зображен/,'photos'],[/медиа|плеер|програвач/,'media'],[/корзин|кошик/,'bin'],
  [/загрузк|завантаж/,'downloads'],[/документ/,'docs'],[/(этот|мой|мій) комп|диск/,'pc'],[/зме[йи]к|змійк/,'snake'],[/крестик|хрестик|нолик/,'ttt']];
const SITES=[[/ютуб|youtube|ютюб/,'https://www.youtube.com'],[/гугл|google/,'https://www.google.com'],[/\bвк\b|вконтакт|vk/,'https://vk.com'],[/википеди|вікіпеді|wiki/,'https://ru.wikipedia.org'],
  [/тик ?ток|tiktok/,'https://www.tiktok.com'],[/карт[уыа]|maps/,'https://www.google.com/maps'],[/поки|poki/,'https://poki.com/ru'],[/чат ?gpt|чатгпт|chatgpt/,'https://chatgpt.com'],[/телеграм|telegram/,'https://web.telegram.org'],[/яндекс|yandex/,'https://ya.ru']];
function findApp(t){for(const [re,id] of APPMAP)if(re.test(t)&&appAvailable(id))return id;
  const k=Object.keys(APPS).find(k=>appAvailable(k)&&t.includes(APPS[k].name.toLowerCase()));return k}
function local(raw){
  const t=raw.toLowerCase().replace(/ё/g,'е').replace(/[!?.,]+$/,'').trim();
  let m;
  if(/^(привет|здравствуй|хай|hello|прив)\b/.test(t)&&t.split(' ').length<=2)return say('Привет! Чем помочь? 😊'),true;
  if(/котор(ый|ая) (час|время)|сколько времени|котра година|время\??$/.test(t))return say('Сейчас '+new Date().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})),true;
  if(/како(е|й) сегодня (число|день)|какая дата|яке сьогодні/.test(t))return say('Сегодня '+new Date().toLocaleDateString('ru',{weekday:'long',day:'numeric',month:'long',year:'numeric'})),true;
  if(/т[её]мн(ую|ая|у)? тем|темн(ый|ий) режим|темну тему/.test(t)){S.dark=true;applyLook();return say('Включил тёмную тему 🌙'),true}
  if(/светл(ую|ая)? тем|світл/.test(t)){S.dark=false;applyLook();return say('Включил светлую тему ☀️'),true}
  if(/(смени|поменяй|измени|зміни|другие|інші) (обои|фон|шпалер)/.test(t)){S.wall=typeof S.wall==='number'?(S.wall+1)%WALLS.length:0;applyLook();return say('Поменял обои 🖼️'),true}
  if(/закрой (все|всё) окна|закрий усі/.test(t)){[...wins].forEach(w=>close_(w));return say('Закрыл все окна'),true}
  if(/(сверни|згорни) (все|всё|усі)/.test(t)){wins.forEach(w=>minimize(w));return say('Свернул все окна'),true}
  if((m=t.match(/^(создай|запиши|сделай|створи) (заметку|записку|нотатку|файл)\s*(.*)$/))){const d=getNode(['C:','Документы']);const txt=m[3]||'';const name=uniq(d,'Заметка','.txt');d.c[name]={t:'f',content:txt,m:now()};fsChanged();openFile(['C:','Документы',name]);return say('Создал заметку «'+name+'» в Документах 📝'),true}
  if((m=t.match(/^(найди|поищи|загугли|пошукай|знайди|ищи|шукай)\s+(.+?)\s+(на|в)\s+(ютубе|youtube|ютюбе)$/))){launch('browser',{url:'https://www.youtube.com/results?search_query='+encodeURIComponent(m[2])});return say('Ищу «'+m[2]+'» на YouTube ▶️'),true}
  if((m=t.match(/^(найди|поищи|загугли|пошукай|знайди|ищи|шукай|погугли)\s+(.+)$/))){webSearch(raw.replace(/^\S+\s+/,''));return say('Ищу «'+m[2]+'» 🔍'),true}
  if((m=t.match(/^(открой|запусти|включи|відкрий|запусти|увімкни|покажи|открыть|зайди на|зайди в|перейди на)\s+(.+)$/))){
    const what=m[2];const id=findApp(what);
    if(id){launch(id);return say('Открываю '+APPS[id].name+' ✨'),true}
    for(const [re,url] of SITES)if(re.test(what)){launch('browser',{url});return say('Открываю '+url.replace(/^https:\/\/(www\.)?/,'')+' 🌐'),true}
    if(/^[\w-]+(\.[\w-]+)+/.test(what)){launch('browser',{url:what});return say('Открываю '+what+' 🌐'),true}
  }
  if((m=t.match(/^(закрой|закрий)\s+(.+)$/))){const id=findApp(m[2]);const ws=wins.filter(w=>w.app===id);if(ws.length){ws.forEach(w=>close_(w));return say('Закрыл '+APPS[id].name),true}}
  if(/^(выключи|выключись|выключить) (компьютер|систему|пк)/.test(t)){say('Выключаю… Пока! 👋');setTimeout(()=>APP?APP.quit():location.reload(),1500);return true}
  if(/^(перезагрузи|перезапусти)/.test(t)){say('Перезагружаюсь…');setTimeout(()=>location.reload(),1200);return true}
  return false;
}
const close_=w=>window.close(w); // close(W) из системы Win 12

/* ---------- отправка ---------- */
let busy=false,stopFlag=false;
sendBtn.onclick=()=>{if(busy){stopFlag=true;return}submit(input.value)};
input.onkeydown=e=>{if(e.key==='Enter')submit(input.value);if(e.key==='Escape')close()};
async function submit(text){
  text=(text||'').trim();if(!text||busy)return;open();input.value='';add('me',text);
  if(local(text))return;
  const st=APP&&APP.ai?await APP.ai.status():{hasKey:false};
  if(!st.hasKey){
    say('Это сложная задача — спрошу ChatGPT в браузере. Чтобы я сам кликал и выполнял такие задачи, добавь ключ ChatGPT в ⚙️.');
    launch('browser',{ai:text});return;
  }
  runAgent(text);
}

/* ---------- агент: видит экран и кликает ---------- */
const HOST_SEL='button,input,textarea,select,.dicon,.app,.recit,.fi,.drive,.mi,.tile,.lk,.br-tab,.ex-side div,.set-side div,.walls div,.dots span,.switch,[data-go],.res a,.ttt button,.addr span';
function visible(el){const r=el.getBoundingClientRect();if(r.width<3||r.height<3||r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)return null;
  const cx=Math.min(Math.max(r.left+r.width/2,1),innerWidth-2),cy=Math.min(Math.max(r.top+r.height/2,1),innerHeight-2);
  const top=document.elementFromPoint(cx,cy);if(!top||!(top===el||el.contains(top)||top.contains(el)))return null;return {x:cx,y:cy}}
function where(el){const w=el.closest('.win');if(w){const t=w.querySelector('.ttl');return 'окно «'+(t?t.textContent.trim().slice(0,40):'')+'»'}
  if(el.closest('#bar'))return 'панель задач';if(el.closest('#start'))return 'меню Пуск';if(el.closest('#icons'))return 'рабочий стол';if(el.closest('#ctx'))return 'контекстное меню';if(el.closest('#modal'))return 'диалог';if(el.closest('.pop'))return 'всплывающее меню';return 'экран'}
let map={};
async function snapshot(){
  map={};const lines=[];let n=0;
  for(const el of document.querySelectorAll(HOST_SEL)){
    if(el.closest('#krug')||el.closest('.pop.hide')||el.closest('webview'))continue;
    const p=visible(el);if(!p)continue;
    if(el.matches('.dicon *,.app *,.recit *,.fi *,.lk *')&&!el.matches('button,input'))continue;
    const tag=el.tagName.toLowerCase();
    const kind=tag==='input'||tag==='textarea'?'поле ввода':tag==='select'?'список':el.matches('.dicon')?'ярлык (двойной клик открывает)':el.matches('.fi,.drive')?'файл/папка (двойной клик открывает)':'кнопка';
    let label=(el.getAttribute('title')||el.getAttribute('placeholder')||el.innerText||el.value||'').replace(/\s+/g,' ').trim().slice(0,60);
    if(tag==='input'&&el.value)label+=' [сейчас: '+el.value.slice(0,40)+']';
    if(!label&&tag!=='input')continue;
    const id='k'+(++n);map[id]={el,x:p.x,y:p.y,kind};lines.push(`${id} [${kind}] «${label}» — ${where(el)}`);
    if(n>=140)break;
  }
  // страницы сайтов внутри браузера активного окна
  const act=wins.find(w=>w.active);let wn=0;
  if(act)for(const wv of act.el.querySelectorAll('webview')){
    const r=wv.getBoundingClientRect();if(r.width<50||r.height<50||!wv.offsetParent)continue;
    try{
      const res=await Promise.race([wv.executeJavaScript(GUEST_COLLECT),new Promise(r=>setTimeout(()=>r(null),2500))]);if(!res)continue;
      wn++;lines.push(`--- сайт ${wn}: ${res.title} (${res.url.slice(0,90)}) ---`);
      for(const e of res.els){const id='w'+wn+'_'+e.i;map[id]={wv,gi:e.i,x:r.left+e.x,y:r.top+e.y,gx:e.x,gy:e.y,kind:e.kind};lines.push(`${id} [${e.kind}] «${e.label}»`)}
      if(res.text)lines.push('Текст страницы (начало): '+res.text);
    }catch(e){}
  }
  const ws=wins.map(w=>(w.active?'* ':'')+(w.title||APPS[w.app].name)+(w.el.classList.contains('min')?' (свёрнуто)':'')).join('; ');
  return `Окна: ${ws||'нет'}\nЭлементы экрана:\n${lines.join('\n')}`;
}
const GUEST_COLLECT=`(()=>{const out=[];window.__krugEls=[];const els=document.querySelectorAll('a[href],button,input:not([type=hidden]),textarea,select,[role=button],[role=link],[role=tab],[role=option],[role=menuitem],[role=checkbox],[contenteditable=true],[tabindex="0"]');
for(const el of els){const r=el.getBoundingClientRect();if(r.width<4||r.height<4||r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)continue;
const cx=Math.min(Math.max(r.left+r.width/2,1),innerWidth-2),cy=Math.min(Math.max(r.top+r.height/2,1),innerHeight-2);const t=document.elementFromPoint(cx,cy);if(t&&!(t===el||el.contains(t)||t.contains(el)))continue;
let l=(el.getAttribute('aria-label')||el.getAttribute('title')||el.getAttribute('placeholder')||el.innerText||el.value||el.getAttribute('alt')||'').trim().replace(/\\s+/g,' ').slice(0,70);
if(!l){const im=el.querySelector('img');l=im?(im.alt||'картинка'):''}if(!l)continue;
const g=el.tagName.toLowerCase();const k=g==='a'?'ссылка':(g==='input'||g==='textarea'||el.isContentEditable)?'поле ввода':g==='select'?'список':'кнопка';
window.__krugEls.push(el);out.push({i:window.__krugEls.length-1,kind:k,label:l,x:cx,y:cy});if(out.length>=80)break}
return {title:document.title,url:location.href,els:out,text:(document.body&&document.body.innerText||'').replace(/\\s+/g,' ').slice(0,1200)}})()`;

function moveCursor(x,y){cursor.classList.add('show');cursor.style.transform=`translate(${x-3}px,${y-2}px)`;return new Promise(r=>setTimeout(r,520))}
function ripple(x,y){const d=h('div',{class:'kripple',style:`left:${x}px;top:${y}px`});document.body.append(d);setTimeout(()=>d.remove(),600)}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const fire=(el,type,o={})=>el.dispatchEvent(new MouseEvent(type,{bubbles:true,cancelable:true,view:window,clientX:o.x,clientY:o.y,button:0}));

async function act(a){
  const t=a.type;
  if(t==='open_app'){const id=findApp(String(a.name||'').toLowerCase())||Object.keys(APPS).find(k=>APPS[k].name.toLowerCase()===String(a.name).toLowerCase());if(!id)return 'Нет такого приложения: '+a.name;launch(id);return 'Открыто '+APPS[id].name}
  if(t==='open_url'){launch('browser',{url:String(a.url)});return 'Открыт адрес '+a.url}
  if(t==='search'){webSearch(String(a.query));return 'Выполнен поиск'}
  if(t==='wait'){await sleep(Math.min(8,+a.seconds||2)*1000);return 'Подождал'}
  if(t==='key'){const k=String(a.key||'Enter');const el=document.activeElement;
    if(el&&el.tagName==='WEBVIEW'){const map2={Enter:'Return',Escape:'Escape',Tab:'Tab',ArrowDown:'Down',ArrowUp:'Up',ArrowLeft:'Left',ArrowRight:'Right',Backspace:'Backspace',' ':'Space'};const kc=map2[k]||k;el.sendInputEvent({type:'keyDown',keyCode:kc});if(kc==='Return')el.sendInputEvent({type:'char',keyCode:'\r'});el.sendInputEvent({type:'keyUp',keyCode:kc});return 'Нажата '+k}
    (el||document.body).dispatchEvent(new KeyboardEvent('keydown',{key:k,bubbles:true}));return 'Нажата '+k}
  const tgt=map[a.id];if(!tgt&&t!=='scroll')return 'Ошибка: элемента '+a.id+' нет на экране';
  if(t==='scroll'){const dy=a.dir==='up'?-500:500;if(tgt&&tgt.wv){await tgt.wv.executeJavaScript(`window.scrollBy(0,${dy})`);return 'Прокручено'}
    const act=wins.find(w=>w.active);const wv=act&&[...act.el.querySelectorAll('webview')].find(v=>v.offsetParent);if(wv){await wv.executeJavaScript(`window.scrollBy(0,${dy})`);return 'Прокручено'}
    const sc=tgt?tgt.el.closest('.ex-files,.page,.set-main,.klog')||tgt.el:document.querySelector('.win:not(.inactive) .ex-files,.win:not(.inactive) .page');if(sc)sc.scrollBy(0,dy);return 'Прокручено'}
  await moveCursor(tgt.x,tgt.y);ripple(tgt.x,tgt.y);
  if(tgt.wv){
    const wv=tgt.wv;
    if(t==='click'||t==='type'){
      await wv.executeJavaScript(`(()=>{const e=window.__krugEls[${tgt.gi}];if(e)e.scrollIntoView({block:'nearest'});})()`);
      const pos=await wv.executeJavaScript(`(()=>{const e=window.__krugEls[${tgt.gi}];if(!e)return null;const r=e.getBoundingClientRect();return {x:Math.round(r.left+r.width/2),y:Math.round(r.top+r.height/2)}})()`);
      if(!pos)return 'Ошибка: элемент пропал';
      wv.focus();
      wv.sendInputEvent({type:'mouseDown',x:pos.x,y:pos.y,button:'left',clickCount:1});wv.sendInputEvent({type:'mouseUp',x:pos.x,y:pos.y,button:'left',clickCount:1});
      if(t==='click'){if(a.double){wv.sendInputEvent({type:'mouseDown',x:pos.x,y:pos.y,button:'left',clickCount:2});wv.sendInputEvent({type:'mouseUp',x:pos.x,y:pos.y,button:'left',clickCount:2})}return 'Клик выполнен'}
      await sleep(150);
      await wv.executeJavaScript(`(()=>{const e=window.__krugEls[${tgt.gi}];if(!e)return;e.focus();if(e.select)try{e.select()}catch(x){}else if(e.isContentEditable){const r=document.createRange();r.selectNodeContents(e);const s=getSelection();s.removeAllRanges();s.addRange(r)}})()`);
      wv.insertText(String(a.text||''));
      if(a.enter){await sleep(150);wv.sendInputEvent({type:'keyDown',keyCode:'Return'});wv.sendInputEvent({type:'char',keyCode:'\r'});wv.sendInputEvent({type:'keyUp',keyCode:'Return'})}
      return 'Текст введён'+(a.enter?' и нажат Enter':'');
    }
  }
  const el=tgt.el;
  if(t==='click'){
    const dbl=a.double||el.matches('.dicon,.fi,.drive');
    fire(el,'mousedown',tgt);fire(el,'mouseup',tgt);el.click();
    if(dbl)el.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
    if(el.matches('input,textarea'))el.focus();
    return 'Клик выполнен'+(dbl?' (двойной)':'');
  }
  if(t==='type'){
    el.focus();
    if(el.matches('input,textarea')){el.value=String(a.text||'');el.dispatchEvent(new Event('input',{bubbles:true}))}
    let target=document.activeElement||el;
    if(a.enter){await sleep(120);target=document.activeElement||el;target.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}))}
    return 'Текст введён'+(a.enter?' и нажат Enter':'');
  }
  return 'Неизвестное действие';
}

function sysPrompt(){
  const apps=Object.keys(APPS).filter(appAvailable).map(k=>APPS[k].name).join(', ');
  return `Ты — Кружок, весёлый и умный помощник внутри Win 12 (система, похожая на Windows, работает внутри приложения). Ты управляешь этим компьютером: каждый шаг тебе показывают список элементов экрана с id, и ты выбираешь ОДНО действие.
Отвечай ТОЛЬКО JSON-объектом: {"say":"короткая фраза пользователю о том, что делаешь (на языке пользователя)","action":{...}}
Действия:
{"type":"click","id":"k12"} — клик (ярлыки на рабочем столе и файлы открываются двойным кликом: добавь "double":true)
{"type":"type","id":"k3","text":"текст","enter":true} — ввести текст в поле (enter — нажать Enter после)
{"type":"key","key":"Enter|Escape|Tab|ArrowDown|ArrowUp|Backspace"}
{"type":"scroll","dir":"down|up"} — прокрутить страницу активного окна
{"type":"open_app","name":"название приложения"} — приложения: ${apps}
{"type":"open_url","url":"https://..."} — открыть сайт в Браузере
{"type":"search","query":"..."} — поиск в Google
{"type":"wait","seconds":2}
{"type":"done","say":"итог или ответ для пользователя"}
Правила:
- Используй только id из ПОСЛЕДНЕГО списка элементов. Элементы с id вида w1_5 — это кнопки и ссылки на сайте внутри Браузера.
- Чтобы быстрее: открывай сайты через open_url, приложения через open_app, а потом кликай по элементам.
- Если пользователь просто спрашивает что-то (факт, совет, шутка) — сразу ответь через done.
- Проверяй по экрану, получилось ли действие. Если застрял после нескольких попыток — done с объяснением.
- Никогда не вводи пароли, данные карт, не совершай покупки и платежи, не отправляй сообщения от имени пользователя без его прямой просьбы, не удаляй важное — в таких случаях done и попроси сделать самому.
- Будь краток: say — до 12 слов.`;
}
async function runAgent(task){
  busy=true;stopFlag=false;sendBtn.textContent='■';sendBtn.title='Остановить';setState('think');
  const msgs=[{role:'system',content:sysPrompt()},{role:'user',content:'Задача: '+task}];
  let last='';
  try{
    for(let step=1;step<=15;step++){
      if(stopFlag){say('Остановился 👌');break}
      const snap=await snapshot();
      msgs.push({role:'user',content:(last?'Результат прошлого действия: '+last+'\n':'')+'Шаг '+step+'.\n'+snap});
      // старые снимки экрана убираем, чтобы не тратить токены
      for(let i=2;i<msgs.length-1;i++)if(msgs[i].role==='user'&&msgs[i].content.includes('Элементы экрана:'))msgs[i].content=msgs[i].content.split('Окна:')[0]+'(старый снимок экрана опущен)';
      const r=await APP.ai.chat(msgs);
      if(r.error){add('err','ChatGPT: '+r.error);break}
      msgs.push({role:'assistant',content:r.content});
      let j;try{j=JSON.parse(r.content)}catch(e){add('err','Не понял ответ ChatGPT');break}
      const a=j.action||{type:'done',say:j.say};
      if(a.type==='done'){say(a.say||j.say||'Готово!');break}
      if(j.say)add('step','• '+j.say);
      last=await act(a);
      await sleep(a.type==='open_url'||a.type==='search'||a.type==='open_app'?2200:900);
      if(step===15)say('Я сделал много шагов, но, кажется, не закончил. Попробуй уточнить задачу.');
    }
  }catch(e){add('err','Ошибка: '+e.message)}
  busy=false;sendBtn.textContent='➤';sendBtn.title='Отправить';setState('');cursor.classList.remove('show');
}

/* ---------- голос: «Привет, Кружок» (Vosk, офлайн) ---------- */
const voice={ready:false,model:null,rec:null,ctx:null,stream:null,awake:false,timer:null};
const WAKE=/(привет|приве|прив|эй|хей|привіт)?\s*(кружок|кружек|кружка|крушок|кружочек|кружку|кружком|кружак)/;
function loadVosk(){return window.Vosk?Promise.resolve():new Promise((res,rej)=>{const s=document.createElement('script');s.src='node_modules/vosk-browser/dist/vosk.js';s.onload=res;s.onerror=()=>rej(new Error('vosk.js не найден'));document.head.append(s)})}
async function startVoice(){
  if(!APP||!APP.modelUrl||voice.ready)return;
  try{
    status.textContent='Загружаю распознавание голоса…';
    if(APP.micAccess&&!(await APP.micAccess()))throw new Error('нет доступа к микрофону (Системные настройки → Конфиденциальность → Микрофон)');
    await loadVosk();
    voice.model=await Vosk.createModel(APP.modelUrl);
    voice.stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,channelCount:1}});
    voice.ctx=new AudioContext();
    voice.rec=new voice.model.KaldiRecognizer(voice.ctx.sampleRate);
    voice.rec.on('result',m=>onSpeech(m.result.text,true));
    voice.rec.on('partialresult',m=>onSpeech(m.result.partial,false));
    const src=voice.ctx.createMediaStreamSource(voice.stream);
    const proc=voice.ctx.createScriptProcessor(4096,1,1);
    proc.onaudioprocess=e=>{if(speaking)return;try{voice.rec.acceptWaveform(e.inputBuffer)}catch(x){}};
    src.connect(proc);proc.connect(voice.ctx.destination);voice.proc=proc;
    voice.ready=true;btn.classList.add('listening');setState('');
  }catch(e){voice.ready=false;status.textContent='Голос недоступен: '+e.message;console.warn('Кружок голос:',e)}
}
function stopVoice(){try{voice.proc&&voice.proc.disconnect();voice.stream&&voice.stream.getTracks().forEach(t=>t.stop());voice.ctx&&voice.ctx.close();voice.rec&&voice.rec.remove&&voice.rec.remove()}catch(e){}voice.ready=false;voice.rec=null;btn.classList.remove('listening');setState('')}
function wakeUp(){voice.awake=true;open();setState('listen');beep();clearTimeout(voice.timer);voice.timer=setTimeout(()=>{voice.awake=false;setState('')},9000)}
function beep(){try{const c=voice.ctx,o=c.createOscillator(),g=c.createGain();o.frequency.setValueAtTime(660,c.currentTime);o.frequency.linearRampToValueAtTime(990,c.currentTime+.12);g.gain.setValueAtTime(.12,c.currentTime);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.25);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.26)}catch(e){}}
function onSpeech(text,final){
  if(!text)return;const t=text.toLowerCase().replace(/ё/g,'е').trim();
  if(!voice.awake){
    if(WAKE.test(t)){wakeUp();if(final){const rest=t.replace(WAKE,'').trim();if(rest.split(' ').length>=1&&rest.length>2)finishVoice(rest)}}
    return;
  }
  const cmd=t.replace(WAKE,'').trim();
  if(!final){if(cmd)input.value=cmd;return}
  if(cmd.length>1)finishVoice(cmd);
}
function finishVoice(cmd){clearTimeout(voice.timer);voice.awake=false;setState('');input.value='';submit(cmd)}
micBtn.onclick=()=>{if(!APP){say('Голос работает в программе Win 12.',false);return}if(!voice.ready){S.krug.voice=true;voiceChk.checked=true;save();startVoice().then(()=>voice.ready&&wakeUp())}else if(voice.awake){voice.awake=false;setState('')}else wakeUp()};


if(APP)setTimeout(()=>{if(S.krug.voice)startVoice()},2500);
refreshKey();
window.Krug={open,close,submit,debug:{snapshot,act,local,findApp,onSpeech}};
})();
