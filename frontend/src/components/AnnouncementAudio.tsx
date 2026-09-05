import React, { useState } from 'react';
import { Volume2, VolumeX, Sparkles } from 'lucide-react';
import { formatDelaySpeech, formatTimeSpeechHi, formatTimeSpeechEn, formatTime12h } from '../utils/formatters';
import { useLanguage } from '../context/LanguageContext';

interface AnnouncementAudioProps {
  trainNumber: string;
  trainName: string;
  destination: string;
  origin?: string;
  currentStation?: string;
  isOriginStation?: boolean;
  eta: string;
  scheduledTime?: string;
  delayMinutes: number;
  type?: 'ARRIVAL' | 'DEPARTURE';
  variant?: 'light' | 'dark';
  platform?: string;
}

export default function AnnouncementAudio({
  trainNumber,
  trainName,
  destination,
  origin,
  currentStation,
  isOriginStation,
  eta,
  scheduledTime,
  delayMinutes,
  type = 'ARRIVAL',
  variant = 'light',
  platform,
}: AnnouncementAudioProps) {
  const { language, t, tTrain, tStation } = useLanguage();
  const [playing, setPlaying] = useState(false);

  // Strictly enforce: Departure announcement ONLY at outgoing/origin station in departure section.
  // At all subsequent intermediate stations, announcement must strictly be an arrival announcement.
  const isAtOrigin = isOriginStation !== undefined
    ? isOriginStation
    : (origin && currentStation ? origin.toLowerCase().trim() === currentStation.toLowerCase().trim() : (type === 'DEPARTURE'));

  const effectiveType = (type === 'DEPARTURE' && isAtOrigin) ? 'DEPARTURE' : 'ARRIVAL';

  const playChimeAndSpeech = () => {
    if (!('speechSynthesis' in window)) {
      alert('Speech Synthesis not supported in this browser.');
      return;
    }

    window.speechSynthesis.cancel();
    setPlaying(true);

    // Audio chime using Web Audio API
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const playTone = (freq: number, start: number, duration: number) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime + start);
        gain.gain.setValueAtTime(0.2, audioCtx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + start + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(audioCtx.currentTime + start);
        osc.stop(audioCtx.currentTime + start + duration);
      };

      // Classical railway station 4-tone chime (F# - C# - D# - G#)
      playTone(370, 0, 0.4);
      playTone(554, 0.35, 0.4);
      playTone(622, 0.7, 0.4);
      playTone(830, 1.05, 0.6);
    } catch (e) {
      console.warn('AudioContext not available:', e);
    }

    // Prepare Speech
    setTimeout(() => {
      let announcementText = '';
      const rawPlatform = (platform || '').replace(/^(PF-?|Platform\s*)/i, '').trim();
      const hasValidPlatform = rawPlatform && !['null', 'undefined', 'none', '—', '-', 'nan'].includes(rawPlatform.toLowerCase());
      const cleanPlatform = hasValidPlatform ? rawPlatform : '';
      const delayMins = Math.round(delayMinutes || 0);
      const isDelayed = delayMins > 0;
      const isDeparture = effectiveType === 'DEPARTURE';

      if (language === 'hi') {
        const spacedDigits = trainNumber.split('').join(' ');
        const spokenTrainName = tTrain(trainName);
        const spokenDestination = tStation(destination);
        const spokenEtaTime = formatTimeSpeechHi(eta);
        const rawSchedTime = scheduledTime ? formatTimeSpeechHi(scheduledTime) : '';
        const cleanSchedHi = rawSchedTime.replace(/\s*पर$/, '');

        if (isDelayed) {
          const schedClause = cleanSchedHi ? `अपने निर्धारित समय ${cleanSchedHi} से ` : 'अपने निर्धारित समय से ';
          const movementClause = isDeparture
            ? (cleanPlatform ? `प्लेटफ़ॉर्म क्रमांक ${cleanPlatform} से रवाना होने की संभावना है।` : `रवाना होने की संभावना है। प्लेटफ़ॉर्म की सूचना जल्द दी जाएगी।`)
            : (cleanPlatform ? `प्लेटफ़ॉर्म क्रमांक ${cleanPlatform} पर आने की संभावना है।` : `आने की संभावना है। प्लेटफ़ॉर्म की सूचना जल्द दी जाएगी।`);

          announcementText = `कृपया ध्यान दीजिए। गाड़ी संख्या ${spacedDigits}, ${spokenTrainName}, ${spokenDestination} को जाने वाली, ${schedClause}${delayMins} मिनट की देरी से चल रही है। इसके अब ${spokenEtaTime} ${movementClause} यात्रियों को हुई असुविधा के लिए हमें खेद है।`;
        } else {
          const movementClause = isDeparture
            ? (cleanPlatform ? `प्लेटफ़ॉर्म क्रमांक ${cleanPlatform} से रवाना होने की संभावना है।` : `रवाना होने की संभावना है।`)
            : (cleanPlatform ? `प्लेटफ़ॉर्म क्रमांक ${cleanPlatform} पर आने की संभावना है।` : `आने की संभावना है।`);

          announcementText = `कृपया ध्यान दीजिए। गाड़ी संख्या ${spacedDigits}, ${spokenTrainName}, ${spokenDestination} को जाने वाली, अपने सही समय पर चल रही है। इसके ${spokenEtaTime} ${movementClause} धन्यवाद।`;
        }
      } else {
        const spacedDigits = trainNumber.split('').join(' ');
        const delayText = formatDelaySpeech(delayMinutes);
        const spokenEtaTime = formatTimeSpeechEn(eta) || formatTime12h(eta);
        const spokenSchedTime = scheduledTime ? (formatTimeSpeechEn(scheduledTime) || formatTime12h(scheduledTime)) : '';

        if (isDelayed) {
          const schedClause = spokenSchedTime ? `, scheduled at ${spokenSchedTime},` : '';
          const movementClause = isDeparture
            ? (cleanPlatform ? `is now expected to depart at ${spokenEtaTime} from platform number ${cleanPlatform}.` : `is now expected to depart at ${spokenEtaTime}. Platform information will be notified shortly.`)
            : (cleanPlatform ? `is now expected to arrive at ${spokenEtaTime} on platform number ${cleanPlatform}.` : `is now expected to arrive at ${spokenEtaTime}. Platform information will be notified shortly.`);

          announcementText = `May I have your attention please. Train number ${spacedDigits}, ${trainName}, to ${destination}${schedClause} is running late by ${delayText}, and ${movementClause} Inconvenience caused is deeply regretted.`;
        } else {
          const movementClause = isDeparture
            ? (cleanPlatform ? `is expected to depart at ${spokenEtaTime} from platform number ${cleanPlatform}.` : `is expected to depart at ${spokenEtaTime}.`)
            : (cleanPlatform ? `is expected to arrive at ${spokenEtaTime} on platform number ${cleanPlatform}.` : `is expected to arrive at ${spokenEtaTime}.`);

          announcementText = `May I have your attention please. Train number ${spacedDigits}, ${trainName}, to ${destination}, is running on time, and ${movementClause} Thank you.`;
        }
      }

      const utterance = new SpeechSynthesisUtterance(announcementText);
      utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      utterance.rate = 0.92;
      utterance.pitch = 1.05;

      utterance.onend = () => setPlaying(false);
      utterance.onerror = () => setPlaying(false);

      window.speechSynthesis.speak(utterance);
    }, 1500);
  };

  const isDark = variant === 'dark';

  return (
    <button
      type="button"
      onClick={playChimeAndSpeech}
      disabled={playing}
      className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs ${
        playing
          ? 'bg-amber-100 text-amber-800 border-amber-300 animate-pulse'
          : isDark
          ? 'bg-slate-900 hover:bg-[#1677FF]/20 text-blue-300 border-[#1677FF]/40 hover:border-[#1677FF]'
          : 'bg-white hover:bg-blue-50 text-[#1677FF] border-blue-200 hover:border-blue-400'
      }`}
    >
      <Volume2 className="w-3.5 h-3.5 text-[#1677FF]" />
      <span>
        {playing
          ? t('broadcasting', 'Broadcasting...')
          : t('audio_announcement', 'Audio Announcement')}
      </span>
    </button>
  );
}
