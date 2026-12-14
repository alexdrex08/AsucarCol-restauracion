/* Anchored suggestions in the browser top layer; fall back to local raised card. */
(()=>{
 'use strict';
 let current=null;
 function position(){if(!current)return;const {menu,anchor}=current;if(!anchor.isConnected||!menu.isConnected){hide(menu);return;}const r=(anchor.closest('.input-group')||anchor).getBoundingClientRect(),w=document.documentElement.clientWidth,h=window.innerHeight;if(r.width<=0||r.height<=0||r.bottom<=0||r.top>=h){hide(menu);return;}const below=Math.max(0,h-r.bottom-8),above=Math.max(0,r.top-8),up=below<120&&above>below;const cap=Math.min(250,up?above:below);if(cap<24){hide(menu);return;}const width=Math.max(1,Math.min(r.width,w-16));menu.style.setProperty('--ag-list-x',Math.max(8,Math.min(r.left,w-width-8))+'px');menu.style.setProperty('--ag-list-w',width+'px');menu.style.setProperty('--ag-list-h',cap+'px');const actual=Math.min(cap,menu.scrollHeight||cap);menu.style.setProperty('--ag-list-y',(up?Math.max(8,r.top-actual):r.bottom)+'px');}
 function hide(menu){if(!menu)return;if(typeof menu.hidePopover==='function'&&menu.matches(':popover-open'))menu.hidePopover();menu.style.display='none';if(current?.menu===menu){current.anchor.setAttribute('aria-expanded','false');current=null;}}
 function show(menu,anchor){if(!menu||!anchor)return;if(current&&current.menu!==menu)hide(current.menu);current={menu,anchor};menu.dataset.agSuggestions='';menu.style.display='block';anchor.setAttribute('aria-expanded','true');if(typeof menu.showPopover==='function'){menu.setAttribute('popover','manual');position();if(current&& !menu.matches(':popover-open'))try{menu.showPopover();}catch(e){menu.removeAttribute('popover');}position();}}
 window.addEventListener('resize',position,{passive:true});document.addEventListener('scroll',position,true);document.addEventListener('keydown',e=>{
  if(!current)return;const {menu,anchor}=current;
  if(e.key==='Escape'&&(e.target===anchor||menu.contains(e.target))){hide(menu);anchor.focus();e.preventDefault();e.stopPropagation();return;}
  if(!['ArrowDown','ArrowUp'].includes(e.key)||!(e.target===anchor||menu.contains(e.target)))return;
  const buttons=[...menu.querySelectorAll('button:not(:disabled)')];if(!buttons.length)return;
  const i=buttons.indexOf(document.activeElement),next=i<0?(e.key==='ArrowDown'?0:buttons.length-1):(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
  buttons[next].focus();e.preventDefault();
 });
 window.AuroraSuggestions=Object.freeze({show,hide});
})();
