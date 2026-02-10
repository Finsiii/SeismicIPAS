import { Instagram, Heart, ExternalLink } from 'lucide-react';

export function Footer() {
    return (
        <footer className="mt-16 border-t border-slate-200 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="flex flex-col items-center justify-center gap-4">
                    <a
                        href="https://www.instagram.com/finnoww_/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-purple-500 via-pink-500 to-orange-400 text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-md hover:shadow-lg"
                    >
                        <Instagram size={16} />
                        @finnoww_
                        <ExternalLink size={12} />
                    </a>
                </div>

                <div className="mt-4 text-center text-xs text-slate-400">
                    PROJECT IPAS &mdash; Seismic Monitoring System &copy; {new Date().getFullYear()}
                </div>
            </div>
        </footer>
    );
}
