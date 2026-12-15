import {test,expect} from '@playwright/test';

const bookingCard=(page,title)=>page.locator('.booking-list article').filter({has:page.getByRole('heading',{name:title,exact:true})});
async function createPeriod(page,{start='2026-12-14',end='2026-12-16',reason='Sửa điều hòa UI'}={}) {
  await page.getByRole('button',{name:'Bảo trì phòng',exact:true}).click();
  await page.getByRole('combobox',{name:'Phòng',exact:true}).selectOption('1');
  await page.getByLabel('Ngày bắt đầu',{exact:true}).fill(start);
  await page.getByLabel('Ngày kết thúc',{exact:true}).fill(end);
  await page.getByLabel('Lý do',{exact:true}).fill(reason);
  await page.getByRole('button',{name:'Tạo đợt bảo trì',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Đã tạo đợt bảo trì');
}
async function fillBooking(page,date='2026-12-14',title='Thử đặt UI') {
  await page.getByRole('combobox',{name:'Phòng',exact:true}).selectOption('1');
  await page.getByLabel('Nội dung',{exact:true}).fill(title);
  await page.getByLabel('Ngày',{exact:true}).fill(date);
  await page.getByLabel('Từ',{exact:true}).fill('11:00');
  await page.getByLabel('Đến',{exact:true}).fill('12:00');
}

test('tạo trên lịch có sẵn, chặn đầu/cuối và đổi giờ, cảnh báo còn sau reload',async ({page})=>{
  await page.goto('/');
  await createPeriod(page);
  await expect(page.getByRole('status')).toContainText('1 lịch đặt bị ảnh hưởng');
  await page.reload();
  await expect(page.getByRole('heading',{name:'Bảo trì phòng',exact:true})).toBeVisible();
  await expect(page.locator('article')).toContainText('Sửa điều hòa UI');
  await page.getByRole('button',{name:'Phòng họp',exact:true}).click();
  const room=page.locator('.room-card').filter({has:page.getByRole('heading',{name:'Phòng Sen',exact:true})});
  await expect(room).toContainText('Lịch bảo trì');
  await expect(room).toContainText('Sửa điều hòa UI');
  await room.getByRole('button',{name:'Đặt phòng này',exact:true}).click();
  await fillBooking(page);
  await page.locator('form').getByRole('button',{name:'Đặt phòng',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Phòng đang bảo trì');
  await page.getByLabel('Ngày',{exact:true}).fill('2026-12-16');
  await page.locator('form').getByRole('button',{name:'Đặt phòng',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Phòng đang bảo trì');
  await page.getByRole('button',{name:'Lịch của tôi',exact:true}).click();
  const old=bookingCard(page,'Họp nhóm tuần');
  await expect(old).toBeVisible();
  await expect(old).toContainText('Lịch bị ảnh hưởng bởi bảo trì');
  await old.getByRole('button',{name:'Đổi giờ',exact:true}).click();
  await old.getByLabel('Từ',{exact:true}).fill('11:00');
  await old.getByLabel('Đến',{exact:true}).fill('12:00');
  await old.getByRole('button',{name:'Lưu giờ',exact:true}).click();
  await expect(page.getByRole('alert')).toContainText('Phòng đang bảo trì');
  await expect(old).toContainText('09:00–10:00');
  await old.getByRole('button',{name:'Đóng',exact:true}).click();
  await page.reload();
  await expect(old).toContainText('Lịch bị ảnh hưởng bởi bảo trì');
  await expect(old).toContainText('09:00–10:00');
  await page.screenshot({path:'../docs/evidence/warning-after-reload.png',fullPage:true});
});
test('tự hủy lịch, hủy mềm đợt có xác nhận, không hồi sinh lịch và mở đặt lại',async ({page,request})=>{
  const periods=await (await request.get('/api/maintenances')).json();
  if(!periods.some(m=>m.roomId===1 && !m.cancelledAt && m.startDate==='2026-12-14')) {
    const created=await request.post('/api/maintenances',{data:{roomId:1,startDate:'2026-12-14',endDate:'2026-12-16',reason:'Kiểm hủy UI'}});
    expect(created.status()).toBe(201);
  }
  await page.goto('/#my');
  const old=bookingCard(page,'Họp nhóm tuần');
  await old.getByRole('button',{name:'Hủy lịch',exact:true}).click();
  await old.getByRole('button',{name:'Giữ lại',exact:true}).click();
  await expect(old).toBeVisible();
  await old.getByRole('button',{name:'Hủy lịch',exact:true}).click();
  await old.getByRole('button',{name:'Chắc chắn hủy',exact:true}).click();
  await expect(old).toHaveCount(0);
  await page.getByRole('button',{name:'Bảo trì phòng',exact:true}).click();
  await page.getByRole('button',{name:'Hủy đợt bảo trì',exact:true}).click();
  await page.getByRole('button',{name:'Giữ đợt bảo trì',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Phòng Sen · Đợt có hiệu lực',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Hủy đợt bảo trì',exact:true}).click();
  await page.getByRole('button',{name:'Xác nhận hủy đợt',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Phòng Sen · Đã hủy',exact:true})).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading',{name:'Phòng Sen · Đã hủy',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Lịch của tôi',exact:true}).click();
  await expect(old).toHaveCount(0);
  await page.getByRole('button',{name:'Phòng họp',exact:true}).click();
  await expect(page.locator('.maintenance-warning')).toHaveCount(0);
  await page.getByRole('button',{name:'Đặt phòng',exact:true}).click();
  await fillBooking(page,'2026-12-14','Được đặt lại UI');
  await page.locator('form').getByRole('button',{name:'Đặt phòng',exact:true}).click();
  await expect(page.getByRole('status')).toHaveText('Đã đặt phòng');
  await page.getByRole('button',{name:'Lịch của tôi',exact:true}).click();
  const fresh=bookingCard(page,'Được đặt lại UI');
  await fresh.getByRole('button',{name:'Đổi giờ',exact:true}).click();
  await fresh.getByLabel('Từ',{exact:true}).fill('12:00');
  await fresh.getByLabel('Đến',{exact:true}).fill('13:00');
  await fresh.getByRole('button',{name:'Lưu giờ',exact:true}).click();
  await expect(fresh).toContainText('12:00–13:00');
});
test('form mở từ trước vẫn bị máy chủ chặn; phòng khác vẫn đặt được',async ({page,context,request})=>{
  await page.goto('/#book');
  await fillBooking(page,'2026-12-20','Form cũ UI');
  await expect(page.locator('.maintenance-warning')).toHaveCount(0);
  const other=await context.newPage();await other.goto('/');
  await createPeriod(other,{start:'2026-12-20',end:'2026-12-20',reason:'Một ngày UI'});
  await other.close();
  await page.locator('form').getByRole('button',{name:'Đặt phòng',exact:true}).click();
  await expect(page.getByRole('status')).toContainText('Phòng đang bảo trì');
  await page.reload();
  await fillBooking(page,'2026-12-20','Form mới UI');
  await expect(page.locator('.maintenance-warning')).toContainText('Một ngày UI');
  const response=await request.post('/api/bookings',{data:{roomId:2,owner:'Nam',title:'Phòng khác',date:'2026-12-20',startTime:'11:00',endTime:'12:00'}});
  expect(response.status()).toBe(201);
});
test('báo lỗi và khóa nút khi mạng lỗi; mobile không tràn',async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#maintenance');
  await page.getByLabel('Ngày bắt đầu',{exact:true}).fill('2026-12-21');
  await page.getByLabel('Ngày kết thúc',{exact:true}).fill('2026-12-21');
  await page.getByLabel('Lý do',{exact:true}).fill('Kiểm lỗi mạng');
  let release;const paused=new Promise(resolve=>{release=resolve;});
  await page.route('**/api/maintenances',async route=>{if(route.request().method()==='POST'){await paused;await route.abort();}else await route.continue();});
  await page.getByRole('button',{name:'Tạo đợt bảo trì',exact:true}).click();
  await expect(page.getByRole('button',{name:'Tạo đợt bảo trì',exact:true})).toBeDisabled();
  release();
  await expect(page.getByRole('alert')).toHaveText('Không kết nối được máy chủ. Vui lòng thử lại.');
  await expect(page.getByRole('button',{name:'Tạo đợt bảo trì',exact:true})).toBeEnabled();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'../docs/evidence/mobile.png',fullPage:true});
});
