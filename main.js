const { app, BrowserWindow, shell, ipcMain } = require('electron');
const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
// Optional Telegram -> WhatsApp bridge. It starts only when .env is configured.
require('dotenv').config({ path: path.join(__dirname, '.env') });
let TelegramBot;
let WhatsAppClient;
let LocalAuth;
let qrcode;
try {
    TelegramBot = require('node-telegram-bot-api');
    ({ Client: WhatsAppClient, LocalAuth } = require('whatsapp-web.js'));
    qrcode = require('qrcode-terminal');
} catch (error) {
    console.warn('Telegram/WhatsApp bridge modules are not installed:', error.message);
}

// --- LOCAL SERVER SETUP (Express & Socket.io) ---
const expressApp = express();
const server = http.createServer(expressApp);
const io = new Server(server, { cors: { origin: '*' } });

// Serve static files from the current directory so other devices can access it
expressApp.use(express.static(__dirname));

let currentQueue = []; // In-memory database

io.on('connection', (socket) => {
    console.log('A client connected');
    
    // Send initial queue state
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

server.listen(3000, '0.0.0.0', () => {
    console.log('Local Server running on http://localhost:3000');
});
// ------------------------------------------------

let mainWindow;
let isForceClose = false;
let telegramBot = null;
let whatsappClient = null;
let whatsappReady = false;

function startTelegramWhatsAppBridge() {
    const token = process.env.TELEGRAM_TOKEN;
    const groupId = process.env.WA_GROUP_ID;
    const allowedChatId = process.env.TELEGRAM_ALLOWED_CHAT_ID;

    if (!TelegramBot || !WhatsAppClient || !LocalAuth || !qrcode) return;
    if (!token || !groupId || !allowedChatId) {
        console.log('Bridge Telegram -> WhatsApp belum aktif. Isi TELEGRAM_TOKEN, WA_GROUP_ID, dan TELEGRAM_ALLOWED_CHAT_ID di .env.');
        return;
    }
    if (!groupId.endsWith('@g.us')) {
        console.error('WA_GROUP_ID tidak valid. Format harus berakhiran @g.us.');
        return;
    }

    telegramBot = new TelegramBot(token, { polling: true });
    whatsappClient = new WhatsAppClient({
        authStrategy: new LocalAuth({ dataPath: path.join(app.getPath('userData'), '.wwebjs_auth') }),
        puppeteer: { args: ['--no-sandbox', '--disable-setuid-sandbox'] }
    });

    whatsappClient.on('qr', (qr) => {
        qrcode.generate(qr, { small: true });
        console.log('Scan QR WhatsApp melalui Perangkat Tertaut.');
    });

    whatsappClient.on('ready', async () => {
        try {
            const chat = await whatsappClient.getChatById(groupId);
            if (!chat.isGroup) throw new Error('ID tujuan bukan grup WhatsApp.');
            whatsappReady = true;
            console.log(`Bridge aktif: ${chat.name}`);
        } catch (error) {
            whatsappReady = false;
            console.error('Grup WhatsApp tidak ditemukan:', error.message);
        }
    });

    whatsappClient.on('disconnected', (reason) => {
        whatsappReady = false;
        console.warn('WhatsApp bridge terputus:', reason);
    });

    telegramBot.on('polling_error', (error) => {
        console.error('Telegram polling error:', error.message);
    });

    // Register once, outside WhatsApp ready, so reconnects do not duplicate sends.
    telegramBot.on('message', async (message) => {
        const chatId = String(message.chat.id);
        if (chatId !== String(allowedChatId)) {
            await telegramBot.sendMessage(message.chat.id, 'Anda tidak memiliki izin menggunakan bridge ini.');
            return;
        }
        if (!message.text || !message.text.trim()) {
            await telegramBot.sendMessage(message.chat.id, 'Kirim pesan berupa teks.');
            return;
        }
        if (!whatsappReady) {
            await telegramBot.sendMessage(message.chat.id, 'WhatsApp belum siap atau sedang terputus.');
            return;
        }

        try {
            await whatsappClient.sendMessage(groupId, `*Diteruskan dari Telegram:*
${message.text.trim()}`);
            await telegramBot.sendMessage(message.chat.id, 'Pesan berhasil diteruskan ke grup WhatsApp.');
            console.log(`[Telegram -> WhatsApp] ${message.text.trim()}`);
        } catch (error) {
            console.error('Gagal meneruskan pesan ke WhatsApp:', error.message);
            await telegramBot.sendMessage(message.chat.id, 'Gagal meneruskan pesan ke WhatsApp.');
        }
    });

    whatsappClient.initialize();
}

async function stopTelegramWhatsAppBridge() {
    if (telegramBot) {
        await telegramBot.stopPolling().catch(() => {});
        telegramBot = null;
    }
    if (whatsappClient) {
        await whatsappClient.destroy().catch(() => {});
        whatsappClient = null;
    }
}

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        title: "Pemanggil Siswa - SD Priangan Istiqamah",
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            webSecurity: false,
            autoplayPolicy: 'no-user-gesture-required'
        },
        autoHideMenuBar: true
    });

    // Handle Google TTS headers for Electron
    mainWindow.webContents.session.webRequest.onBeforeSendHeaders((details, callback) => {
        details.requestHeaders['User-Agent'] = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';
        callback({ cancel: false, requestHeaders: details.requestHeaders });
    });

    mainWindow.loadFile('index.html');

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

// Allow autoplay without user gesture requirements for desktop app
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

app.whenReady().then(() => {
    createWindow();
    startTelegramWhatsAppBridge();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
});

app.on('before-quit', () => {
    stopTelegramWhatsAppBridge();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
