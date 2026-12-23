const $=id=>document.getElementById(id);
function tick(){const d=new Date(),t=d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});$('clock').textContent=t;$('big-clock').textContent=t;$('date').textContent=d.toLocaleDateString([],{weekday:'long',year:'numeric',month:'long',day:'numeric'});}
tick();setInterval(tick,15000);
const overlay=$('overlay'),body=$('window-body');
function show(name,html){$('window-title').textContent=name;body.innerHTML=html;overlay.classList.remove('hidden');}
function close(){overlay.classList.add('hidden');}
$('close').addEventListener('click',close);overlay.addEventListener('click',e=>{if(e.target===overlay)close();});
const descriptions={Phone:'Phone is a visual simulation only. It does not place calls or access your SIM.',Messages:'The messaging interface is planned. No SMS messages are read or sent.',Calendar:'Your calendar app will be added in a later release.',Contacts:'Contacts are not accessed by this simulator.',Settings:'FoxRevival settings and stylus-friendly controls are coming soon.',About:'FoxRevival 0.2 Alpha — a Windows Mobile-inspired Android simulator. It does not replace or flash your phone firmware.'};
function openApp(name){if(name==='DFO Manager'){show('DFO Application Manager','<p>Install FoxRevival apps packaged as <b>.dfo</b> files.</p><button class="action" id="install-dfo">＋ Install a .dfo package</button><p class="hint">DFO files are app bundles, not Android APKs. Only install packages from sources you trust.</p><div id="dfo-status" class="hint"></div>');$('install-dfo').onclick=()=>{if(window.FoxRevival&&FoxRevival.openDfoPicker)FoxRevival.openDfoPicker();else $('dfo-status').textContent='DFO installer bridge is unavailable in this build.';};return;}show(name,'<p>'+descriptions[name]+'</p><button class="action" id="ok">OK</button>');$('ok').onclick=close;}
document.querySelectorAll('.tile').forEach(b=>b.addEventListener('click',()=>openApp(b.dataset.app)));
$('softkey').onclick=()=>openApp('DFO Manager');
$('start').onclick=()=>{show('Start menu','<div class="start-grid">'+['Phone','Messages','Calendar','Contacts','Settings','DFO Manager','About'].map(n=>'<button class="action" data-start="'+n+'">'+n+'</button>').join('')+'</div>');};
body.addEventListener('click',e=>{const b=e.target.closest('[data-start]');if(b)openApp(b.dataset.start);});
function getInstalled(){try{return JSON.parse(window.FoxRevival.listDfo());}catch(e){return [];}}
function renderInstalled(apps){const host=$('installed');if(!apps||!apps.length){host.innerHTML='<span class="empty">No DFO apps installed yet.</span>';return;}host.innerHTML='';apps.forEach(app=>{const b=document.createElement('button');b.textContent='▣  '+app.name+'  ·  '+app.version;b.onclick=()=>{show(app.name,'<p>DFO application installed.</p><button class="action" id="launch-dfo">Launch app</button><button class="action" id="remove-dfo">Remove app</button>');$('launch-dfo').onclick=()=>window.FoxRevival.launchDfo(app.id);$('remove-dfo').onclick=()=>window.FoxRevival.removeDfo(app.id);};host.appendChild(b);});}
window.onDfoInstalled=()=>{if(window.FoxRevival)renderInstalled(getInstalled());show('DFO Manager','<p>Package installed successfully.</p>');};
window.onDfoError=message=>show('DFO install failed','<p>'+String(message).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</p>');
window.onDfoRemoved=()=>{renderInstalled(window.FoxRevival.listDfo());show('DFO Manager','<p>App removed.</p>');};
if(window.FoxRevival)renderInstalled(window.FoxRevival.listDfo());