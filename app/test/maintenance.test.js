import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {maintenanceService, setupMaintenance, validDate} from '../server/maintenance.js';

function fixture() {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE rooms(id INTEGER PRIMARY KEY,name TEXT,capacity INTEGER);
    INSERT INTO rooms VALUES(1,'Sen',6),(2,'Trúc',10);
    CREATE TABLE bookings(id INTEGER PRIMARY KEY,room_id INTEGER,owner TEXT,title TEXT,date TEXT,start_time TEXT,end_time TEXT,cancelled_at TEXT);
    INSERT INTO bookings VALUES(5,1,'Nam','Cũ','2026-12-14','09:00','10:00',NULL),
      (9,1,'Hà','Đã hủy','2026-12-15','09:00','10:00','2026-12-01T00:00:00Z');`);
  return {db, service:maintenanceService(db)};
}
const body = (overrides={}) => ({roomId:1,startDate:'2026-12-14',endDate:'2026-12-16',reason:'Sửa điều hòa',...overrides});
const error = status => err => err.status===status;
const snapshot = db => ({rooms:db.prepare('SELECT * FROM rooms ORDER BY id').all(),bookings:db.prepare('SELECT * FROM bookings ORDER BY id').all()});

test('additive migration, repeated setup, create and cancel preserve every original field', () => {
  const {db,service} = fixture(); const before = snapshot(db);
  setupMaintenance(db); setupMaintenance(db);
  const created = service.create(body());
  assert.equal(created.affectedCount,1);
  assert.deepEqual(snapshot(db),before);
  service.cancel(created.id);
  assert.deepEqual(snapshot(db),before);
  assert.equal(service.list().length,1);
  assert.ok(service.list()[0].cancelledAt);
});
test('inclusive start, middle, end, one-day; outside dates and other rooms allowed', () => {
  const {service} = fixture(); service.create(body());
  for (const date of ['2026-12-14','2026-12-15','2026-12-16']) assert.throws(() => service.assertAvailable(1,date),error(409));
  for (const date of ['2026-12-13','2026-12-17']) assert.equal(service.active(1,date),null);
  assert.equal(service.active(2,'2026-12-14'),null);
  service.create(body({roomId:2,startDate:'2026-12-14',endDate:'2026-12-14'}));
  assert.throws(() => service.assertAvailable(2,'2026-12-14'),error(409));
});
test('bad real ISO dates, invalid range, reason and room rejected without writes', () => {
  const {service} = fixture();
  for (const changes of [{startDate:'2026-02-30'},{endDate:'2026-12-13'},{startDate:'14/12/2026'},
    {startDate:null},{reason:'  '},{reason:'a'.repeat(201)},{roomId:'x'},{roomId:0}]) {
    assert.throws(() => service.create(body(changes)),error(400));
  }
  assert.throws(() => service.create(body({roomId:999})),error(404));
  assert.equal(service.list().length,0);
  assert.equal(validDate('2028-02-29'),true);
  assert.equal(validDate('2026-02-29'),false);
});
test('same-room inclusive overlap rejected, adjacent days and other rooms allowed', () => {
  const {service} = fixture(); service.create(body());
  for (const dates of [['2026-12-16','2026-12-18'],['2026-12-12','2026-12-14'],['2026-12-15','2026-12-15']]) {
    assert.throws(() => service.create(body({startDate:dates[0],endDate:dates[1]})),error(409));
  }
  service.create(body({startDate:'2026-12-17',endDate:'2026-12-18'}));
  service.create(body({roomId:2}));
  assert.equal(service.list().length,3);
});
test('soft cancel unblocks and permits new period; duplicate/missing cancel rejected', () => {
  const {service,db} = fixture(); const id=service.create(body()).id;
  service.cancel(id);
  service.assertAvailable(1,'2026-12-14');
  assert.throws(() => service.cancel(id),error(409));
  assert.throws(() => service.cancel(999),error(404));
  service.create(body());
  assert.equal(service.list().length,2);
  assert.equal(db.prepare('SELECT cancelled_at FROM bookings WHERE id=9').get().cancelled_at,'2026-12-01T00:00:00Z');
});
