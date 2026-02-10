import { useRef, useEffect, useState, useCallback } from 'react';

export function useAudioAlarm() {
    const [isPlaying, setIsPlaying] = useState(false);
    const audioRef = useRef(new Audio("/sirine.mp3")); // Ensure sirine.mp3 is in /public
    const alarmTimeoutRef = useRef(null);

    const [isUnlocked, setIsUnlocked] = useState(false);

    // Auto-Unlock Attempt
    useEffect(() => {
        const audio = audioRef.current;
        audio.loop = true;

        const attemptPlay = () => {
            audio.volume = 0; // Silent play
            audio.play().then(() => {
                setIsUnlocked(true); // SUCCESS!
                audio.pause();
                audio.currentTime = 0;
                audio.volume = 1.0;
            }).catch(() => {
                setIsUnlocked(false); // Failed (blocked)
            });
        };

        document.addEventListener('click', attemptPlay, { once: true });
        document.addEventListener('touchstart', attemptPlay, { once: true }); // Also listen for touch
        attemptPlay(); // Try auto immediately

        return () => {
            document.removeEventListener('click', attemptPlay);
            document.removeEventListener('touchstart', attemptPlay);
            if (!isPlaying) audio.pause();
        }
    }, []);

    const startAlarm = useCallback(() => {
        if (isPlaying) return;

        // Clear sustain timeout
        if (alarmTimeoutRef.current) {
            clearTimeout(alarmTimeoutRef.current);
            alarmTimeoutRef.current = null;
        }

        const audio = audioRef.current;
        audio.currentTime = 0;
        audio.play().catch(e => console.warn("Alarm Trigger Blocked:", e));
        setIsPlaying(true);
    }, [isPlaying]);

    const stopAlarm = useCallback(() => {
        if (!isPlaying) return;

        const audio = audioRef.current;

        // Simple fade out simulation or just stop
        audio.pause();
        audio.currentTime = 0;
        setIsPlaying(false);
    }, [isPlaying]);

    const sustainAlarmStop = useCallback(() => {
        if (!isPlaying || alarmTimeoutRef.current) return;

        console.log("Sustaining alarm for 10s...");
        alarmTimeoutRef.current = setTimeout(() => {
            stopAlarm();
            alarmTimeoutRef.current = null;
        }, 10000); // 10s Delay
    }, [isPlaying, stopAlarm]);

    return { startAlarm, stopAlarm, sustainAlarmStop, isPlaying, isUnlocked };
}
