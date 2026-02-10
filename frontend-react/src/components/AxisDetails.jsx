import { Thermometer } from 'lucide-react';
import { motion } from 'framer-motion';

const InputRow = ({ label, value, color }) => (
    <div className="space-y-1">
        <div className="flex justify-between text-sm font-medium text-slate-500">
            <span>{label}</span>
            <span className="text-slate-900 font-bold">{value.toFixed(2)}g</span>
        </div>
        <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
                animate={{ width: `${Math.min(Math.abs(value) / 2 * 100, 100)}%` }}
                className={`h-full ${color}`}
            />
        </div>
    </div>
);

export function AxisDetails({ data }) {
    return (
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 grid grid-cols-1 gap-4 h-64">
            <InputRow label="X-Axis" value={data.ax} color="bg-rose-500" />
            <InputRow label="Y-Axis" value={data.ay} color="bg-emerald-500" />
            <InputRow label="Z-Axis" value={data.az} color="bg-violet-500" />
            <div className="mt-auto pt-4 border-t border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-2 text-slate-500">
                    <Thermometer size={18} />
                    <span className="font-medium">Temperature</span>
                </div>
                <span className="text-2xl font-bold text-slate-700">{(data.temp || 25).toFixed(1)}°C</span>
            </div>
        </div>
    );
}
