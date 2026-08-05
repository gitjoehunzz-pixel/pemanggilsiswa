const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

// --- LOCAL SERVER SETUP ---
const expressApp = express();
const server = http.createServer(expressApp);
const io = new Server(server, { cors: { origin: '*' } });

expressApp.use(express.static(__dirname));

let currentQueue = [];

io.on('connection', (socket) => {
    console.log('Client connected');
    socket.emit('initialQueue', currentQueue);
    socket.on('addQueue', (data) => {
        currentQueue.push(data);
        io.emit('queueUpdate', currentQueue);
    });
    socket.on('removeQueue', (queueId) => {
        currentQueue = currentQueue.filter(item => item.queueId !== queueId);
        io.emit('queueUpdate', currentQueue);
    });
});

let PORT = 0;
const serverInstance = server.listen(PORT, '0.0.0.0')
    .on('listening', () => {
        PORT = serverInstance.address().port;
        console.log('Offline Server running on http://localhost:' + PORT);
    })
    .on('error', (err) => {
        console.error('Offline Server error:', err);
    });

let mainWindow;
let isForceClose = false;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        title: "Pemanggil Siswa - SD Priangan Istiqamah (OFFLINE)",
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            webSecurity: false,
            autoplayPolicy: 'no-user-gesture-required'
        },
        autoHideMenuBar: true
    });

    // Load from local server so socket.io.js path resolves correctly
    mainWindow.loadURL('http://localhost:' + PORT + '/index-offline.html');

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        shell.openExternal(url);
        return { action: 'deny' };
    });

    mainWindow.on('close', (e) => {
        if (!isForceClose) {
            e.preventDefault();
            mainWindow.webContents.send('request-close-password');
        }
    });

    mainWindow.on('closed', () => {
        mainWindow = null;
    });
}

ipcMain.on('confirm-close', () => {
    isForceClose = true;
    app.quit();
});

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

app.whenReady().then(() => {
    // Wait for the server to be ready before creating the window
    if (serverInstance.listening) {
        createWindow();
    } else {
        serverInstance.once('listening', () => {
            createWindow();
        });
    }
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});