import { useState, useEffect, useRef } from 'react';

const BASE_URL = '';

export function useSeismicData({ startAlarm, sustainAlarmStop }) {
    const [data, setData] = useState({
        mag: 0, ax: 0, ay: 0, az: 1.0,
        temp: 0, level: 'NORMAL', alarm: false, uptime_s: 0
    });
    const [connected, setConnected] = useState(false);
    const [history, setHistory] = useState([]);
    const [stats, setStats] = useState({
        totalEvents: 0, eventsToday: 0,
        peakAllTime: 0, peakToday: 0,
        connectedClients: 0, serverUptime: 0,
        deviceOnline: false, deviceUptime: 0,
        totalPackets: 0, lastTemp: 25
    });
    const [latency, setLatency] = useState(0);
    const lastEventTimeRef = useRef(Date.now());

    // Refs for callbacks
    const startAlarmRef = useRef(startAlarm);
    const sustainAlarmStopRef = useRef(sustainAlarmStop);

    useEffect(() => {
        startAlarmRef.current = startAlarm;
        sustainAlarmStopRef.current = sustainAlarmStop;
    }, [startAlarm, sustainAlarmStop]);

    // SSE Connection
    useEffect(() => {
        let evtSource;
        try {
            evtSource = new EventSource(`${BASE_URL}/events`, { withCredentials: true });

            evtSource.onopen = () => setConnected(true);

            evtSource.onmessage = (e) => {
                try {
                    const parsed = JSON.parse(e.data);
                    setData(parsed);

                    // Calculate latency from SSE event timing
                    const now = Date.now();
                    setLatency(Math.max(0, now - lastEventTimeRef.current));
                    lastEventTimeRef.current = now;

                    // Audio logic
                    if (parsed.alarm) {
                        if (startAlarmRef.current) startAlarmRef.current();
                    } else {
                        if (sustainAlarmStopRef.current) sustainAlarmStopRef.current();
                    }
                } catch (err) { console.error(err); }
            };

            evtSource.onerror = () => setConnected(false);
        } catch (e) { console.error(e); }

        return () => { if (evtSource) evtSource.close(); };
    }, []);

    // Fetch History
    useEffect(() => {
        const fetchHist = async () => {
            try {
                const res = await fetch(`${BASE_URL}/api/history`);
                const json = await res.json();
                setHistory(json);
            } catch (e) { }
        };

        fetchHist();
        const intv = setInterval(fetchHist, 5000);
        return () => clearInterval(intv);
    }, []);

    // Fetch Stats
    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch(`${BASE_URL}/api/stats`);
                const json = await res.json();
                setStats(json);
            } catch (e) { }
        };

        fetchStats();
        const intv = setInterval(fetchStats, 5000);
        return () => clearInterval(intv);
    }, []);

    return { data, connected, history, stats, latency };
}
