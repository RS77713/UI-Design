import { getHelp } from '/shared/help.js';
const dialog=document.querySelector('#help-dialog');
let opener;
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-help]');
  if(!button||!dialog)return;
  const item=getHelp(button.dataset.help);
  if(!item)return;
  opener=button;
  document.querySelector('#help-title').textContent=item.title;
  document.querySelector('#help-body').textContent=item.body;
  dialog.showModal();
});
dialog?.addEventListener('close',()=>opener?.focus({preventScroll:true}));
