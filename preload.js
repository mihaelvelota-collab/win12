// Мост между системой (win12.html) и Electron — только нужные функции
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('win12', {
  isApp: true,
  diskDir: ipcRenderer.sendSync('disk-dir'),
  onDownload: cb => ipcRenderer.on('dl', (e, d) => cb(d)),
  onOpenTab: cb => ipcRenderer.on('open-tab', (e, url) => cb(url)),
  readText: id => ipcRenderer.sendSync('read-text', id),
  removeFile: id => ipcRenderer.send('remove-file', id),
  quit: () => ipcRenderer.send('quit'),
  setDockIcon: url => ipcRenderer.send('dock-icon', url),
  fullscreen: () => ipcRenderer.send('fullscreen'),
  modelUrl: 'w12res://models/vosk-ru.tar.gz',
  micAccess: () => ipcRenderer.invoke('mic-access'),
  ai: {
    status: () => ipcRenderer.invoke('ai-status'),
    setKey: key => ipcRenderer.invoke('ai-set-key', key),
    clear: () => ipcRenderer.invoke('ai-clear'),
    chat: messages => ipcRenderer.invoke('ai-chat', messages)
  }
});
