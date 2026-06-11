// Native desktop wrapper. Build the game first (`npm run build`), then
// launch with `npm run app`. Package a Windows .exe with:
//   npx @electron/packager . ThreadAndThrone --platform=win32 --arch=x64
const { app, BrowserWindow } = require('electron');
const path = require('node:path');

app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1600,
    height: 900,
    autoHideMenuBar: true,
    backgroundColor: '#06060e',
    title: 'Thread & Throne',
  });
  win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
});

app.on('window-all-closed', () => app.quit());
