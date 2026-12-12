
'use strict';

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const Database = require('better-sqlite3');
const path = require('path');

const CONFIG = Object.freeze({
    PORT: 3000,
    HOST: '0.0.0.0',
    DB_PATH: path.resolve('history.db'),
    FRONTEND_PATH: path.join(__dirname, '../frontend-react/dist'),
    OFFLINE_TIMEOUT: 5000,
    OFFLINE_CHECK_INTERVAL: 1000,
    SSE_PING_INTERVAL: 15000,
    SSE_MAX_BUFFER: 65536,
    SSE_MAX_CLIENTS: 200,
    HISTORY_LIMIT: 10,
    BODY_LIMIT: '16kb',
    SHUTDOWN_TIMEOUT: 10000,
    ALLOWED_ORIGINS: [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'https://ipas.zerobits.tech'
    ]
});

const app = express();
const serverStartTime = Date.now();

app.disable('x-powered-by');

const logger = {
    info(message) {
        console.log(`[${new Date().toISOString()}] [INFO] ${message}`);
    },

    warn(message) {
        console.warn(`[${new Date().toISOString()}] [WARN] ${message}`);
    },

    error(message, error) {
        console.error(
            `[${new Date().toISOString()}] [ERROR] ${message}`,
            error?.stack || error || ''
        );
    }
};

const db = new Database(CONFIG.DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('busy_timeout = 5000');
db.pragma('foreign_keys = ON');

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

const migrateDatabase = db.transaction(() => {
    const columns = new Set(
        db.pragma('table_info(events)').map(column => column.name)
    );

    const migrations = {
        ax: 'REAL',
        ay: 'REAL',
        az: 'REAL',
        duration_ms: 'INTEGER DEFAULT 0'
    };

    for (const [column, type] of Object.entries(migrations)) {
        if (!columns.has(column)) {
            db.exec(`ALTER TABLE events ADD COLUMN ${column} ${type}`);
            logger.info(`Database migration: ${column}`);
        }
    }

    db.exec(`
        CREATE INDEX IF NOT EXISTS idx_events_timestamp
        ON events(timestamp)
    `);
});

migrateDatabase();

const queries = {
    insertEvent: db.prepare(`
        INSERT INTO events (
            mag, level, temp, ax, ay, az
        ) VALUES (?, ?, ?, ?, ?, ?)
    `),

    updateDuration: db.prepare(`
        UPDATE events
        SET duration_ms = ?
        WHERE id = ?
    `),

    history: db.prepare(`
        SELECT *
        FROM events
        ORDER BY id DESC
        LIMIT ?
    `),

    allTimeStats: db.prepare(`
        SELECT
            COUNT(*) AS count,
            COALESCE(MAX(mag), 0) AS peak
        FROM events
    `),

    todayStats: db.prepare(`
        SELECT
            COUNT(*) AS count,
            COALESCE(MAX(mag), 0) AS peak
        FROM events
        WHERE timestamp >= datetime(?, 'unixepoch')
    `)
};

const readStats = db.transaction(todayStart => ({
    allTime: queries.allTimeStats.get(),
    today: queries.todayStats.get(todayStart)
}));

app.use(cors({
    origin: CONFIG.ALLOWED_ORIGINS,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    credentials: true
}));

app.use(bodyParser.json({
    limit: CONFIG.BODY_LIMIT,
    strict: true
}));

app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (req.path.startsWith('/api/') || req.path === '/events') {
        res.setHeader('Cache-Control', 'no-store');
    }

    next();
});

let latestData = {
    ax: 0,
    ay: 0,
    az: 1.0,
    temp: 25.0,
    mag: 1.0,
    mag_ema: 1.0,
    level: 'OK',
    alarm: false,
    uptime_s: 0,
    lastUpdate: 0,
    online: false
};

let totalDataReceived = 0;
let lastAlarmState = false;
let lastOnlineState = false;
let activeEvent = null;
let shuttingDown = false;
let nextClientId = 0;

const clients = new Map();
const sockets = new Set();

const validLevels = new Set([
    'NORMAL',
    'WARN',
    'ALERT'
]);

function clampNumber(value, min, max, fallback) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return fallback;
    }

    return Math.min(max, Math.max(min, value));
}

function validateSensorData(data) {
    return {
        ax: clampNumber(data.ax, -20, 20, 0),
        ay: clampNumber(data.ay, -20, 20, 0),
        az: clampNumber(data.az, -20, 20, 1.0),
        mag: clampNumber(data.mag, 0, 30, 1.0),
        mag_ema: clampNumber(data.mag_ema, 0, 30, 1.0),
        temp: clampNumber(data.temp, -40, 125, 25.0),

        level: validLevels.has(data.level)
            ? data.level
            : 'NORMAL',

        alarm: data.alarm === true,

        uptime_s: clampNumber(
            data.uptime_s,
            0,
            999999999,
            0
        ),

        event: typeof data.event === 'string' && data.event.length
            ? data.event.slice(0, 128)
            : 'HEARTBEAT'
    };
}

function isDeviceOnline(now = Date.now()) {
    return latestData.lastUpdate > 0 &&
        now - latestData.lastUpdate < CONFIG.OFFLINE_TIMEOUT;
}

function getDeviceStatus() {
    return {
        ...latestData,
        online: isDeviceOnline()
    };
}

function removeClient(id, destroy = false) {
    const client = clients.get(id);

    if (!client) return;

    clients.delete(id);

    if (destroy && !client.res.destroyed) {
        client.res.destroy();
    }
}

function safeWrite(client, message) {
    const { id, res } = client;

    if (res.destroyed || res.writableEnded || !res.writable) {
        removeClient(id);
        return false;
    }

    if (
        res.writableLength + Buffer.byteLength(message) >
        CONFIG.SSE_MAX_BUFFER
    ) {
        logger.warn(`SSE client ${id} exceeded buffer limit`);
        removeClient(id, true);
        return false;
    }

    try {
        res.write(message);
        return true;
    } catch (error) {
        removeClient(id, true);
        return false;
    }
}

function broadcast(data) {
    if (!clients.size) return;

    const message = `data: ${JSON.stringify(data)}\n\n`;

    for (const client of clients.values()) {
        safeWrite(client, message);
    }
}

function processEvent(data, now) {
    const isTrigger =
        data.alarm ||
        data.level === 'WARN' ||
        data.level === 'ALERT';

    if (isTrigger && !lastAlarmState) {
        try {
            const result = queries.insertEvent.run(
                data.mag,
                data.level,
                data.temp,
                data.ax,
                data.ay,
                data.az
            );

            activeEvent = {
                id: result.lastInsertRowid,
                startedAt: now
            };

            lastAlarmState = true;

            logger.info(
                `Event #${activeEvent.id} | ` +
                `${data.level} | ` +
                `MAG: ${data.mag.toFixed(3)} | ` +
                `TEMP: ${data.temp.toFixed(1)}°C`
            );
        } catch (error) {
            logger.error('Failed to record event', error);
        }

        return;
    }

    if (!isTrigger && lastAlarmState) {
        if (!activeEvent) {
            lastAlarmState = false;
            return;
        }

        const duration = Math.max(
            0,
            now - activeEvent.startedAt
        );

        try {
            queries.updateDuration.run(
                duration,
                activeEvent.id
            );

            logger.info(
                `Event #${activeEvent.id} completed | ` +
                `Duration: ${duration}ms`
            );

            activeEvent = null;
            lastAlarmState = false;
        } catch (error) {
            logger.error('Failed to update event duration', error);
        }
    }
}

const offlineTimer = setInterval(() => {
    const online = isDeviceOnline();

    if (online === lastOnlineState) return;

    lastOnlineState = online;

    latestData = {
        ...latestData,
        online
    };

    broadcast(latestData);

    if (!online) {
        logger.warn('Seismic device disconnected');
    }
}, CONFIG.OFFLINE_CHECK_INTERVAL);

const heartbeatTimer = setInterval(() => {
    for (const client of clients.values()) {
        safeWrite(client, ': ping\n\n');
    }
}, CONFIG.SSE_PING_INTERVAL);

offlineTimer.unref();
heartbeatTimer.unref();

app.post('/api/data', (req, res) => {
    if (shuttingDown) {
        return res.status(503).json({
            error: 'Server is shutting down'
        });
    }

    if (
        !req.body ||
        typeof req.body !== 'object' ||
        Array.isArray(req.body) ||
        Object.keys(req.body).length === 0
    ) {
        return res.status(400).json({
            error: 'Invalid sensor payload'
        });
    }

    const now = Date.now();
    const validated = validateSensorData(req.body);
    const wasOnline = isDeviceOnline(now);

    latestData = {
        ...validated,
        lastUpdate: now,
        online: true
    };

    totalDataReceived++;
    lastOnlineState = true;

    if (!wasOnline) {
        logger.info('Seismic device connected');
    }

    broadcast(latestData);
    processEvent(validated, now);

    return res.json({
        ok: true,
        t: Date.now()
    });
});

app.get('/events', (req, res) => {
    if (shuttingDown || clients.size >= CONFIG.SSE_MAX_CLIENTS) {
        return res.status(503).json({
            error: 'SSE service temporarily unavailable'
        });
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    req.socket.setKeepAlive(true);
    req.socket.setNoDelay(true);
    req.socket.setTimeout(0);

    res.flushHeaders();

    const id = ++nextClientId;

    const client = {
        id,
        res
    };

    clients.set(id, client);

    res.once('close', () => removeClient(id));
    res.once('finish', () => removeClient(id));
    res.once('error', () => removeClient(id, true));

    safeWrite(client, 'retry: 3000\n\n');

    safeWrite(
        client,
        `data: ${JSON.stringify(getDeviceStatus())}\n\n`
    );
});

app.get('/api/history', (req, res) => {
    try {
        const rows = queries.history.all(CONFIG.HISTORY_LIMIT);

        return res.json(rows);
    } catch (error) {
        logger.error('Failed to retrieve event history', error);

        return res.status(500).json({
            error: 'Failed to retrieve event history'
        });
    }
});

app.get('/api/stats', (req, res) => {
    try {
        const todayStart = new Date();

        todayStart.setHours(0, 0, 0, 0);

        const { allTime, today } = readStats(
            Math.floor(todayStart.getTime() / 1000)
        );

        return res.json({
            totalEvents: allTime.count ?? 0,
            eventsToday: today.count ?? 0,
            peakAllTime: allTime.peak ?? 0,
            peakToday: today.peak ?? 0,
            connectedClients: clients.size,

            serverUptime: Math.max(
                0,
                Math.floor((Date.now() - serverStartTime) / 1000)
            ),

            deviceOnline: isDeviceOnline(),
            deviceUptime: latestData.uptime_s ?? 0,
            totalPackets: totalDataReceived,
            lastTemp: latestData.temp ?? 25
        });
    } catch (error) {
        logger.error('Failed to retrieve statistics', error);

        return res.status(500).json({
            error: 'Failed to retrieve statistics'
        });
    }
});

app.get('/api/status', (req, res) => {
    return res.json(getDeviceStatus());
});

app.use('/api', (req, res) => {
    return res.status(404).json({
        error: 'API endpoint not found'
    });
});

app.use(express.static(CONFIG.FRONTEND_PATH));

app.get(/.*/, (req, res, next) => {
    res.sendFile(
        path.join(CONFIG.FRONTEND_PATH, 'index.html'),
        error => {
            if (error) next(error);
        }
    );
});

app.use((req, res) => {
    return res.status(404).json({
        error: 'Resource not found'
    });
});

app.use((error, req, res, next) => {
    if (res.headersSent) {
        return next(error);
    }

    if (error.type === 'entity.parse.failed') {
        return res.status(400).json({
            error: 'Invalid JSON payload'
        });
    }

    if (error.type === 'entity.too.large') {
        return res.status(413).json({
            error: 'Payload too large'
        });
    }

    const status =
        Number.isInteger(error.status) &&
        error.status >= 400 &&
        error.status <= 599
            ? error.status
            : 500;

    if (status >= 500) {
        logger.error(`${req.method} ${req.path}`, error);
    }

    return res.status(status).json({
        error: status === 404
            ? 'Resource not found'
            : status >= 500
                ? 'Internal server error'
                : 'Invalid request'
    });
});

const server = app.listen(CONFIG.PORT, CONFIG.HOST, () => {
    console.log('');
    console.log('╔══════════════════════════════════════════════╗');
    console.log('║             SEISMIC IPAS v3.0                ║');
    console.log('╠══════════════════════════════════════════════╣');
    console.log('║  Server    : ONLINE                          ║');
    console.log('║  Database  : SQLite WAL                      ║');
    console.log('║  Stream    : Server-Sent Events              ║');
    console.log('║  Port      : 3000                            ║');
    console.log('╚══════════════════════════════════════════════╝');
    console.log('');

    logger.info(`Server listening on ${CONFIG.HOST}:${CONFIG.PORT}`);
    logger.info(`Database: ${CONFIG.DB_PATH}`);
    logger.info('Waiting for sensor data...');
});

server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;
server.requestTimeout = 30000;

server.on('connection', socket => {
    sockets.add(socket);

    socket.once('close', () => {
        sockets.delete(socket);
    });
});

server.on('error', error => {
    logger.error('HTTP server error', error);
    shutdown('SERVER_ERROR', 1);
});

function shutdown(signal, exitCode = 0) {
    if (shuttingDown) return;

    shuttingDown = true;

    logger.info(`Shutdown initiated: ${signal}`);

    clearInterval(offlineTimer);
    clearInterval(heartbeatTimer);

    for (const client of clients.values()) {
        removeClient(client.id, true);
    }

    const forceTimer = setTimeout(() => {
        logger.warn('Forcing remaining connections to close');

        for (const socket of sockets) {
            socket.destroy();
        }

        try {
            if (db.open) db.close();
        } catch (error) {
            logger.error('Database close failed', error);
        }

        process.exit(1);
    }, CONFIG.SHUTDOWN_TIMEOUT);

    forceTimer.unref();

    server.close(error => {
        clearTimeout(forceTimer);

        if (error) {
            logger.error('Server close failed', error);
            exitCode = 1;
        }

        try {
            if (db.open) {
                db.pragma('wal_checkpoint(PASSIVE)');
                db.close();
            }
        } catch (error) {
            logger.error('Database close failed', error);
            exitCode = 1;
        }

        logger.info('Server stopped');

        process.exit(exitCode);
    });

    server.closeIdleConnections?.();
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));

process.on('uncaughtException', error => {
    logger.error('Uncaught exception', error);
    shutdown('UNCAUGHT_EXCEPTION', 1);
});

process.on('unhandledRejection', reason => {
    logger.error('Unhandled rejection', reason);
    shutdown('UNHANDLED_REJECTION', 1);
});
