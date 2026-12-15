import {useEffect, useState} from 'react';
import {api, formatDate} from './api.js';

const empty = {roomId: '1', owner: 'Nam', title: '', date: '2026-12-16', startTime: '09:00', endTime: '10:00'};

export default function BookingForm({initialRoomId}) {
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState({...empty, roomId: initialRoomId ? String(initialRoomId) : empty.roomId});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const selectedMaintenance = rooms.find(room => String(room.id) === form.roomId)?.maintenances.find(period => period.startDate <= form.date && period.endDate >= form.date);

  useEffect(() => {
    api('/rooms').then(setRooms).catch(err => setMessage(err.message));
  }, []);

  const field = (name) => ({value: form[name], onChange: (event) => setForm({...form, [name]: event.target.value})});

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true); setMessage('');
    try {await api('/bookings', 'POST', form); setMessage('Đã đặt phòng');}
    catch(err) {setMessage(err.message);}
    finally {setBusy(false);}
  };

  return (
    <form onSubmit={submit}>
      <label>Phòng <select {...field('roomId')}>{rooms.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}</select></label>
      <label>Nội dung <input {...field('title')} /></label>
      <label>Ngày <input type="date" {...field('date')} /></label>
      <label>Từ <input type="time" {...field('startTime')} /></label>
      <label>Đến <input type="time" {...field('endTime')} /></label>
      {selectedMaintenance && <p className="maintenance-warning">Phòng bảo trì {formatDate(selectedMaintenance.startDate)} – {formatDate(selectedMaintenance.endDate)}: {selectedMaintenance.reason}. Vui lòng chọn ngày hoặc phòng khác.</p>}
      <button disabled={busy}>Đặt phòng</button>
      <p role="status">{message}</p>
    </form>
  );
}
