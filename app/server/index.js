import {createServer} from 'node:http';
import {db} from './db.js';
import {atomic, BusinessError, fail, maintenanceService, validDate} from './maintenance.js';

const maintenance = maintenanceService(db);
const send = (response,status,body) => {
  response.writeHead(status,{'content-type':'application/json; charset=utf-8'});
  response.end(JSON.stringify(body));
};
const readJson = async request => {
  let raw='';
  for await (const chunk of request) raw+=chunk;
  return JSON.parse(raw);
};
const BOOKING_SELECT = `SELECT b.id,b.room_id AS roomId,r.name AS roomName,b.owner,b.title,
  b.date,b.start_time AS startTime,b.end_time AS endTime FROM bookings b JOIN rooms r ON r.id=b.room_id`;
const enrich = row => ({...row,maintenance:maintenance.active(row.roomId,row.date)});
const validTime = value => typeof value==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

createServer(async (request,response) => {
  try {
    const url = new URL(request.url,'http://localhost');
    if (request.method==='GET' && url.pathname==='/api/rooms') {
      const periods = maintenance.list().filter(m=>!m.cancelledAt);
      return send(response,200,db.prepare('SELECT * FROM rooms').all().map(room=>({...room,maintenances:periods.filter(m=>m.roomId===room.id)})));
    }
    if (request.method==='GET' && url.pathname==='/api/maintenances') return send(response,200,maintenance.list());
    if (request.method==='POST' && url.pathname==='/api/maintenances') {
      return send(response,201,maintenance.create(await readJson(request)));
    }
    const maintenanceCancel = url.pathname.match(/^\/api\/maintenances\/(\d+)\/cancel$/);
    if (request.method==='PATCH' && maintenanceCancel) return send(response,200,maintenance.cancel(Number(maintenanceCancel[1])));
    if (request.method==='GET' && url.pathname==='/api/bookings') {
      const owner=url.searchParams.get('owner');
      const query=`${BOOKING_SELECT} WHERE b.cancelled_at IS NULL`;
      const rows=owner ? db.prepare(`${query} AND b.owner=? ORDER BY b.date,b.start_time`).all(owner)
        : db.prepare(`${query} ORDER BY b.date,b.start_time`).all();
      return send(response,200,rows.map(enrich));
    }
    if (request.method==='POST' && url.pathname==='/api/bookings') {
      const {roomId,owner,title,date,startTime,endTime} = await readJson(request) || {};
      if (!Number.isSafeInteger(Number(roomId)) || Number(roomId)<=0 || typeof owner!=='string' || !owner.trim() ||
        typeof title!=='string' || !title.trim() || !validDate(date) || !validTime(startTime) || !validTime(endTime) || endTime<=startTime) {
        fail(400,'Thông tin chưa hợp lệ');
      }
      const result=atomic(db,()=>{
        if (!db.prepare('SELECT id FROM rooms WHERE id=?').get(Number(roomId))) fail(404,'Không tìm thấy phòng');
        maintenance.assertAvailable(Number(roomId),date);
        const clash=db.prepare(`SELECT id FROM bookings WHERE room_id=? AND date=? AND cancelled_at IS NULL
          AND start_time<? AND end_time>?`).get(Number(roomId),date,endTime,startTime);
        if (clash) fail(409,'Phòng đã có người đặt trong giờ này');
        const inserted=db.prepare('INSERT INTO bookings(room_id,owner,title,date,start_time,end_time) VALUES(?,?,?,?,?,?)')
          .run(Number(roomId),owner.trim(),title.trim(),date,startTime,endTime);
        return {ok:true,id:Number(inserted.lastInsertRowid)};
      });
      return send(response,201,result);
    }
    const cancelMatch=url.pathname.match(/^\/api\/bookings\/(\d+)\/cancel$/);
    if (request.method==='PATCH' && cancelMatch) {
      const result=db.prepare('UPDATE bookings SET cancelled_at=? WHERE id=? AND cancelled_at IS NULL').run(new Date().toISOString(),Number(cancelMatch[1]));
      if (!result.changes) fail(404,'Không tìm thấy');
      return send(response,200,{ok:true});
    }
    const reschedule=url.pathname.match(/^\/api\/bookings\/(\d+)\/reschedule$/);
    if (request.method==='PATCH' && reschedule) {
      const {startTime,endTime}=await readJson(request) || {};
      if (!validTime(startTime) || !validTime(endTime) || endTime<=startTime) fail(400,'Thông tin chưa hợp lệ');
      const result=atomic(db,()=>{
        const id=Number(reschedule[1]);
        const existing=db.prepare('SELECT * FROM bookings WHERE id=? AND cancelled_at IS NULL').get(id);
        if (!existing) fail(404,'Không tìm thấy');
        maintenance.assertAvailable(existing.room_id,existing.date);
        const clash=db.prepare(`SELECT id FROM bookings WHERE room_id=? AND date=? AND cancelled_at IS NULL
          AND id!=? AND start_time<? AND end_time>?`).get(existing.room_id,existing.date,id,endTime,startTime);
        if (clash) fail(409,'Phòng đã có người đặt trong giờ này');
        db.prepare('UPDATE bookings SET cancelled_at=? WHERE id=?').run(new Date().toISOString(),id);
        const inserted=db.prepare('INSERT INTO bookings(room_id,owner,title,date,start_time,end_time) VALUES(?,?,?,?,?,?)')
          .run(existing.room_id,existing.owner,existing.title,existing.date,startTime,endTime);
        const booking=db.prepare(`${BOOKING_SELECT} WHERE b.id=?`).get(Number(inserted.lastInsertRowid));
        return {ok:true,booking:enrich(booking)};
      });
      return send(response,200,result);
    }
    return send(response,404,{error:'Không tìm thấy'});
  } catch (error) {
    if (error instanceof SyntaxError) return send(response,400,{error:'Thông tin chưa hợp lệ'});
    if (error instanceof BusinessError) return send(response,error.status,{error:error.message});
    console.error(error);
    return send(response,500,{error:'Không thể xử lý, vui lòng thử lại'});
  }
}).listen(Number(process.env.PORT || 5191),'127.0.0.1',function () {
  console.log(`API: http://127.0.0.1:${this.address().port}`);
});
