// Sprint 6 demo data controls.
(() => {
const css=document.createElement('style');
css.textContent=`
#review-tools{display:flex;gap:8px;flex-wrap:wrap}
#review-tools[hidden],#review-tools button[hidden]{display:none}
#fresh-panel button{border:1px solid #dedede;padding:8px 12px;border-radius:6px;background:white;cursor:pointer;font:inherit;color:inherit}
#fresh-panel{margin:auto;color:#262626;max-width:min(430px,92vw);border:0;border-radius:14px;padding:24px;line-height:1.55;font-size:14px}
#fresh-panel::backdrop{background:#15192366}
#fresh-panel p{margin:14px 0}
#fresh-panel footer{display:flex;gap:10px;justify-content:flex-end}
#fresh-panel .confirm{background:#b82840;color:white;border-color:#b82840}
#fresh-panel button:disabled{opacity:.5;cursor:default}
#fresh-panel section{background:#f6f6f7;padding:12px;border-radius:8px}
#fresh-panel section div{display:flex;justify-content:space-between}
`;
document.head.append(css);
const tools=document.createElement('div');
tools.id='review-tools';
tools.innerHTML='<button class="requirements-trigger" id="fresh-data">Fresh Data</button>';
document.querySelector('#requirements-button').before(tools);
const fresh=document.createElement('dialog');
fresh.id='fresh-panel';
fresh.lang='vi';
fresh.setAttribute('aria-label','Fresh Data');
document.body.append(fresh);
function syncTools(){
  tools.hidden=!['visits','events','holidays','comms'].includes(active);
}
document.addEventListener('click',e=>{if(e.target.closest('[data-pane]'))syncTools()});
syncTools();
tools.querySelector('#fresh-data').onclick=()=>{
  const comms=active==='comms';
  const targets=comms?['comms']:['holidays','visits','events'];
  const busy=()=>targets.some(k=>frames[k].contentDocument?.querySelector('.overlay,[aria-modal=true]'));
  fresh.innerHTML='<h2>Fresh Data</h2><p>'+(comms?'Chỉ dọn danh mục bạn đã thêm trong Communication settings.':'Dọn dữ liệu bạn đã tạo trong cả Public Holidays, Danh mục sự kiện và Calender. Hoàn tác ảnh hưởng của các bản ghi này lên lịch mẫu.')+'</p><section></section><p>Áp dụng cho mọi vai trò demo trên trình duyệt này. Giữ dữ liệu mẫu, lịch sử và bình luận GitHub. Không thể hoàn tác.</p><p role="alert"></p><footer><button autofocus>Đóng</button><button class="confirm" disabled>Xóa dữ liệu thử</button></footer>';
  const [cancel,ok]=fresh.querySelectorAll('button'), alert=fresh.querySelector('[role=alert]');
  cancel.onclick=()=>fresh.close();
  fresh.showModal();
  try{
    if(busy()) throw new Error('Hãy đóng biểu mẫu đang mở ở '+(comms?'Communication settings':'Public Holidays, Danh mục sự kiện hoặc Calender')+' trước khi dọn.');
    const preview=frames[active].contentWindow.previewFreshData();
    fresh.querySelector('section').innerHTML=preview.rows.map(([label,n])=>'<div>'+label+'<b>'+n+'</b></div>').join('');
    ok.disabled=!preview.rows.some(([,n])=>n);
    if(ok.disabled) alert.textContent='Không có bản ghi mới cần dọn.';
    else cancel.textContent='Hủy';
    ok.onclick=()=>{
      try{preview.commit();fresh.close()}catch(err){alert.textContent=err.message;ok.disabled=true}
    };
  }catch(err){alert.textContent=err.message}
};
})();
