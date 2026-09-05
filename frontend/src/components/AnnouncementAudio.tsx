import React, { useState } from 'react';
import { Volume2, VolumeX, Sparkles } from 'lucide-react';
import { formatDelaySpeech, formatTimeSpeechHi, formatTimeSpeechEn, formatTime12h } from '../utils/formatters';
import { useLanguage } from '../context/LanguageContext';

interface AnnouncementAudioProps {
  trainNumber: string;
  trainName: string;
  destination: string;
  eta: string;
  delayMinutes: number;
  variant?: 'light' | 'dark';
  platform?: string;
}

export default function AnnouncementAudio({
  trainNumber,
  trainName,
  destination,
  eta,
  delayMinutes,
  variant = 'light',
  platform,
}: AnnouncementAudioProps) {
  const { language, t, tTrain, tStation } = useLanguage();
  const [playing, setPlaying] = useState(false);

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
      const cleanPlatform = (platform || '').replace(/^(PF-?|Platform\s*)/i, '').trim() || '1';

      if (language === 'hi') {
        const spacedDigits = trainNumber.split('').join(' ');
        const spokenTrainName = tTrain(trainName);
        const spokenDestination = tStation(destination);
        const spokenTime = formatTimeSpeechHi(eta);
        const delayMins = Math.round(delayMinutes);

        if (delayMinutes > 5) {
          announcementText = `कृपया ध्यान दीजिए। गाड़ी संख्या ${spacedDigits}, ${spokenTrainName}, ${spokenDestination} को जाने वाली, अपने निर्धारित समय से ${delayMins} मिनट की देरी से चल रही है। इसके अब ${spokenTime} प्लेटफ़ॉर्म क्रमांक ${cleanPlatform} पर आने की संभावना है। यात्रियों को हुई असुविधा के लिए हमें खेद है।`;
        } else {
          announcementText = `कृपया ध्यान दीजिए। गाड़ी संख्या ${spacedDigits}, ${spokenTrainName}, ${spokenDestination} को जाने वाली, अपने सही समय पर चल रही है। इसके ${spokenTime} प्लेटफ़ॉर्म क्रमांक ${cleanPlatform} पर आने की संभावना है। धन्यवाद।`;
        }
      } else {
        const spacedDigits = trainNumber.split('').join(' ');
        const delayText = formatDelaySpeech(delayMinutes);
        const spokenTime = formatTimeSpeechEn(eta) || formatTime12h(eta);

        if (delayMinutes > 5) {
          announcementText = `May I have your attention please. Train number ${spacedDigits}, ${trainName}, to ${destination}, is running late by ${delayText}, and is now expected to arrive at ${spokenTime} on platform number ${cleanPlatform}. Inconvenience caused is deeply regretted.`;
        } else {
          announcementText = `May I have your attention please. Train number ${spacedDigits}, ${trainName}, to ${destination}, is running on time, and is expected to arrive at ${spokenTime} on platform number ${cleanPlatform}. Thank you.`;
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
