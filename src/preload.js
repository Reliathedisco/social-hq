const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getConfig: () => ipcRenderer.invoke('get-config'),
  switchView: (platform, accountIndex) => 
    ipcRenderer.send('switch-view', platform, accountIndex),
  generateResponse: (context) => 
    ipcRenderer.invoke('generate-response', context),
  addPlatform: (platformName) => 
    ipcRenderer.invoke('add-platform', platformName),
  removePlatform: (platformName) => 
    ipcRenderer.invoke('remove-platform', platformName),
  addAccount: (platformName, accountName, accountUrl) => 
    ipcRenderer.invoke('add-account', platformName, accountName, accountUrl),
  removeAccount: (platformName, accountIndex) => 
    ipcRenderer.invoke('remove-account', platformName, accountIndex)
});
