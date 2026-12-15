import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {readData,startApi} from '../test/helpers.js';

const path=fileURLToPath(new URL('../server/data.db',import.meta.url));
const evidence=new URL('../../docs/evidence/',import.meta.url);
const before=JSON.parse(await readFile(new URL('before.json',evidence),'utf8'));
const normalized=()=>JSON.parse(JSON.stringify(readData(path)));
assert.deepEqual(normalized(),before,'DB demo phải đúng snapshot đã tạo trước triển khai');
let server=await startApi(path);
try {
  const payload={roomId:1,startDate:'2026-12-14',endDate:'2026-12-16',reason:'Sửa điều hòa — bằng chứng Ex15'};
  let period=(await server.call('/maintenances')).body.find(m=>!m.cancelledAt && m.roomId===1 && m.startDate===payload.startDate && m.endDate===payload.endDate && m.reason===payload.reason);
  if(!period) {
    const created=await server.call('/maintenances','POST',payload);
    assert.equal(created.status,201); period={id:created.body.id};
  }
  assert.deepEqual(normalized(),before);
  const booking={roomId:1,owner:'Nam',title:'Thử ngày đầu',date:'2026-12-14',startTime:'11:00',endTime:'12:00'};
  const first=await server.call('/bookings','POST',booking); assert.equal(first.status,409);
  assert.deepEqual(normalized(),before);
  const last=await server.call('/bookings','POST',{...booking,date:'2026-12-16'}); assert.equal(last.status,409);
  const reschedule=await server.call('/bookings/1/reschedule','PATCH',{startTime:'11:00',endTime:'12:00'}); assert.equal(reschedule.status,409);
  assert.deepEqual(normalized(),before);
  const beforeRestart=(await server.call('/maintenances')).body;
  await server.stop(); server=await startApi(path);
  assert.deepEqual((await server.call('/maintenances')).body,beforeRestart);
  const warning=(await server.call('/bookings?owner=Nam')).body.find(b=>b.id===1).maintenance;
  assert.equal(warning.id,period.id);
  assert.equal((await server.call('/bookings','POST',booking)).status,409);
  const after=normalized(); assert.deepEqual(after,before);
  await writeFile(new URL('after.json',evidence),JSON.stringify(after,null,2)+'\n');
  const report={oldBookingIds:before.bookings.map(b=>b.id),beforeCount:before.bookings.length,afterCount:after.bookings.length,
    everyOriginalFieldEqual:true,firstDay:first,lastDay:last,reschedule,restartSameDatabase:{periodsRetained:true,warningRetained:true,newBookingStatus:409},
    maintenanceId:period.id,runAt:new Date().toISOString()};
  await writeFile(new URL('data-proof.json',evidence),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report,null,2));
} finally {await server.stop();}
