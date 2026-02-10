import { useRef, useEffect, useCallback } from 'react';
import clsx from 'clsx';

const BUFFER_SIZE = 300; // ~30 seconds at 10Hz
const GRID_LINES = 5;

export function Seismograph({ mag, level }) {
    const canvasRef = useRef(null);
    const dataRef = useRef(new Array(BUFFER_SIZE).fill(1.0));
    const animFrameRef = useRef(null);

    // Push new data point
    useEffect(() => {
        dataRef.current.push(mag);
        if (dataRef.current.length > BUFFER_SIZE) {
            dataRef.current.shift();
        }
    }, [mag]);

    const draw = useCallback(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();

        // Handle HiDPI
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);

        const W = rect.width;
        const H = rect.height;
        const data = dataRef.current;

        // Background
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, W, H);

        // Grid lines
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.lineWidth = 1;
        for (let i = 1; i < GRID_LINES; i++) {
            const y = (H / GRID_LINES) * i;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(W, y);
            ctx.stroke();
        }

        // Vertical grid (time markers)
        const timeMarks = 6;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.3)';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        for (let i = 0; i <= timeMarks; i++) {
            const x = (W / timeMarks) * i;
            ctx.beginPath();
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.06)';
            ctx.moveTo(x, 0);
            ctx.lineTo(x, H);
            ctx.stroke();
            const secAgo = Math.round(((timeMarks - i) / timeMarks) * 30);
            if (secAgo > 0) {
                ctx.fillText(`-${secAgo}s`, x, H - 6);
            }
        }

        // Y-axis labels
        const maxVal = 3.0;
        ctx.fillStyle = 'rgba(148, 163, 184, 0.4)';
        ctx.textAlign = 'left';
        ctx.font = '10px monospace';
        for (let i = 0; i <= GRID_LINES; i++) {
            const val = (maxVal / GRID_LINES) * (GRID_LINES - i);
            const y = (H / GRID_LINES) * i;
            ctx.fillText(`${val.toFixed(1)}g`, 4, y + 12);
        }

        // Threshold lines
        // WARN threshold (~1.55g)
        const warnY = H - (1.55 / maxVal) * H;
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.4)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, warnY);
        ctx.lineTo(W, warnY);
        ctx.stroke();

        // ALERT threshold (~2.1g)
        const alertY = H - (2.1 / maxVal) * H;
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
        ctx.beginPath();
        ctx.moveTo(0, alertY);
        ctx.lineTo(W, alertY);
        ctx.stroke();
        ctx.setLineDash([]);

        // Main waveform line
        const gradient = ctx.createLinearGradient(0, 0, W, 0);
        gradient.addColorStop(0, 'rgba(59, 130, 246, 0.3)');
        gradient.addColorStop(0.7, level === 'ALERT' ? '#ef4444' : level === 'WARN' ? '#f97316' : '#3b82f6');
        gradient.addColorStop(1, level === 'ALERT' ? '#ef4444' : level === 'WARN' ? '#f97316' : '#3b82f6');

        ctx.strokeStyle = gradient;
        ctx.lineWidth = 2;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.beginPath();

        for (let i = 0; i < data.length; i++) {
            const x = (i / (data.length - 1)) * W;
            const y = H - (Math.min(data[i], maxVal) / maxVal) * H;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Fill area under the line
        const fillGradient = ctx.createLinearGradient(0, 0, 0, H);
        fillGradient.addColorStop(0, level === 'ALERT' ? 'rgba(239, 68, 68, 0.15)' : level === 'WARN' ? 'rgba(249, 115, 22, 0.15)' : 'rgba(59, 130, 246, 0.15)');
        fillGradient.addColorStop(1, 'rgba(15, 23, 42, 0)');

        ctx.lineTo(W, H);
        ctx.lineTo(0, H);
        ctx.closePath();
        ctx.fillStyle = fillGradient;
        ctx.fill();

        // Glow dot at the latest point
        const lastVal = data[data.length - 1];
        const lastY = H - (Math.min(lastVal, maxVal) / maxVal) * H;
        const dotColor = level === 'ALERT' ? '#ef4444' : level === 'WARN' ? '#f97316' : '#3b82f6';

        ctx.beginPath();
        ctx.arc(W - 1, lastY, 4, 0, Math.PI * 2);
        ctx.fillStyle = dotColor;
        ctx.fill();

        // Glow effect
        ctx.beginPath();
        ctx.arc(W - 1, lastY, 8, 0, Math.PI * 2);
        ctx.fillStyle = dotColor.replace(')', ', 0.3)').replace('rgb', 'rgba');
        ctx.fill();

        animFrameRef.current = requestAnimationFrame(draw);
    }, [level]);

    useEffect(() => {
        animFrameRef.current = requestAnimationFrame(draw);
        return () => {
            if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
        };
    }, [draw]);

    return (
        <div className="bg-white rounded-3xl shadow-lg border border-slate-100 overflow-hidden">
            <div className="p-6 pb-3 flex items-center justify-between">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <span className={clsx(
                        "w-2.5 h-2.5 rounded-full animate-pulse",
                        level === 'ALERT' ? "bg-red-500" : level === 'WARN' ? "bg-orange-500" : "bg-blue-500"
                    )}></span>
                    Live Seismograph
                </h3>
                <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
                    <span className="flex items-center gap-1">
                        <span className="w-3 h-0.5 bg-orange-400 inline-block"></span> WARN
                    </span>
                    <span className="flex items-center gap-1">
                        <span className="w-3 h-0.5 bg-red-400 inline-block"></span> ALERT
                    </span>
                </div>
            </div>
            <canvas
                ref={canvasRef}
                className="w-full h-48"
                style={{ display: 'block' }}
            />
        </div>
    );
}
