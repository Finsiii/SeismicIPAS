import { Leaf, ShieldCheck, Zap } from 'lucide-react';

export function EducationSection() {
    return (
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-[2.5rem] p-8 md:p-12 text-white relative overflow-hidden shadow-2xl mt-12">
            {/* Decorative Circles */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-brand-500 rounded-full blur-[100px] opacity-20 -mr-16 -mt-16"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-500 rounded-full blur-[100px] opacity-20 -ml-16 -mb-16"></div>

            <div className="relative z-10 grid md:grid-cols-2 gap-12 items-center">
                <div className="space-y-6">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold text-brand-200 uppercase tracking-widest backdrop-blur-md">
                        <span className="w-2 h-2 rounded-full bg-brand-400 animate-pulse"></span>
                        IPAS Education Phase
                    </div>
                    <h2 className="text-4xl md:text-5xl font-black tracking-tight leading-tight">
                        Menuju Kota <br />
                        <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-teal-400">Bebas Polusi</span>
                    </h2>
                    <p className="text-lg text-slate-300 leading-relaxed">
                        Kota masa depan bukan hanya tentang teknologi canggih, tapi tentang udara yang kita hirup.
                        Integrasi sensor IoT (seperti Seismic Watch) adalah langkah awal menuju <strong>Smart Environment</strong> yang responsif terhadap bencana dan kualitas lingkungan.
                    </p>

                    <div className="grid grid-cols-2 gap-6 pt-6">
                        <div>
                            <div className="text-3xl font-bold text-brand-400 mb-1">45%</div>
                            <div className="text-sm text-slate-400">Reduksi Emisi Karbon dengan AI Smart Traffic</div>
                        </div>
                        <div>
                            <div className="text-3xl font-bold text-teal-400 mb-1">24/7</div>
                            <div className="text-sm text-slate-400">Monitoring Sensor Lingkungan Real-time</div>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="bg-white/5 backdrop-blur-sm border border-white/10 p-6 rounded-2xl hover:bg-white/10 transition duration-300">
                        <div className="flex gap-4">
                            <div className="p-3 bg-teal-500/20 rounded-xl text-teal-400 h-fit">
                                <Leaf size={24} />
                            </div>
                            <div>
                                <h4 className="font-bold text-lg mb-2">Mengapa Kita Harus Peduli?</h4>
                                <p className="text-sm text-slate-300">Polusi udara adalah "silent killer". Dengan menjaga kualitas udara, kita mengurangi risiko penyakit pernapasan dan memperpanjang harapan hidup komunitas.</p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-white/5 backdrop-blur-sm border border-white/10 p-6 rounded-2xl hover:bg-white/10 transition duration-300">
                        <div className="flex gap-4">
                            <div className="p-3 bg-brand-500/20 rounded-xl text-brand-400 h-fit">
                                <ShieldCheck size={24} />
                            </div>
                            <div>
                                <h4 className="font-bold text-lg mb-2">Peran Teknologi IoT</h4>
                                <p className="text-sm text-slate-300">Sensor mendeteksi anomali (gempa, asap, gas) secara dini, memberikan waktu evakuasi emas, dan memicu sistem mitigasi otomatis.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
