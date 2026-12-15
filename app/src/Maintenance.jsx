import {useEffect,useState} from 'react';
import {api,formatDate} from './api.js';

export default function Maintenance() {
  const [rooms,setRooms]=useState([]);
  const [periods,setPeriods]=useState([]);
  const [form,setForm]=useState({roomId:'1',startDate:'',endDate:'',reason:''});
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [confirming,setConfirming]=useState(null);
  const [version,setVersion]=useState(0);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    let active=true;
    Promise.all([api('/rooms'),api('/maintenances')])
      .then(([roomData,periodData])=>{if(active){setRooms(roomData);setPeriods(periodData);setLoading(false);}})
      .catch(err=>{if(active){setError(err.message);setLoading(false);}});
    return ()=>{active=false;};
  },[version]);
  const field=name=>({value:form[name],disabled:busy,onChange:event=>setForm({...form,[name]:event.target.value})});
  async function create(event) {
    event.preventDefault(); setError(''); setMessage(''); setBusy(true);
    try {
      const result=await api('/maintenances','POST',form);
      setMessage(`Đã tạo đợt bảo trì. Có ${result.affectedCount} lịch đặt bị ảnh hưởng; lịch cũ được giữ nguyên.`);
      setVersion(v=>v+1);
    } catch(err) {setError(err.message);}
    finally {setBusy(false);}
  }
  async function cancel(id) {
    setError('');setMessage('');setBusy(true);
    try {
      await api(`/maintenances/${id}/cancel`,'PATCH');
      setConfirming(null);setVersion(v=>v+1);
      setMessage('Đã hủy đợt bảo trì và mở đặt lại. Lịch bạn đã hủy không được khôi phục.');
    } catch(err) {setError(err.message);}
    finally {setBusy(false);}
  }
  return <section aria-label="Bảo trì phòng">
    <p>Tính cả ngày bắt đầu và ngày kết thúc. Lịch đã đặt được giữ nguyên và có cảnh báo; phòng không nhận đặt mới hoặc đổi giờ trong các ngày bảo trì.</p>
    {error && <p role="alert" className="error-text">{error}</p>}
    {message && <p role="status">{message}</p>}
    <form onSubmit={create} aria-label="Tạo đợt bảo trì">
      <label>Phòng<select required {...field('roomId')}>{rooms.map(room=><option key={room.id} value={room.id}>{room.name}</option>)}</select></label>
      <label>Ngày bắt đầu<input type="date" required {...field('startDate')} /></label>
      <label>Ngày kết thúc<input type="date" required {...field('endDate')} /></label>
      <label>Lý do<input required maxLength={200} {...field('reason')} /></label>
      <button className="btn-primary" disabled={busy || loading}>Tạo đợt bảo trì</button>
    </form>
    <div className="section-heading"><h2>Các đợt bảo trì</h2>
      <button className="btn-secondary" disabled={busy} onClick={()=>{setError('');setVersion(v=>v+1);}}>Làm mới</button>
    </div>
    {loading ? <p>Đang tải...</p> : periods.length===0 ? <p>Chưa có đợt bảo trì nào.</p> :
      <div className="booking-list">{periods.map(period=><article className="booking-card" key={period.id}>
        <h3>{period.roomName} · {period.cancelledAt ? 'Đã hủy' : 'Đợt có hiệu lực'}</h3>
        <p>{formatDate(period.startDate)} – {formatDate(period.endDate)} (tính cả hai ngày)</p>
        <p>Lý do: {period.reason}</p>
        <p>Lịch đặt chưa hủy trong khoảng này: {period.affectedCount}</p>
        <p>Tạo lúc: {new Date(period.createdAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</p>
        {period.cancelledAt ? <p>Hủy lúc: {new Date(period.cancelledAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})}</p> :
          confirming===period.id ? <div>
            <p>Hủy đợt bảo trì này để mở đặt lại? Lịch đã hủy vẫn giữ trạng thái hủy.</p>
            <div className="booking-actions">
              <button className="btn-primary" disabled={busy} onClick={()=>cancel(period.id)}>Xác nhận hủy đợt</button>
              <button className="btn-secondary" disabled={busy} onClick={()=>setConfirming(null)}>Giữ đợt bảo trì</button>
            </div>
          </div> : <button className="btn-secondary" disabled={busy} onClick={()=>setConfirming(period.id)}>Hủy đợt bảo trì</button>}
      </article>)}</div>}
  </section>;
}
