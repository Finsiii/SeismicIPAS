const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const PORT = 3000;
const serverStartTime = Date.now();

// ════════════════════════════════════════════
//  DATABASE SETUP
// ════════════════════════════════════════════
const db = new Database('history.db');

// Create table if not exists
db.exec(`
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    mag REAL,
    level TEXT,
    temp REAL,
    ax REAL,
    ay REAL,
    az REAL,
    duration_ms INTEGER DEFAULT 0
  )
`);

// Migrate: add columns if they don't exist (safe for existing DB)
const columns = db.pragma('table_info(events)').map(c => c.name);
if (!columns.includes('ax')) db.exec('ALTER TABLE events ADD COLUMN ax REAL');
if (!columns.includes('ay')) db.exec('ALTER TABLE events ADD COLUMN ay REAL');
if (!columns.includes('az')) db.exec('ALTER TABLE events ADD COLUMN az REAL');
if (!columns.includes('duration_ms')) db.exec('ALTER TABLE events ADD COLUMN duration_ms INTEGER DEFAULT 0');

// ════════════════════════════════════════════
//  MIDDLEWARE
// ════════════════════════════════════════════
app.use(express.static(path.join(__dirname, '../frontend-react/dist')));

app.use(cors({
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'https://ipas.zerobits.tech'],
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    credentials: true
}));
app.use(bodyParser.json());

// ════════════════════════════════════════════
//  STATE
// ════════════════════════════════════════════
let latestData = {
    ax: 0, ay: 0, az: 1.0,
    temp: 25.0,
    mag: 1.0,
    mag_ema: 1.0,
    level: 'OK',
    alarm: false,
    uptime_s: 0,
    lastUpdate: 0
};

let clients = [];
let totalDataReceived = 0;
let eventStartTime = null; // Track event duration

// ════════════════════════════════════════════
//  HELPERS
// ════════════════════════════════════════════
function broadcast(data) {
    clients.forEach(client => client.res.write(`data: ${JSON.stringify(data)}\n\n`));
}

function clampNumber(val, min, max, fallback) {
    if (typeof val !== 'number' || isNaN(val)) return fallback;
    return Math.max(min, Math.min(max, val));
}

function validateSensorData(data) {
    return {
        ax: clampNumber(data.ax, -20, 20, 0),
        ay: clampNumber(data.ay, -20, 20, 0),
        az: clampNumber(data.az, -20, 20, 1.0),
        mag: clampNumber(data.mag, 0, 30, 1.0),
        mag_ema: clampNumber(data.mag_ema, 0, 30, 1.0),
        temp: clampNumber(data.temp, -40, 125, 25.0),
        level: ['NORMAL', 'WARN', 'ALERT'].includes(data.level) ? data.level : 'NORMAL',
        alarm: data.alarm === true,
        uptime_s: clampNumber(data.uptime_s, 0, 999999999, 0),
        event: data.event || 'HEARTBEAT'
    };
}

// ════════════════════════════════════════════
//  OFFLINE DETECTION
// ════════════════════════════════════════════
setInterval(() => {
    const isOffline = (Date.now() - latestData.lastUpdate) > 5000;
    if (isOffline && latestData.lastUpdate > 0) {
        broadcast({ ...latestData, online: false });
    }
}, 3000);

// ════════════════════════════════════════════
//  ROUTES
// ════════════════════════════════════════════
let lastAlarmState = false;

app.post('/api/data', (req, res) => {
    const validated = validateSensorData(req.body);
    latestData = { ...validated, lastUpdate: Date.now(), online: true };
    totalDataReceived++;

    broadcast(latestData);

    const isTrigger = validated.alarm || validated.level === 'WARN' || validated.level === 'ALERT';

    // Track event duration
    if (isTrigger && !lastAlarmState) {
        eventStartTime = Date.now();
    }

    if (!isTrigger && lastAlarmState && eventStartTime) {
        // Event just ended - calculate duration
        const duration = Date.now() - eventStartTime;
        eventStartTime = null;

        // Update the last event's duration
        try {
            const lastEvent = db.prepare('SELECT id FROM events ORDER BY id DESC LIMIT 1').get();
            if (lastEvent) {
                db.prepare('UPDATE events SET duration_ms = ? WHERE id = ?').run(duration, lastEvent.id);
            }
        } catch (e) {
            console.error("Duration Update Error:", e);
        }
    }

    if (isTrigger && !lastAlarmState) {
        try {
            const stmt = db.prepare('INSERT INTO events (mag, level, temp, ax, ay, az) VALUES (?, ?, ?, ?, ?, ?)');
            stmt.run(validated.mag, validated.level, validated.temp, validated.ax, validated.ay, validated.az);
            console.log(`[Event] ${validated.level} | MAG: ${validated.mag.toFixed(3)} | TEMP: ${validated.temp.toFixed(1)}°C`);
        } catch (e) {
            console.error("DB Error:", e);
        }
    }
    lastAlarmState = isTrigger;

    res.json({ ok: true, t: Date.now() });
});

// SSE Events Stream
app.get('/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const clientId = Date.now();
    clients.push({ id: clientId, res });

    res.write(`data: ${JSON.stringify({ ...latestData, online: (Date.now() - latestData.lastUpdate) < 5000 })}\n\n`);

    const intervalId = setInterval(() => {
        res.write(`: ping\n\n`);
    }, 15000);

    req.on('close', () => {
        clearInterval(intervalId);
        clients = clients.filter(c => c.id !== clientId);
    });
});

// Event History
app.get('/api/history', (req, res) => {
    try {
        const rows = db.prepare('SELECT * FROM events ORDER BY id DESC LIMIT 10').all();
        res.json(rows);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// ═══ NEW: Statistics Endpoint ═══
app.get('/api/stats', (req, res) => {
    try {
        const totalEvents = db.prepare('SELECT COUNT(*) as count FROM events').get();
        const peakAllTime = db.prepare('SELECT MAX(mag) as peak FROM events').get();

        // Today's stats (SQLite date comparison)
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const peakToday = db.prepare("SELECT MAX(mag) as peak FROM events WHERE timestamp >= datetime(?, 'unixepoch')").get(Math.floor(todayStart.getTime() / 1000));
        const eventsToday = db.prepare("SELECT COUNT(*) as count FROM events WHERE timestamp >= datetime(?, 'unixepoch')").get(Math.floor(todayStart.getTime() / 1000));

        const isDeviceOnline = (Date.now() - latestData.lastUpdate) < 5000;

        res.json({
            totalEvents: totalEvents?.count || 0,
            eventsToday: eventsToday?.count || 0,
            peakAllTime: peakAllTime?.peak || 0,
            peakToday: peakToday?.peak || 0,
            connectedClients: clients.length,
            serverUptime: Math.floor((Date.now() - serverStartTime) / 1000),
            deviceOnline: isDeviceOnline,
            deviceUptime: latestData.uptime_s || 0,
            totalPackets: totalDataReceived,
            lastTemp: latestData.temp || 25
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Device Status
app.get('/api/status', (req, res) => {
    const isOffline = (Date.now() - latestData.lastUpdate) > 5000;
    res.json({ ...latestData, online: !isOffline });
});

// Catch-All Handler for React SPA
app.get(/.*/, (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend-react/dist', 'index.html'));
});

// ════════════════════════════════════════════
//  START SERVER
// ════════════════════════════════════════════
app.listen(PORT, '0.0.0.0', () => {
    console.log('╔══════════════════════════════════════════╗');
    console.log(`║  IPAS Backend v2.0 on port ${PORT}           ║`);
    console.log('╠══════════════════════════════════════════╣');
    console.log(`║  API:  http://0.0.0.0:${PORT}/api/data       ║`);
    console.log(`║  SSE:  http://0.0.0.0:${PORT}/events         ║`);
    console.log(`║  Stats: http://0.0.0.0:${PORT}/api/stats     ║`);
    console.log('╚══════════════════════════════════════════╝');
});
