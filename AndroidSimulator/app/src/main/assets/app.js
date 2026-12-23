(() => {
'use strict';
const $ = id => document.getElementById(id);
const safe = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const apps = ['Phone','Messages','Calendar','Contacts','Settings','DraftStore','FoxShare','DFO Manager','DFO Maker'];
let setupPage=0, notifications=[{title:'Welcome to FoxRevival',detail:'Your virtual phone is ready.'}], launchTimer=null, currentApp='';
function updateClock(){
 const now=new Date(),time=now.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}),date=now.toLocaleDateString([],{weekday:'long',year:'numeric',month:'long',day:'numeric'});
 $('clock').textContent=time;$('big-clock').textContent=time;$('lock-time').textContent=time;$('date').textContent=date;$('lock-date').textContent=date;
}
updateClock();setInterval(updateClock,15000);
const home=$('home-content'),page=$('app-page'),content=$('app-content');
function setPage(name,html){
 currentApp=name;home.classList.add('hidden');document.querySelector('.today').classList.add('hidden');page.classList.remove('hidden');
 $('app-page-title').textContent=name;content.innerHTML=html;
 $('softkey').textContent='Back';
}
function goHome(){currentApp='';page.classList.add('hidden');document.querySelector('.today').classList.remove('hidden');home.classList.remove('hidden');$('softkey').textContent='DFO Manager';}
function button(label,action,id){return '<button class="action" id="'+id+'">'+label+'</button>';}
function bind(id,fn){const el=$(id);if(el)el.addEventListener('click',fn);}
function launchApp(name){
 $('splash-app').textContent='Starting '+name+'…';
 $('splash').classList.remove('hidden');
 clearTimeout(launchTimer);
 launchTimer=setTimeout(()=>{
  $('splash').classList.add('hidden');
  if(name==='Phone') phoneApp();
  else if(name==='Messages') messagesApp();
  else if(name==='Calendar') calendarApp();
  else if(name==='Contacts') contactsApp();
  else if(name==='Settings') settingsApp();
  else if(name==='DraftStore') draftStore();
  else if(name==='FoxShare') foxShare();
  else if(name==='DFO Manager') dfoManager();
  else if(name==='DFO Maker') dfoMaker();
 },320);
}
function phoneApp(){
 setPage('Phone','<div class="dial-display" id="dial-display">&nbsp;</div><div class="dial-grid">'+['1','2','3','4','5','6','7','8','9','*','0','#'].map(n=>'<button data-digit="'+n+'">'+n+'</button>').join('')+'</div><button class="action" id="clear-number">Clear</button><p class="hint">Phone UI preview. Calling and SIM access are not connected in this simulator.</p>');
 content.querySelectorAll('[data-digit]').forEach(b=>b.addEventListener('click',()=>{$('dial-display').textContent=($('dial-display').textContent.trim()+b.dataset.digit).slice(0,24);}));
 bind('clear-number',()=>{$('dial-display').textContent='';});
}
function messagesApp(){
 setPage('Messaging','<h2>Messages</h2><p>Your conversations will appear here.</p><div class="store-card"><b>No conversations</b><p>SMS integration is not enabled in this simulator.</p></div><button class="action" id="new-message">＋ New message</button>');
 bind('new-message',()=>{content.innerHTML='<h2>New message</h2><label>To</label><input class="text-field" placeholder="Phone number"><label>Message</label><textarea class="text-field" placeholder="Write a message"></textarea><p class="hint">Sending SMS is not available in the simulator.</p><button class="action" id="msg-back">Back to messages</button>';bind('msg-back',messagesApp);});
}
function calendarApp(){
 const d=new Date(),first=new Date(d.getFullYear(),d.getMonth(),1).getDay(),days=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();
 let cells='';for(let i=0;i<first;i++)cells+='<span></span>';for(let i=1;i<=days;i++)cells+='<span class="'+(i===d.getDate()?'today-cell':'')+'">'+i+'</span>';
 setPage('Calendar','<h2>'+d.toLocaleDateString([],{month:'long',year:'numeric'})+'</h2><div class="calendar-grid">'+['S','M','T','W','T','F','S'].map(x=>'<span><b>'+x+'</b></span>').join('')+cells+'</div><p class="hint">Today is highlighted. Event syncing is not yet available.</p>');
}
function contactsApp(){
 setPage('Contacts','<h2>Contacts</h2><p>Your contacts list is empty.</p><p class="hint">This simulator does not read your Android contacts.</p><button class="action" id="add-contact">＋ Add local contact</button><div id="contact-form"></div>');
 bind('add-contact',()=>{$('contact-form').innerHTML='<label>Name</label><input id="contact-name" class="text-field" placeholder="Contact name"><label>Phone</label><input id="contact-phone" class="text-field" placeholder="Phone number"><button class="action" id="save-contact">Save contact</button>';bind('save-contact',()=>{const n=$('contact-name').value.trim(),p=$('contact-phone').value.trim();if(n){const row=document.createElement('div');row.className='app-list-item';row.textContent=n+' · '+p;$('contact-form').replaceChildren(row);}});});
}
function settingsApp(){
 setPage('Settings','<div class="settings-row">Device name<input id="device-name" class="text-field" value="'+safe(localStorage.getItem('foxDeviceName')||'FoxRevival')+'"></div><button class="action" id="save-settings">Save settings</button><button class="action" id="lock-now">Lock device</button><button class="action" id="restart-setup">Run setup again</button>');
 bind('save-settings',()=>{localStorage.setItem('foxDeviceName',$('device-name').value.trim()||'FoxRevival');addNotification('Settings saved','Device name updated.');});
 bind('lock-now',lockDevice);
 bind('restart-setup',()=>{localStorage.removeItem('foxSetupComplete');startSetup();});
}
function draftStore(){
 setPage('DraftStore','<h2>DFO downloads</h2><p>Download app packages using a direct HTTPS link.</p><label>Package URL</label><input id="dfo-url" class="text-field" type="url" placeholder="https://example.com/app.dfo"><button class="action" id="download-dfo">↓ Download package</button><p id="store-status" class="hint">After downloading, install it from DFO Manager.</p>');
 bind('download-dfo',()=>{const url=$('dfo-url').value.trim();if(!/^https:\/\//i.test(url)||!/\.dfo(?:$|[?#])/i.test(url)){$('store-status').textContent='Enter a direct HTTPS link ending in .dfo.';return;}if(window.FoxRevival)window.FoxRevival.downloadDfo(url);});
}
function foxShare(){
 setPage('FoxShare','<h2>Share files and apps</h2><p>Choose a file or DFO app, then select an Android sharing destination.</p><button class="action" id="share-file">⇧ Share a file</button><button class="action" id="share-app">▣ Share a DFO app</button><p class="hint">Uses Android sharing services available on this device.</p>');
 bind('share-file',()=>window.FoxRevival&&window.FoxRevival.shareFile());bind('share-app',()=>window.FoxRevival&&window.FoxRevival.shareDfo());
}
function dfoManager(){
 setPage('DFO Manager','<h2>Installed applications</h2><button class="action" id="install-dfo">＋ Install .dfo package</button><div id="dfo-list"></div><p class="hint">DFO apps are HTML, CSS and JavaScript bundles running inside FoxRevival.</p>');
 bind('install-dfo',()=>window.FoxRevival&&window.FoxRevival.openDfoPicker());renderInstalled();
}
function dfoMaker(){
 setPage('DFO Maker','<h2>Create a DFO application</h2><p>Build a simple app package on your phone. The result is a .dfo file you can save or share.</p><label>App name</label><input id="maker-name" class="text-field" maxlength="40" value="My Fox App"><label>App ID (letters, numbers, . _ -)</label><input id="maker-id" class="text-field" maxlength="80" value="my-fox-app"><label>Version</label><input id="maker-version" class="text-field" value="1.0.0"><label>App HTML</label><textarea id="maker-html" class="text-field"><h1>Hello from FoxRevival!</h1><p>My first DFO application.</p></textarea><label>CSS (optional)</label><textarea id="maker-css" class="text-field">body{font-family:Arial;padding:20px;background:#eaf3fa;color:#18344c}h1{color:#1676a8}</textarea><label>JavaScript (optional)</label><textarea id="maker-js" class="text-field">console.log('Hello DFO');</textarea><button class="action" id="build-dfo">Create and save .dfo</button><p id="maker-status" class="hint">Your app files are packaged locally. No account or server required.</p>');
 bind('build-dfo',()=>{
  const data={name:$('maker-name').value.trim(),id:$('maker-id').value.trim(),version:$('maker-version').value.trim(),html:$('maker-html').value,css:$('maker-css').value,js:$('maker-js').value};
  if(!data.name||!/^[a-zA-Z0-9._-]{1,80}$/.test(data.id)||!data.version){$('maker-status').textContent='Enter an app name, valid ID and version.';return;}
  if(!window.FoxRevival||typeof window.FoxRevival.createDfo!=='function'){$('maker-status').textContent='DFO Maker needs the updated Android build.';return;}
  $('maker-status').textContent='Preparing '+data.name+'.dfo…';window.FoxRevival.createDfo(JSON.stringify(data));
 });
}
function startMenu(){
 setPage('Start','<h2>Applications</h2><div class="tiles">'+apps.map(n=>'<button class="tile" data-start="'+safe(n)+'"><span>◈</span>'+safe(n)+'</button>').join('')+'</div><button class="action" id="start-notifications">Notifications</button><button class="action" id="start-lock">Lock device</button>');
 content.querySelectorAll('[data-start]').forEach(b=>b.addEventListener('click',()=>launchApp(b.dataset.start)));
 bind('start-notifications',showNotifications);bind('start-lock',lockDevice);
}
function showNotifications(){
 setPage('Notifications',notifications.length?notifications.map(n=>'<div class="notification-item"><b>'+safe(n.title)+'</b><span>'+safe(n.detail)+'</span></div>').join(''):'<p>No notifications.</p>');
 content.innerHTML+='<button class="action" id="clear-notifications">Clear notifications</button>';bind('clear-notifications',()=>{notifications=[];updateBadge();showNotifications();});
}
function addNotification(title,detail){notifications.unshift({title,detail});notifications=notifications.slice(0,30);updateBadge();}
function updateBadge(){const b=$('notification-count');b.textContent=String(notifications.length);b.classList.toggle('hidden',!notifications.length);}
$('notification-button').addEventListener('click',showNotifications);
$('start').addEventListener('click',startMenu);
$('softkey').addEventListener('click',()=>{if(currentApp)goHome();else dfoManager();});
document.addEventListener('click',e=>{const t=e.target.closest('[data-app]');if(t)launchApp(t.getAttribute('data-app'));});
function getInstalled(){try{return window.FoxRevival?JSON.parse(window.FoxRevival.listDfo()):[];}catch(e){return [];}}
function renderInstalled(){
 const host=$('dfo-list')||$('installed');if(!host)return;const list=getInstalled();
 if(!list.length){host.innerHTML='<p class="hint">No DFO apps installed yet.</p>';return;}
 host.innerHTML='';list.forEach(app=>{const row=document.createElement('div');row.className='app-list-item';const label=document.createElement('span');label.textContent=app.name+' · '+app.version;const launch=document.createElement('button');launch.className='action';launch.textContent='Open';launch.addEventListener('click',()=>window.FoxRevival&&window.FoxRevival.launchDfo(app.id));const remove=document.createElement('button');remove.className='action';remove.textContent='Remove';remove.addEventListener('click',()=>window.FoxRevival&&window.FoxRevival.removeDfo(app.id));row.append(label,launch,remove);host.appendChild(row);});
}
window.onDfoInstalled=()=>{renderInstalled();addNotification('DFO installed','Application installed successfully.');dfoManager();};
window.onDfoError=message=>{const target=$('maker-status')||$('store-status');if(target)target.textContent=String(message);else{setPage('FoxRevival', '<p>'+safe(message)+'</p>');}};
window.onDfoRemoved=()=>{renderInstalled();};
window.onDfoDownloadQueued=()=>{const s=$('store-status');if(s)s.textContent='Download added. Check Downloads, then install it in DFO Manager.';};
window.onDfoCreated=filename=>{const s=$('maker-status');if(s)s.textContent='Created '+filename+'. Choose a location in Android’s save dialog.';addNotification('DFO package created',filename+' is ready to save.');};
window.onShareReady=()=>addNotification('Sharing','Choose a destination in the Android share panel.');
function startSetup(){setupPage=0;$('setup-screen').classList.remove('hidden');renderSetup();}
function renderSetup(){
 const pages=[
 {title:'Welcome',desc:'FoxRevival brings a Windows Mobile-inspired interface to Android.',html:'<p>This is a simulator, not replacement firmware.</p>'},
 {title:'Name your device',desc:'Choose a name for your virtual phone.',html:'<label for="setup-name">Device name</label><input id="setup-name" type="text" maxlength="24" value="'+safe(localStorage.getItem('foxDeviceName')||'Foxy Phone')+'">'},
 {title:'All set!',desc:'Your virtual device is ready.',html:'<p>Tap Finish to start using FoxRevival.</p>'}];
 const p=pages[setupPage];$('setup-title').textContent=p.title;$('setup-description').textContent=p.desc;$('setup-content').innerHTML=p.html;$('setup-back').style.visibility=setupPage===0?'hidden':'visible';$('setup-next').textContent=setupPage===2?'Finish':'Next';$('setup-step').textContent='Step '+(setupPage+1)+' of 3';
}
$('setup-back').addEventListener('click',()=>{if(setupPage>0){setupPage--;renderSetup();}});
$('setup-next').addEventListener('click',()=>{if(setupPage===1)localStorage.setItem('foxDeviceName',$('setup-name').value.trim()||'Foxy Phone');if(setupPage<2){setupPage++;renderSetup();return;}localStorage.setItem('foxSetupComplete','yes');$('setup-screen').classList.add('hidden');$('welcome-text').textContent='Welcome, '+(localStorage.getItem('foxDeviceName')||'Foxy Phone')+'.';addNotification('Setup complete','FoxRevival is ready.');});
function lockDevice(){$('lock-screen').classList.remove('hidden');$('unlock-slider').value='0';}
$('unlock-slider').addEventListener('input',()=>{if(Number($('unlock-slider').value)>=92){$('lock-screen').classList.add('hidden');$('unlock-slider').value='0';}});
if(localStorage.getItem('foxSetupComplete')!=='yes')startSetup();
updateBadge();renderInstalled();
})();