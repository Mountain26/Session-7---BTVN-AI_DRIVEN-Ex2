import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fixture, readData, startApi} from './helpers.js';

const period={roomId:1,startDate:'2026-12-14',endDate:'2026-12-16',reason:'Sửa điều hòa'};
const booking={roomId:1,owner:'Nam',title:'Mới',date:'2026-12-14',startTime:'11:00',endTime:'12:00'};

test('HTTP: existing full rows survive; first/middle/last booking and reschedule blocked without mutation',async t=>{
  const {server,path,before}=await fixture(t);
  assert.deepEqual(readData(path),before);
  assert.equal((await server.call('/maintenances','POST',period)).body.affectedCount,1);
  assert.deepEqual(readData(path),before);
  for(const date of ['2026-12-14','2026-12-15','2026-12-16']) {
    assert.equal((await server.call('/bookings','POST',{...booking,date})).status,409);
    assert.deepEqual(readData(path),before);
  }
  assert.equal((await server.call('/bookings/1/reschedule','PATCH',{startTime:'11:00',endTime:'12:00'})).status,409);
  assert.deepEqual(readData(path),before);
  const old=(await server.call('/bookings?owner=Nam')).body.find(b=>b.id===1);
  assert.equal(old.maintenance.reason,period.reason);
  assert.equal((await server.call('/rooms')).body[0].maintenances.length,1);
  for(const date of ['2026-12-13','2026-12-17']) assert.equal((await server.call('/bookings','POST',{...booking,date})).status,201);
  assert.equal((await server.call('/bookings','POST',{...booking,roomId:2})).status,201);
});
test('HTTP: soft cancel period opens booking/reschedule; user-cancelled and legacy-cancelled rows stay cancelled',async t=>{
  const {server,path}=await fixture(t);
  const created=await server.call('/maintenances','POST',period);
  assert.equal((await server.call('/bookings/1/cancel','PATCH')).status,200);
  const afterUserCancel=readData(path);
  assert.equal((await server.call(`/maintenances/${created.body.id}/cancel`,'PATCH')).status,200);
  assert.deepEqual(readData(path),afterUserCancel);
  assert.equal((await server.call('/maintenances')).body.length,1);
  assert.ok((await server.call('/maintenances')).body[0].cancelledAt);
  assert.equal((await server.call(`/maintenances/${created.body.id}/cancel`,'PATCH')).status,409);
  assert.equal((await server.call('/maintenances/9999/cancel','PATCH')).status,404);
  assert.equal((await server.call('/rooms')).body[0].maintenances.length,0);
  const fresh=await server.call('/bookings','POST',booking);
  assert.equal(fresh.status,201);
  assert.equal((await server.call(`/bookings/${fresh.body.id}/reschedule`,'PATCH',{startTime:'12:00',endTime:'13:00'})).status,200);
  const rows=readData(path).bookings;
  assert.equal(rows.length,6);
  assert.ok(rows.find(b=>b.id===1).cancelled_at);
  assert.equal(rows.find(b=>b.id===50).cancelled_at,'2026-12-01T00:00:00Z');
});
test('HTTP: validation, duplicate overlapping period, one-day and cancelled overlap',async t=>{
  const {server}=await fixture(t);
  for(const body of [null,{...period,startDate:'2026-02-30'},{...period,endDate:'2026-12-01'},{...period,reason:' '},{...period,roomId:0}]) {
    assert.equal((await server.call('/maintenances','POST',body)).status,400);
  }
  assert.equal((await server.call('/maintenances','POST',{...period,roomId:999})).status,404);
  const malformed=await fetch(server.base+'/api/maintenances',{method:'POST',body:'{'});
  assert.equal(malformed.status,400);
  assert.equal((await server.call('/maintenances')).body.length,0);
  const created=await server.call('/maintenances','POST',period);
  assert.equal((await server.call('/maintenances','POST',{...period,startDate:'2026-12-16',endDate:'2026-12-18'})).status,409);
  assert.equal((await server.call('/maintenances','POST',{...period,roomId:2,startDate:'2026-12-14',endDate:'2026-12-14'})).status,201);
  await server.call(`/maintenances/${created.body.id}/cancel`,'PATCH');
  assert.equal((await server.call('/maintenances','POST',period)).status,201);
});
test('HTTP: restart same legacy file retains period, warning, rows and blocking; migration is idempotent',async t=>{
  const {server,path,before}=await fixture(t);
  await server.call('/maintenances','POST',period);
  const periods=(await server.call('/maintenances')).body;
  await server.stop();
  const restarted=await startApi(path); t.after(()=>restarted.stop());
  assert.deepEqual(readData(path),before);
  assert.deepEqual((await restarted.call('/maintenances')).body,periods);
  assert.equal((await restarted.call('/bookings?owner=Nam')).body.find(b=>b.id===1).maintenance.reason,period.reason);
  assert.equal((await restarted.call('/bookings','POST',booking)).status,409);
  await restarted.stop();
});
test('HTTP: older schema missing cancelled_at upgrades without losing original fields or reseeding',async t=>{
  const {path,before,server}=await fixture(t,true);
  const after=readData(path);
  assert.deepEqual(after.rooms,before.rooms);
  assert.deepEqual(after.bookings.map(({cancelled_at,...row})=>row),before.bookings.map(row=>({...row})));
  assert.ok(after.bookings.every(b=>b.cancelled_at===null));
  assert.equal((await server.call('/bookings')).body.length,3);
});
