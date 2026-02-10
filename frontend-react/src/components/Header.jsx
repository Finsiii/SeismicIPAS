import { Activity, Wifi, WifiOff, History } from 'lucide-react';
import clsx from 'clsx';

function formatUptime(seconds) {
    if (!seconds || seconds < 0) return '00:00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function Header({ connected, uptime, isPlaying, isAlert, latency }) {
    // Latency color: <100ms green, <500ms yellow, >500ms red
    const latencyColor = !connected ? 'bg-red-500' : latency < 100 ? 'bg-green-500' : latency < 500 ? 'bg-yellow-500' : 'bg-red-500';

    return (
        <header className="flex justify-between items-center bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
            <div className="flex items-center gap-4">
                <div className={clsx(
                    "w-12 h-12 rounded-2xl flex items-center justify-center transition-colors",
                    isAlert ? "bg-red-500 text-white animate-pulse" : "bg-blue-600 text-white"
                )}>
                    <Activity size={24} />
                </div>
                <div>
                    <h1 className="text-xl font-bold text-slate-900 tracking-tight">PROJECT IPAS</h1>
                    <p className="text-sm text-slate-500 flex items-center gap-2">
                        {connected ? <Wifi size={14} className="text-green-500" /> : <WifiOff size={14} className="text-red-500" />}
                        {connected ? "System Online" : "Reconnecting..."}
                        {connected && (
                            <span className="flex items-center gap-1 ml-1 text-xs">
                                <span className={clsx("w-1.5 h-1.5 rounded-full animate-pulse", latencyColor)}></span>
                                <span className="font-mono text-slate-400">{latency || 0}ms</span>
                            </span>
                        )}
                    </p>
                </div>
            </div>

            <div className="flex items-center gap-3">
                <div className="bg-slate-100 px-4 py-2 rounded-xl items-center gap-2 hidden sm:flex">
                    <History size={16} className="text-slate-400" />
                    <span className="font-mono font-bold text-slate-600 text-sm">
                        {formatUptime(uptime)}
                    </span>
                </div>
            </div>
        </header>
    );
}
