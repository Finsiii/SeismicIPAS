import { Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';

function relativeTime(timestamp) {
    const now = new Date();
    const isoTimestamp = String(timestamp).includes('Z') ? timestamp : timestamp + 'Z';
    const then = new Date(isoTimestamp);
    const diffMs = now - then;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 10) return 'Just now';
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    return `${diffDay}d ago`;
}

function magColor(mag) {
    if (mag >= 2.1) return 'text-red-600 bg-red-50';
    if (mag >= 1.55) return 'text-orange-600 bg-orange-50';
    return 'text-blue-600 bg-blue-50';
}

export function HistoryTable({ history }) {
    return (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            <div className="p-6 border-b border-slate-50 flex items-center justify-between">
                <h3 className="font-bold text-slate-800 flex items-center gap-2">
                    <Clock size={18} className="text-blue-500" />
                    Recent Activity
                </h3>
                <span className="text-xs font-bold bg-slate-100 px-2 py-1 rounded text-slate-500">Last 10 Events</span>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-400 font-semibold">
                        <tr>
                            <th className="px-6 py-3">Time</th>
                            <th className="px-6 py-3">Level</th>
                            <th className="px-6 py-3">Peak Mag</th>
                            <th className="px-6 py-3">Temp</th>
                            <th className="px-6 py-3 hidden sm:table-cell">Axes</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        <AnimatePresence mode="popLayout">
                            {history.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-8 text-center text-slate-400 italic">
                                        No seismic events recorded.
                                    </td>
                                </tr>
                            ) : (
                                history.map((row, i) => (
                                    <motion.tr
                                        key={row.id || i}
                                        initial={{ opacity: 0, x: -20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 20 }}
                                        transition={{ delay: i * 0.05 }}
                                        className="hover:bg-slate-50/80 transition-colors"
                                    >
                                        <td className="px-6 py-4 text-sm text-slate-500">
                                            <div className="font-medium">{relativeTime(row.timestamp)}</div>
                                            <div className="text-xs text-slate-400 font-mono">
                                                {new Date(String(row.timestamp).includes('Z') ? row.timestamp : row.timestamp + 'Z').toLocaleTimeString('id-ID', { hour12: false })}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={clsx(
                                                "px-2.5 py-1 rounded-lg text-xs font-bold",
                                                row.level === 'ALERT' ? "bg-red-100 text-red-600" : "bg-orange-100 text-orange-600"
                                            )}>
                                                {row.level}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={clsx(
                                                "font-bold text-sm px-2 py-0.5 rounded",
                                                magColor(row.mag)
                                            )}>
                                                {row.mag.toFixed(2)}g
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-slate-500 text-sm">
                                            {row.temp ? row.temp.toFixed(1) : 25}°C
                                        </td>
                                        <td className="px-6 py-4 hidden sm:table-cell">
                                            {row.ax != null ? (
                                                <div className="text-xs font-mono text-slate-400 space-x-2">
                                                    <span className="text-rose-500">X:{row.ax?.toFixed(2)}</span>
                                                    <span className="text-emerald-500">Y:{row.ay?.toFixed(2)}</span>
                                                    <span className="text-violet-500">Z:{row.az?.toFixed(2)}</span>
                                                </div>
                                            ) : (
                                                <span className="text-xs text-slate-300">—</span>
                                            )}
                                        </td>
                                    </motion.tr>
                                ))
                            )}
                        </AnimatePresence>
                    </tbody>
                </table>
            </div>
        </div>
    );
}
