export class BusinessError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const fail = (status, message) => { throw new BusinessError(status, message); };
export function atomic(db, action) {
  db.exec('BEGIN IMMEDIATE');
  try { const result = action(); db.exec('COMMIT'); return result; }
  catch (error) { db.exec('ROLLBACK'); throw error; }
}
export function setupMaintenance(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS room_maintenances (
    id INTEGER PRIMARY KEY, room_id INTEGER NOT NULL REFERENCES rooms(id),
    start_date TEXT NOT NULL, end_date TEXT NOT NULL, reason TEXT NOT NULL,
    created_at TEXT NOT NULL, cancelled_at TEXT,
    CHECK(start_date <= end_date)
  );
  CREATE INDEX IF NOT EXISTS maintenance_room_dates ON room_maintenances(room_id,start_date,end_date);`);
}
export function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === value;
}
const SELECT = `SELECT m.id,m.room_id AS roomId,r.name AS roomName,m.start_date AS startDate,
  m.end_date AS endDate,m.reason,m.created_at AS createdAt,m.cancelled_at AS cancelledAt
  FROM room_maintenances m JOIN rooms r ON r.id=m.room_id`;

export function maintenanceService(db) {
  setupMaintenance(db);
  const affectedCount = (roomId,start,end) => db.prepare(`SELECT COUNT(*) AS count FROM bookings
    WHERE room_id=? AND date>=? AND date<=? AND cancelled_at IS NULL`).get(roomId,start,end).count;
  const active = (roomId,date) => db.prepare(`${SELECT} WHERE m.room_id=? AND m.cancelled_at IS NULL
    AND m.start_date<=? AND m.end_date>=? ORDER BY m.id`).get(roomId,date,date) || null;
  return {
    active,
    assertAvailable(roomId,date) {
      if (active(roomId,date)) fail(409, 'Phòng đang bảo trì trong ngày này, không thể đặt hoặc đổi giờ');
    },
    list() { return db.prepare(`${SELECT} ORDER BY m.id DESC`).all().map(row => ({...row,
      affectedCount: affectedCount(row.roomId,row.startDate,row.endDate)})); },
    create(body) {
      const {roomId,startDate,endDate,reason} = body || {};
      if (!Number.isSafeInteger(Number(roomId)) || Number(roomId)<=0 ||
          !validDate(startDate) || !validDate(endDate) || startDate>endDate ||
          typeof reason!=='string' || !reason.trim() || reason.trim().length>200) {
        fail(400, 'Chọn phòng, ngày hợp lệ (ngày cuối không trước ngày đầu) và lý do từ 1 đến 200 ký tự');
      }
      return atomic(db, () => {
        if (!db.prepare('SELECT id FROM rooms WHERE id=?').get(Number(roomId))) fail(404, 'Không tìm thấy phòng');
        if (db.prepare(`SELECT id FROM room_maintenances WHERE room_id=? AND cancelled_at IS NULL
          AND start_date<=? AND end_date>=?`).get(Number(roomId),endDate,startDate)) {
          fail(409, 'Khoảng ngày bị trùng với đợt bảo trì của phòng này');
        }
        const inserted = db.prepare(`INSERT INTO room_maintenances(room_id,start_date,end_date,reason,created_at)
          VALUES(?,?,?,?,?)`).run(Number(roomId),startDate,endDate,reason.trim(),new Date().toISOString());
        return {ok:true,id:Number(inserted.lastInsertRowid),affectedCount:affectedCount(Number(roomId),startDate,endDate)};
      });
    },
    cancel(id) { return atomic(db, () => {
      const existing = db.prepare('SELECT * FROM room_maintenances WHERE id=?').get(id);
      if (!existing) fail(404, 'Không tìm thấy đợt bảo trì');
      if (existing.cancelled_at) fail(409, 'Đợt bảo trì đã được hủy');
      db.prepare('UPDATE room_maintenances SET cancelled_at=? WHERE id=?').run(new Date().toISOString(),id);
      return {ok:true};
    }); },
  };
}
