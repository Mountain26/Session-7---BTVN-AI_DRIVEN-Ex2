import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'./test',testMatch:'ui.test.js',workers:1,retries:0,
  use:{baseURL:'http://127.0.0.1:5194',channel:process.env.PW_CHANNEL || undefined,
    viewport:{width:1100,height:900},trace:'retain-on-failure'},
  webServer:[
    {command:'node test/ui-api.js',url:'http://127.0.0.1:5195/api/rooms',reuseExistingServer:false},
    {command:'npx vite --host 127.0.0.1 --port 5194 --strictPort',url:'http://127.0.0.1:5194',env:{API_TARGET:'http://127.0.0.1:5195'},reuseExistingServer:false},
  ],
});
