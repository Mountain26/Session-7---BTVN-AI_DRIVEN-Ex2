import {DatabaseSync} from 'node:sqlite';
import {spawn} from 'node:child_process';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

export function readData(path) {
  const db=new DatabaseSync(path);
  try { return {rooms:db.prepare('SELECT * FROM rooms ORDER BY id').all(),bookings:db.prepare('SELECT * FROM bookings ORDER BY id').all()}; }
  finally { db.close(); }
}
export function legacyDatabase(path, missingCancelColumn=false) {
  const db=new DatabaseSync(path);
  db.exec(`CREATE TABLE rooms(id INTEGER PRIMARY KEY,name TEXT NOT NULL,capacity INTEGER NOT NULL);
    INSERT INTO rooms VALUES(1,'Phòng Sen',6),(2,'Phòng Trúc',10),(3,'Phòng Mai',20);
    CREATE TABLE bookings(id INTEGER PRIMARY KEY,room_id INTEGER NOT NULL,owner TEXT NOT NULL,title TEXT NOT NULL,
      date TEXT NOT NULL,start_time TEXT NOT NULL,end_time TEXT NOT NULL${missingCancelColumn?'':',cancelled_at TEXT'});`);
  const insert=db.prepare(`INSERT INTO bookings(id,room_id,owner,title,date,start_time,end_time) VALUES(?,?,?,?,?,?,?)`);
  insert.run(1,1,'Nam','Họp nhóm tuần','2026-12-14','09:00','10:00');
  insert.run(2,3,'Nam','Demo cho khách','2026-12-15','14:00','15:30');
  insert.run(3,2,'Hà','Phỏng vấn','2026-12-14','13:30','14:30');
  if (!missingCancelColumn) db.exec(`INSERT INTO bookings VALUES(50,1,'Hà','Lịch đã hủy','2026-12-15','10:00','11:00','2026-12-01T00:00:00Z')`);
  db.close();
}
export async function startApi(path) {
  const child=spawn(process.execPath,['server/index.js'],{env:{...process.env,PORT:'0',DB_PATH:path},stdio:['ignore','pipe','pipe']});
  let output='';
  const base=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{child.kill();reject(new Error('API khởi động quá lâu: '+output));},10000);
    child.once('error',err=>{clearTimeout(timer);reject(err);});
    child.once('exit',code=>{clearTimeout(timer);reject(new Error('API thoát '+code+': '+output));});
    child.stderr.on('data',chunk=>{output+=chunk;});
    child.stdout.on('data',chunk=>{const match=String(chunk).match(/http:\/\/127.0.0.1:\d+/);if(match){clearTimeout(timer);resolve(match[0]);}});
  });
  let stopping;
  return {
    async call(path,method='GET',body) {
      const response=await fetch(base+'/api'+path,{method,headers:{'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
      return {status:response.status,body:await response.json()};
    },
    base,
    stop() {
      if (stopping) return stopping;
      if (child.exitCode!==null || child.signalCode!==null) return Promise.resolve();
      stopping=new Promise(resolve=>child.once('exit',resolve)); child.kill(); return stopping;
    },
  };
}
export async function fixture(t,missingCancelColumn=false) {
  const directory=await mkdtemp(join(tmpdir(),'ex15-api-'));
  const path=join(directory,'legacy.db'); legacyDatabase(path,missingCancelColumn);
  const before=readData(path); const server=await startApi(path);
  t.after(async()=>{await server.stop();await rm(directory,{recursive:true,force:true});});
  return {server,path,before};
}
