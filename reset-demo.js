// Only reset prototype business data on this origin. Keep reviews, identity and language.
const demoKey = key => /^(?:bba1(?:14|15|17)-|bba-s7-|bba-progress-grid-|academic-(?:years|views)-|s5-centre-|s6-(?:calendar|child|comms|crm|finance|pickup|preview|school)-)/.test(key);
async function resetDemo(){
 const vi=localStorage.getItem('s6-lang')==='vi';
 if(!confirm(vi?'Đặt lại dữ liệu mẫu của tất cả sprint trên trình duyệt này? Mọi thay đổi thử nghiệm sẽ mất. Bình luận và tiến độ duyệt được giữ lại.':'Reset all sprints in this browser? All demo changes will be lost. Review comments and progress will be kept.'))return;
 try{
  if(window.indexedDB)await new Promise((resolve,reject)=>{
   const req=indexedDB.deleteDatabase('bba-s7-media');
   req.onsuccess=resolve;req.onerror=req.onblocked=reject;
  });
  for(const key of Object.keys(localStorage))if(demoKey(key))localStorage.removeItem(key);
  localStorage.setItem('prototype-reset-time',String(Date.now()));
  location.reload();
 }catch{alert(vi?'Chưa đặt lại được. Đóng các tab prototype khác và thử lại.':'Reset failed. Close other prototype tabs and retry.')}
}
window.addEventListener('storage',e=>{if(e.key==='prototype-reset-time')location.reload()});
document.querySelector('#reset-demo').onclick=resetDemo;
