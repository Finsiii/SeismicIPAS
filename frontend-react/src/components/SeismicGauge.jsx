import { motion } from 'framer-motion';
import clsx from 'clsx';

export function SeismicGauge({ mag, level }) {
    const isAlert = level === 'ALERT';
    const isWarn = level === 'WARN';

    // Circular gauge calculations
    const maxMag = 3.0;
    const percentage = Math.min(mag / maxMag, 1);
    const radius = 80;
    const circumference = 2 * Math.PI * radius;
    const arcLength = circumference * 0.75; // 270 degrees
    const dashOffset = arcLength - (arcLength * percentage);

    const color = isAlert ? '#ef4444' : isWarn ? '#f97316' : '#3b82f6';
    const bgColor = isAlert ? 'rgba(239,68,68,0.1)' : isWarn ? 'rgba(249,115,22,0.1)' : 'rgba(59,130,246,0.1)';

    return (
        <div className="bg-white p-8 rounded-3xl shadow-lg border border-slate-100 flex flex-col items-center justify-center relative overflow-hidden h-72">
            <div className={clsx(
                "absolute inset-0 opacity-10 transition-colors duration-300",
                isAlert ? "bg-red-500" : isWarn ? "bg-orange-500" : "bg-blue-500"
            )} />

            <h2 className="text-slate-400 font-medium mb-2 uppercase text-xs tracking-wider relative z-10">Magnitude Intensity</h2>

            <div className="relative z-10 w-48 h-48 flex items-center justify-center">
                <svg viewBox="0 0 200 200" className="w-full h-full -rotate-[135deg]">
                    {/* Background arc */}
                    <circle
                        cx="100" cy="100" r={radius}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="12"
                        strokeDasharray={`${arcLength} ${circumference}`}
                        strokeLinecap="round"
                        className="text-slate-100"
                    />
                    {/* Active arc */}
                    <motion.circle
                        cx="100" cy="100" r={radius}
                        fill="none"
                        stroke={color}
                        strokeWidth="12"
                        strokeDasharray={`${arcLength} ${circumference}`}
                        strokeLinecap="round"
                        initial={{ strokeDashoffset: arcLength }}
                        animate={{ strokeDashoffset: dashOffset }}
                        transition={{ type: "spring", stiffness: 60, damping: 15 }}
                        style={{
                            filter: isAlert ? `drop-shadow(0 0 8px ${color})` : 'none'
                        }}
                    />
                </svg>

                {/* Center text */}
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className={clsx(
                        "text-5xl font-black tracking-tighter transition-colors duration-200",
                        isAlert ? "text-red-600" : isWarn ? "text-orange-500" : "text-slate-800"
                    )}>
                        {mag.toFixed(2)}
                    </span>
                    <span className="text-sm font-bold text-slate-400 -mt-1">g-force</span>
                </div>
            </div>

            {/* Level badge */}
            <div className={clsx(
                "mt-2 px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest relative z-10",
                isAlert ? "bg-red-100 text-red-600" : isWarn ? "bg-orange-100 text-orange-600" : "bg-blue-100 text-blue-600"
            )}>
                {level || 'NORMAL'}
            </div>
        </div>
    );
}
