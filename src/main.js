const { app, BrowserWindow, BrowserView, ipcMain, session } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
let currentViews = {};
let config;
let configPath;

function loadConfig() {
  configPath = path.join(__dirname, 'config.json');
  config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
}

function saveConfig() {
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
}

function createWindow() {
  loadConfig();

  mainWindow = new BrowserWindow({
    width: 1600,
    height: 1000,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));
}

function createAccountView(platform, accountIndex, bounds) {
  const account = config.accounts[platform][accountIndex];
  const viewId = `${platform}-${accountIndex}`;

  const partition = `persist:${viewId}`;
  const ses = session.fromPartition(partition);

  const view = new BrowserView({
    webPreferences: {
      session: ses,
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  view.setBounds(bounds);
  view.webContents.loadURL(account.url);

  currentViews[viewId] = view;
  mainWindow.addBrowserView(view);

  return view;
}

ipcMain.on('switch-view', (event, platform, accountIndex) => {
  Object.values(currentViews).forEach(view => {
    mainWindow.removeBrowserView(view);
  });

  const viewId = `${platform}-${accountIndex}`;
  
  if (!currentViews[viewId]) {
    const bounds = {
      x: 300,
      y: 100,
      width: mainWindow.getBounds().width - 600,
      height: mainWindow.getBounds().height - 100
    };
    createAccountView(platform, accountIndex, bounds);
  }

  mainWindow.addBrowserView(currentViews[viewId]);
});

ipcMain.handle('get-config', () => {
  return config;
});

ipcMain.handle('add-platform', (event, platformName) => {
  const name = platformName.toLowerCase().trim();
  if (!name || config.accounts[name]) {
    return { success: false, error: 'Platform already exists or invalid name' };
  }
  config.accounts[name] = [];
  saveConfig();
  return { success: true, config };
});

ipcMain.handle('remove-platform', (event, platformName) => {
  if (!config.accounts[platformName]) {
    return { success: false, error: 'Platform not found' };
  }
  
  Object.keys(currentViews).forEach(viewId => {
    if (viewId.startsWith(`${platformName}-`)) {
      const view = currentViews[viewId];
      mainWindow.removeBrowserView(view);
      view.webContents.destroy();
      delete currentViews[viewId];
    }
  });
  
  delete config.accounts[platformName];
  saveConfig();
  return { success: true, config };
});

ipcMain.handle('add-account', (event, platformName, accountName, accountUrl) => {
  if (!config.accounts[platformName]) {
    return { success: false, error: 'Platform not found' };
  }
  
  const name = accountName.trim();
  let url = accountUrl.trim();
  
  if (!name || !url) {
    return { success: false, error: 'Name and URL are required' };
  }
  
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
  }
  
  config.accounts[platformName].push({ name, url });
  saveConfig();
  return { success: true, config };
});

ipcMain.handle('remove-account', (event, platformName, accountIndex) => {
  if (!config.accounts[platformName] || !config.accounts[platformName][accountIndex]) {
    return { success: false, error: 'Account not found' };
  }
  
  const viewId = `${platformName}-${accountIndex}`;
  if (currentViews[viewId]) {
    mainWindow.removeBrowserView(currentViews[viewId]);
    currentViews[viewId].webContents.destroy();
    delete currentViews[viewId];
  }
  
  config.accounts[platformName].splice(accountIndex, 1);
  
  Object.keys(currentViews).forEach(id => {
    if (id.startsWith(`${platformName}-`)) {
      const idx = parseInt(id.split('-')[1]);
      if (idx > accountIndex) {
        const view = currentViews[id];
        delete currentViews[id];
        currentViews[`${platformName}-${idx - 1}`] = view;
      }
    }
  });
  
  saveConfig();
  return { success: true, config };
});

ipcMain.handle('generate-response', async (event, context) => {
  const Anthropic = require('@anthropic-ai/sdk');
  const anthropic = new Anthropic({
    apiKey: config.anthropicApiKey
  });

  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      messages: [{
        role: "user",
        content: `You're helping draft a social media response. Context: ${context}\n\nWrite a brief, engaging response (2-3 sentences max).`
      }]
    });

    return message.content[0].text;
  } catch (error) {
    return `Error: ${error.message}`;
  }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
