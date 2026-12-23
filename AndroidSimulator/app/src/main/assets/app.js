const clock=document.getElementById('clock');
const date=document.getElementById('date');
const dialog=document.getElementById('dialog');
const title=document.getElementById('dialog-title');
const text=document.getElementById('dialog-text');
function updateClock(){const now=new Date();clock.textContent=now.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});date.textContent=now.toLocaleDateString([],{weekday:'long',month:'long',day:'numeric'});}
updateClock();setInterval(updateClock,15000);
function openApp(name){
 title.textContent=name;
 const descriptions={
  'Phone':'Simulated phone app. No calls or SIM access are performed.',
  'Messages':'Your simulated message centre will appear here in a future build.',
  'Calendar':'A calendar app is planned for a future build.',
  'Settings':'FoxRevival settings and stylus preferences are planned for a future build.',
  'DFO Manager':'The DFO package installer and app library are planned. This preview does not install packages yet.',
  'About':'FoxRevival 0.1 Alpha. A Windows Mobile-inspired interface simulator for Android. It does not emulate or flash phone firmware.',
  'Start menu':'Welcome to FoxRevival.'
 };
 text.textContent=descriptions[name]||'This app is not implemented in the preview yet.';
 dialog.classList.remove('hidden');
}
document.querySelectorAll('.app').forEach(button=>button.addEventListener('click',()=>openApp(button.dataset.app)));
document.getElementById('start').addEventListener('click',()=>openApp('Start menu'));
document.getElementById('close').addEventListener('click',()=>dialog.classList.add('hidden'));
dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.classList.add('hidden');});
