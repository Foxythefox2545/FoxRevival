(() => {
'use strict';
const $ = id => document.getElementById(id);
const safe = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const apps = ['Phone','Messages','Calendar','Contacts','Settings','DraftStore','FoxShare','DFO Manager'];
let setupPage = 0;
let notificationItems = [
  {title:'Welcome to FoxRevival',detail:'Your virtual Windows Mobile-style phone is ready.'},
  {title:'DFO apps',detail:'Install .dfo packages using DFO Manager.'}
];
let notificationCount = notificationItems.length;
let launchTimer = null;

function updateClock(){
  const now = new Date();
  const time = now.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
  $('clock').textContent = time;
  $('big-clock').textContent = time;
  $('lock-time').textContent = time;
  const date = now.toLocaleDateString([], {weekday:'long',year:'numeric',month:'long',day:'numeric'});
  $('date').textContent = date;
  $('lock-date').textContent = date;
}
updateClock();
setInterval(updateClock,15000);

const overlay = $('overlay');
const body = $('window-body');
function show(name, html){
  $('window-title').textContent = name;
  body.innerHTML = html;
  overlay.classList.remove('hidden');
}
function close(){overlay.classList.add('hidden');}
$('close').addEventListener('click',close);
overlay.addEventListener('click',e=>{if(e.target===overlay)close();});

function openWindow(name, html){show(name,html);}
function dfoManager(){
  openWindow('DFO Application Manager',
    '<p>Install FoxRevival applications packaged as <b>.dfo</b> files.</p>'+
    '<button class="action" id="install-dfo">＋ Install a .dfo package</button>'+
    '<p class="hint">DFO files are app bundles, not Android APKs. Only install packages from sources you trust.</p>'+
    '<div id="dfo-status" class="hint"></div>');
  $('install-dfo').addEventListener('click',()=>{
    if(window.FoxRevival && typeof window.FoxRevival.openDfoPicker==='function') window.FoxRevival.openDfoPicker();
    else $('dfo-status').textContent='The Android file picker is unavailable in this build.';
  });
}
function draftStore(){
  openWindow('DraftStore',
    '<p>Download a FoxRevival app package from a direct HTTPS link, then install it with DFO Manager.</p>'+
    '<div class="store-card"><b>DFO package downloads</b><p>Supports .dfo packages · HTTPS only</p></div>'+
    '<label for="dfo-url">Direct .dfo download URL</label><input id="dfo-url" class="text-field" type="url" placeholder="https://example.com/app.dfo">'+
    '<button class="action" id="download-dfo">↓ Download DFO package</button>'+
    '<div id="store-status" class="hint"></div>');
  $('download-dfo').addEventListener('click',()=>{
    const url=$('dfo-url').value.trim();
    if(!/^https:\/\//i.test(url)||!/\.dfo(?:$|[?#])/i.test(url)){
      $('store-status').textContent='Enter a direct HTTPS link ending in .dfo.';return;
    }
    if(window.FoxRevival && typeof window.FoxRevival.downloadDfo==='function'){
      window.FoxRevival.downloadDfo(url);
      $('store-status').textContent='Download requested. Check your Downloads folder.';
    }else $('store-status').textContent='Download service is unavailable in this build.';
  });
}
function foxShare(){
  openWindow('FoxShare',
    '<p>Share files and .dfo app packages using Android sharing services.</p>'+
    '<button class="action" id="share-file">⇧ Share a file</button>'+
    '<button class="action" id="share-app">▣ Share a DFO app</button>'+
    '<p class="hint">Android will show compatible sharing apps and services.</p><div id="share-status" class="hint"></div>');
  $('share-file').addEventListener('click',()=>shareNative('shareFile','file'));
  $('share-app').addEventListener('click',()=>shareNative('shareDfo','DFO app'));
}
function shareNative(method,label){
  if(window.FoxRevival && typeof window.FoxRevival[method]==='function') window.FoxRevival[method]();
  else $('share-status').textContent='Android sharing is unavailable in this build.';
}
function settings(){
  openWindow('Settings',
    '<p>Personalise your FoxRevival virtual device.</p>'+
    '<label for="device-name">Device name</label><input id="device-name" class="text-field" type="text" value="'+safe(localStorage.getItem('foxDeviceName')||'FoxRevival')+'">'+
    '<button class="action" id="save-settings">Save settings</button>'+
    '<button class="action" id="lock-now">Lock device</button>'+
    '<button class="action" id="restart-setup">Run setup again</button>');
  $('save-settings').addEventListener('click',()=>{
    localStorage.setItem('foxDeviceName',$('device-name').value.trim()||'FoxRevival');
    $('welcome-text').textContent='Welcome, '+(localStorage.getItem('foxDeviceName'))+'.';
    addNotification('Settings saved','Your device name has been updated.');
    show('Settings','<p>Settings saved.</p><button class="action" id="settings-ok">OK</button>');
    $('settings-ok').addEventListener('click',close);
  });
  $('lock-now').addEventListener('click',()=>{close();lockDevice();});
  $('restart-setup').addEventListener('click',()=>{close();localStorage.removeItem('foxSetupComplete');startSetup();});
}
function simpleApp(name){
  const copy={
    Phone:'This is the Phone app concept screen. Calling and SIM access are not implemented.',
    Messages:'This is the Messaging app concept screen. SMS access and sending are not implemented.',
    Calendar:'Your calendar view will be developed in a later release.',
    Contacts:'Contact storage and Android contacts integration are not implemented yet.'
  };
  openWindow(name,'<p>'+safe(copy[name]||'FoxRevival app')+'</p><button class="action" id="app-done">Close</button>');
  $('app-done').addEventListener('click',close);
}
function launchApp(name){
  if(!apps.includes(name)) return;
  $('splash-app').textContent='Starting '+name+'...';
  $('splash').classList.remove('hidden');
  clearTimeout(launchTimer);
  launchTimer=setTimeout(()=>{
    $('splash').classList.add('hidden');
    if(name==='DFO Manager') dfoManager();
    else if(name==='DraftStore') draftStore();
    else if(name==='FoxShare') foxShare();
    else if(name==='Settings') settings();
    else simpleApp(name);
  },520);
}

function startMenu(){
  show('Start menu','<div class="start-grid">'+apps.map(n=>'<button class="action" data-start="'+safe(n)+'">'+safe(n)+'</button>').join('')+'<button class="action" data-start="Notifications">Notifications</button><button class="action" data-start="Lock device">Lock device</button></div>');
}
function showNotifications(){
  const rows=notificationItems.length?notificationItems.map(n=>'<div class="notification-item"><b>'+safe(n.title)+'</b><span>'+safe(n.detail)+'</span></div>').join(''):'<p>No new notifications.</p>';
  show('Notifications',rows+'<button class="action" id="clear-notifications">Clear notifications</button>');
  $('clear-notifications').addEventListener('click',()=>{
    notificationItems=[];notificationCount=0;updateNotificationBadge();showNotifications();
  });
}
function addNotification(title,detail){
  notificationItems.unshift({title,detail});notificationCount=Math.min(notificationCount+1,99);updateNotificationBadge();
}
function updateNotificationBadge(){
  $('notification-count').textContent=String(notificationCount);
  $('notification-count').classList.toggle('hidden',notificationCount===0);
}
$('notification-button').addEventListener('click',showNotifications);
$('start').addEventListener('click',startMenu);
$('softkey').addEventListener('click',()=>launchApp('DFO Manager'));
document.addEventListener('click',e=>{
  const tile=e.target.closest('[data-app]');
  if(tile){launchApp(tile.getAttribute('data-app'));return;}
  const start=e.target.closest('[data-start]');
  if(start){
    const name=start.getAttribute('data-start');
    if(name==='Notifications') showNotifications();
    else if(name==='Lock device'){close();lockDevice();}
    else launchApp(name);
  }
});

function getInstalled(){
  try{return window.FoxRevival&&typeof window.FoxRevival.listDfo==='function'?JSON.parse(window.FoxRevival.listDfo()):[];}
  catch(e){return [];}
}
function renderInstalled(list){
  const host=$('installed');if(!host)return;
  if(!list||!list.length){host.innerHTML='<span class="empty">No DFO apps installed yet.</span>';return;}
  host.innerHTML='';
  list.forEach(app=>{
    const button=document.createElement('button');
    button.textContent='▣  '+app.name+'  ·  '+app.version;
    button.addEventListener('click',()=>{
      show(app.name,'<p>DFO application installed.</p><button class="action" id="launch-dfo">Launch app</button><button class="action" id="remove-dfo">Remove app</button>');
      $('launch-dfo').addEventListener('click',()=>{
        if(window.FoxRevival&&typeof window.FoxRevival.launchDfo==='function') window.FoxRevival.launchDfo(app.id);
      });
      $('remove-dfo').addEventListener('click',()=>{
        if(window.FoxRevival&&typeof window.FoxRevival.removeDfo==='function') window.FoxRevival.removeDfo(app.id);
      });
    });
    host.appendChild(button);
  });
}
window.onDfoInstalled=()=>{renderInstalled(getInstalled());addNotification('DFO installed','Your application was installed successfully.');show('DFO Manager','<p>Package installed successfully.</p>');};
window.onDfoError=message=>show('FoxRevival error','<p>'+safe(message)+'</p><button class="action" id="error-close">OK</button>');
window.onDfoRemoved=()=>{renderInstalled(getInstalled());show('DFO Manager','<p>App removed.</p>');};
window.onDfoDownloadQueued=()=>{const s=$('store-status');if(s)s.textContent='Download added. Find it in Downloads, then install it with DFO Manager.';};
window.onShareReady=()=>{const s=$('share-status');if(s)s.textContent='Choose a destination in the Android share panel.';};
window.addEventListener('error',e=>{try{show('FoxRevival script error','<p>'+safe(e.message)+'</p>');}catch(_){}});
renderInstalled(getInstalled());
updateNotificationBadge();

function startSetup(){
  setupPage=0;$('setup-screen').classList.remove('hidden');renderSetup();
}
function renderSetup(){
  const pages=[
    {title:'Welcome',desc:'FoxRevival brings a Windows Mobile-inspired interface to your Android device.',html:'<p>This is a simulator, not a replacement for Android or your phone firmware.</p>'},
    {title:'Name your device',desc:'Choose a name for your virtual phone.',html:'<label for="setup-name">Device name</label><input id="setup-name" type="text" maxlength="24" value="'+safe(localStorage.getItem('foxDeviceName')||'Foxy Phone')+'">'},
    {title:'All set!',desc:'Your virtual device is ready.',html:'<p>Tap Finish to open the FoxRevival home screen. You can lock it and slide to unlock at any time.</p>'}
  ];
  const p=pages[setupPage];$('setup-title').textContent=p.title;$('setup-description').textContent=p.desc;$('setup-content').innerHTML=p.html;
  $('setup-back').style.visibility=setupPage===0?'hidden':'visible';
  $('setup-next').textContent=setupPage===2?'Finish':'Next';$('setup-step').textContent='Step '+(setupPage+1)+' of 3';
}
$('setup-back').addEventListener('click',()=>{if(setupPage>0){setupPage--;renderSetup();}});
$('setup-next').addEventListener('click',()=>{
  if(setupPage===1){const name=$('setup-name').value.trim();localStorage.setItem('foxDeviceName',name||'Foxy Phone');}
  if(setupPage<2){setupPage++;renderSetup();return;}
  localStorage.setItem('foxSetupComplete','yes');
  $('setup-screen').classList.add('hidden');
  $('welcome-text').textContent='Welcome, '+(localStorage.getItem('foxDeviceName')||'Foxy Phone')+'.';
  addNotification('Setup complete','Your FoxRevival device is ready to use.');
});
function lockDevice(){
  $('unlock-slider').value='0';$('lock-screen').classList.remove('hidden');
}
$('unlock-slider').addEventListener('input',()=>{
  if(Number($('unlock-slider').value)>=92){
    $('lock-screen').classList.add('hidden');$('unlock-slider').value='0';
  }
});
if(localStorage.getItem('foxSetupComplete')!=='yes') startSetup();
})();