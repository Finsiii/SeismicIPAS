import { useState, useEffect } from 'react';
import { Activity, TrendingUp, Wifi, WifiOff, Clock, Thermometer, BarChart3, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import clsx from 'clsx';

function AnimatedNumber({ value, decimals = 0, suffix = '' }) {
    const [display, setDisplay] = useState(0);

    useEffect(() => {
        const start = display;
        const end = value;
        const duration = 600;
        const startTime = Date.now();

        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
            setDisplay(start + (end - start) * eased);
            if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
    }, [value]);

    return <>{display.toFixed(decimals)}{suffix}</>;
}

function formatUptime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function StatCard({ icon: Icon, label, value, color, subtext }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={clsx(
                "bg-white rounded-2xl p-5 shadow-sm border border-slate-100",
                "hover:shadow-md transition-shadow duration-300"
            )}
        >
            <div className="flex items-start justify-between mb-3">
                <div className={clsx("p-2.5 rounded-xl", color)}>
                    <Icon size={20} />
                </div>
            </div>
            <div className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">
                {value}
            </div>
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                {label}
            </div>
            {subtext && (
                <div className="text-xs text-slate-500 mt-1 font-medium">{subtext}</div>
            )}
        </motion.div>
    );
}

export function StatsCards({ stats, connected }) {
    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
                icon={Zap}
                label="Events Today"
                value={<AnimatedNumber value={stats.eventsToday || 0} />}
                color="bg-blue-100 text-blue-600"
                subtext={`${stats.totalEvents || 0} total`}
            />
            <StatCard
                icon={TrendingUp}
                label="Peak Today"
                value={<><AnimatedNumber value={stats.peakToday || 0} decimals={2} suffix="g" /></>}
                color={
                    (stats.peakToday || 0) > 2.1
                        ? "bg-red-100 text-red-600"
                        : (stats.peakToday || 0) > 1.55
                            ? "bg-orange-100 text-orange-600"
                            : "bg-emerald-100 text-emerald-600"
                }
                subtext={`All-time: ${(stats.peakAllTime || 0).toFixed(2)}g`}
            />
            <StatCard
                icon={connected ? Wifi : WifiOff}
                label="Device Status"
                value={
                    <span className="flex items-center gap-2">
                        <span className={clsx(
                            "w-2.5 h-2.5 rounded-full",
                            stats.deviceOnline ? "bg-green-500 animate-pulse" : "bg-red-500"
                        )}></span>
                        {stats.deviceOnline ? 'Online' : 'Offline'}
                    </span>
                }
                color={stats.deviceOnline ? "bg-green-100 text-green-600" : "bg-red-100 text-red-600"}
                subtext={<><Thermometer size={10} className="inline mr-1" />{(stats.lastTemp || 25).toFixed(1)}°C</>}
            />
            <StatCard
                icon={Clock}
                label="Server Uptime"
                value={formatUptime(stats.serverUptime || 0)}
                color="bg-purple-100 text-purple-600"
                subtext={`${stats.connectedClients || 0} viewer(s)`}
            />
        </div>
    );
}
