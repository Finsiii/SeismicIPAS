import { useState } from 'react';
import { Activity, Users, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { AnimatePresence, motion } from 'framer-motion';

export function Navbar() {
    const [isOpen, setIsOpen] = useState(false);

    const team = [
        { code: 'AR', name: 'Alfino Raditya', color: 'bg-brand-100 text-brand-600' },
        { code: 'Z', name: 'Zalfan', color: 'bg-orange-100 text-orange-600' },
        { code: 'H', name: 'Hafix', color: 'bg-emerald-100 text-emerald-600' },
        { code: 'A', name: 'Azmi', color: 'bg-purple-100 text-purple-600' },
        { code: 'N', name: 'Naysila', color: 'bg-pink-100 text-pink-600' },
        { code: 'K', name: 'Kayla', color: 'bg-pink-100 text-pink-600' },
        { code: 'AN', name: 'Anin', color: 'bg-rose-100 text-rose-600' },
    ];

    return (
        <nav className="fixed top-0 w-full z-40 bg-white/70 backdrop-blur-md border-b border-white/50 shadow-sm">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16 items-center">
                    {/* Branding */}
                    <div className="flex items-center gap-3">
                        <div className="bg-orange-100 p-2 rounded-xl text-orange-600 shadow-sm">
                            <Activity size={24} />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-none">PROJECT IPAS</h1>
                            <p className="text-xs text-slate-500 font-medium">X RPL 1</p>
                        </div>
                    </div>

                    {/* Dropdown */}
                    <div className="relative" onMouseEnter={() => setIsOpen(true)} onMouseLeave={() => setIsOpen(false)}>
                        <button className="flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200 hover:border-brand-300 hover:shadow-md transition-all text-sm font-semibold text-slate-700">
                            <Users size={16} className="text-brand-600" />
                            <span>Kelompok 1</span>
                            <ChevronDown size={14} className={clsx("text-slate-400 transition-transform", isOpen && "rotate-180")} />
                        </button>

                        <AnimatePresence>
                            {isOpen && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                    className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden z-50"
                                >
                                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-100">
                                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">IPAS X RPL 1</p>
                                    </div>
                                    <ul className="py-2">
                                        {team.map((member, i) => (
                                            <li key={i} className="px-4 py-2 hover:bg-slate-50 flex items-center gap-3 text-sm text-slate-600">
                                                <div className={clsx("w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs", member.color)}>
                                                    {member.code}
                                                </div>
                                                {member.name}
                                            </li>
                                        ))}
                                    </ul>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>
                </div>
            </div>
        </nav>
    );
}
