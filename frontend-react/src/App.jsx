import { AlertTriangle, History, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import clsx from 'clsx';
import { useState, useEffect } from 'react';

// Hooks
import { useAudioAlarm } from './hooks/useAudioAlarm';
import { useSeismicData } from './hooks/useSeismicData';

// Components
import { Header } from './components/Header';
import { Navbar } from './components/Navbar';
import { EducationSection } from './components/EducationSection';
import { SeismicGauge } from './components/SeismicGauge';
import { AxisDetails } from './components/AxisDetails';
import { HistoryTable } from './components/HistoryTable';
import { City3D } from './components/City3D';
import { Seismograph } from './components/Seismograph';
import { StatsCards } from './components/StatsCards';
import { Footer } from './components/Footer';

function App() {
  const { startAlarm, stopAlarm, sustainAlarmStop, isPlaying, isUnlocked } = useAudioAlarm();
  const { data, connected, history, stats, latency } = useSeismicData({ startAlarm, sustainAlarmStop });
  const [acknowledged, setAcknowledged] = useState(false);

  const isAlert = data.level === 'ALERT';
  const isWarn = data.level === 'WARN';
  const [warnDismissed, setWarnDismissed] = useState(false);

  useEffect(() => {
    if (isWarn) {
      setWarnDismissed(false);
      const timer = setTimeout(() => setWarnDismissed(true), 4000);
      return () => clearTimeout(timer);
    }
  }, [isWarn]);

  const showFullscreenAlert = (isAlert || isPlaying) && !acknowledged;
  const showWarnBanner = isWarn && !showFullscreenAlert && !warnDismissed;

  const [postSummary, setPostSummary] = useState(null);
  const [maxLowSinceAlert, setMaxLowSinceAlert] = useState(0);
  const [wasAlerting, setWasAlerting] = useState(false);

  useEffect(() => {
    if (postSummary) {
      const timer = setTimeout(() => setPostSummary(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [postSummary]);

  useEffect(() => {
    if (isAlert || isPlaying) {
      setWasAlerting(true);
      if (data.mag > maxLowSinceAlert) setMaxLowSinceAlert(data.mag);
    } else {
      if (wasAlerting) {
        setWasAlerting(false);
        if (maxLowSinceAlert > 0.05) {
          setPostSummary({
            time: new Date().toLocaleTimeString(),
            mag: maxLowSinceAlert,
            duration: "10s"
          });
        }
        setMaxLowSinceAlert(0);
      }
    }
  }, [isAlert, isPlaying, data.mag]);

  const handleAck = () => {
    setAcknowledged(true);
    stopAlarm();
  };

  useEffect(() => {
    if (!isAlert && !isPlaying && acknowledged) setAcknowledged(false);
  }, [isAlert, isPlaying, acknowledged]);

  return (
    <div className={clsx(
      "min-h-screen transition-colors duration-500 font-sans",
      isAlert ? "bg-red-50" : isWarn ? "bg-orange-50" : "bg-slate-50"
    )}>
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 space-y-8">

        <Header
          connected={connected}
          uptime={data.uptime_s}
          isPlaying={isPlaying}
          isAlert={isAlert}
          latency={latency}
        />

        {/* ═══ WARN BANNER ═══ */}
        <AnimatePresence>
          {showWarnBanner && (
            <motion.div
              initial={{ y: -100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -100, opacity: 0 }}
              className="fixed top-24 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:w-auto md:max-w-xl z-50 bg-orange-500 text-white shadow-xl rounded-2xl p-4 flex items-center gap-4 border border-orange-400 backdrop-blur-md"
            >
              <div className="bg-white/20 p-2 rounded-xl">
                <AlertTriangle size={24} className="text-white animate-pulse" />
              </div>
              <div>
                <h3 className="font-bold uppercase tracking-wider text-sm">Peringatan Dini (WARN)</h3>
                <p className="text-xs text-orange-100 font-medium">Getaran {data.mag.toFixed(2)}g terdeteksi (Normal &lt; 0.05g)</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ═══ POST-QUAKE SUMMARY ═══ */}
        <AnimatePresence>
          {postSummary && (
            <motion.div
              initial={{ y: -100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -100, opacity: 0 }}
              className="fixed top-24 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:w-auto md:max-w-xl z-50 bg-orange-600 text-white shadow-xl rounded-2xl p-4 flex items-center justify-between border border-orange-500 backdrop-blur-md"
            >
              <div className="flex items-center gap-4">
                <div className="bg-white/20 p-2 rounded-xl text-white">
                  <History size={24} />
                </div>
                <div>
                  <h3 className="font-bold uppercase tracking-wider text-sm text-white">BARU TERJADI GEMPA!</h3>
                  <div className="text-xs text-orange-100 flex gap-3 mt-1 font-mono">
                    <span>Waktu: {postSummary.time}</span>
                    <span>Max: {postSummary.mag.toFixed(2)}g</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setPostSummary(null)} className="ml-4 p-2 hover:bg-white/10 rounded-lg text-orange-100 hover:text-white transition-colors">
                ✕
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ═══ FULLSCREEN ALERT ═══ */}
        <AnimatePresence>
          {showFullscreenAlert && (
            <div className="fixed inset-0 z-[100] w-screen h-screen flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl text-center relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-red-500/10 animate-pulse z-0"></div>

                <div className="relative z-10">
                  <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6 text-red-600 animate-wiggle">
                    <AlertTriangle size={48} />
                  </div>
                  <h3 className="text-4xl font-black text-red-600 mb-2 uppercase tracking-tighter leading-none">BAHAYA GEMPA!</h3>
                  <p className="text-slate-500 mb-8 font-medium text-lg mt-4">
                    Max Magnitude <span className="text-red-600 font-bold text-3xl">{Math.max(data.mag, maxLowSinceAlert).toFixed(2)}g</span>
                    <br />
                    <span className="text-xs uppercase tracking-widest text-red-400 font-bold mt-2 block">Segera Evakuasi ke Titik Aman!</span>
                  </p>

                  <button
                    onClick={handleAck}
                    className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-4 rounded-xl shadow-lg shadow-red-500/30 transition-all transform hover:scale-105 active:scale-95"
                  >
                    SAYA MENGERTI (MATIKAN)
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* ═══ MINI ALERT BADGE ═══ */}
        <AnimatePresence>
          {isPlaying && acknowledged && (
            <motion.div
              initial={{ y: 100, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 100, opacity: 0 }}
              className="fixed bottom-6 right-6 z-[90] flex items-center gap-4 bg-red-600 text-white p-4 rounded-2xl shadow-2xl animate-pulse cursor-pointer hover:scale-105 transition-transform"
              onClick={() => setAcknowledged(false)}
            >
              <AlertTriangle size={24} className="animate-spin" />
              <div>
                <h4 className="font-bold text-sm uppercase tracking-wider">Gempa Terdeteksi!</h4>
                <p className="text-xs text-red-100 font-mono">MAG: {data.mag.toFixed(2)}g</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ═══ STATS DASHBOARD ═══ */}
        <StatsCards stats={stats} connected={connected} />

        {/* ═══ GAUGE + AXES ═══ */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SeismicGauge mag={data.mag} level={data.level} />
          <AxisDetails data={data} />
        </div>

        {/* ═══ LIVE SEISMOGRAPH ═══ */}
        <Seismograph mag={data.mag} level={data.level} />

        {/* ═══ 3D CITY ═══ */}
        <City3D data={data} />

        {/* ═══ HISTORY ═══ */}
        <HistoryTable history={history} />

        {/* ═══ EDUCATION ═══ */}
        <EducationSection />

        {/* ═══ FOOTER ═══ */}
        <Footer />

        {/* AUDIO UNLOCK OVERLAY (Mobile) */}
        {!isUnlocked && (
          <div
            className="fixed inset-0 z-[200] bg-black/80 flex flex-col items-center justify-center text-center p-8 backdrop-blur-sm animate-in fade-in cursor-pointer"
            onClick={() => setIsUnlocked(true)}
          >
            <div className="bg-white/10 p-6 rounded-full mb-6 animate-pulse">
              <Volume2 size={48} className="text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Aktifkan Suara</h2>
            <p className="text-slate-300">Ketuk layar agar sirine bisa berbunyi saat gempa!</p>
            <div className="mt-8 text-sm text-slate-500 uppercase tracking-widest font-bold">Tap Anywhere</div>
          </div>
        )}

      </main>
    </div>
  );
}

export default App;
