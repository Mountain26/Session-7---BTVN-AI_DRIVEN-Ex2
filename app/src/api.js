export async function api(path,method='GET',body) {
  let response;
  try { response=await fetch('/api'+path,{method,headers:{'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)}); }
  catch { throw new Error('Không kết nối được máy chủ. Vui lòng thử lại.'); }
  const result=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(result.error || 'Không thể xử lý yêu cầu');
  return result;
}
export function formatDate(value) {
  const days=['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
  const [year,month,day]=value.split('-').map(Number);
  return `${days[new Date(year,month-1,day).getDay()]}, ${String(day).padStart(2,'0')}/${String(month).padStart(2,'0')}`;
}
