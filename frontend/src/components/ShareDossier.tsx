import React, { useState } from 'react';
import { Share2, Check, Copy, Download, MessageSquare, Send, Eye, X, Navigation, MapPin } from 'lucide-react';
import { formatDelay, formatTime12h } from '../utils/formatters';
import { useLanguage } from '../context/LanguageContext';

interface ShareDossierProps {
  trainNumber: string;
  trainName: string;
  origin: string;
  destination: string;
  destinationEta: string;
  currentDelay: number;
  confidence: number;
  platform: string;
  latitude?: number;
  longitude?: number;
  speed?: number;
  heading?: number;
  headingCardinal?: string;
  nextStation?: string;
  distanceToNextKm?: number;
  routeSection?: string;
}

export default function ShareDossier({
  trainNumber,
  trainName,
  origin,
  destination,
  destinationEta,
  currentDelay,
  confidence,
  platform,
  latitude,
  longitude,
  speed,
  heading,
  headingCardinal,
  nextStation,
  distanceToNextKm,
  routeSection,
}: ShareDossierProps) {
  const { t, language, tTrain, tStation } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const generateDossierText = () => {
    const timestamp = new Date().toLocaleString(language === 'hi' ? 'hi-IN' : 'en-IN', {
      timeZone: 'Asia/Kolkata',
      hour12: true,
    });
    const hasGps = latitude !== undefined && longitude !== undefined;
    const mapsLink = hasGps ? `https://www.google.com/maps?q=${latitude},${longitude}` : '';
    const localizedTrainName = tTrain(trainName);
    const localizedOrigin = tStation(origin);
    const localizedDest = tStation(destination);
    const localizedNext = nextStation ? tStation(nextStation) : '';
    const formattedEta = formatTime12h(destinationEta);

    const baseUrl = typeof window !== 'undefined' ? window.location.origin : 'https://navra-self.vercel.app';

    if (language === 'hi') {
      const statusText = currentDelay > 5 
        ? `विलंबित (${formatDelay(currentDelay, { prefixPlus: true })})` 
        : 'समय पर (ऑन शेड्यूल)';

      return `🚆 नावरा (NAVRA) लाइव ईटीए एवं जीपीएस विवरण
==================================================
ट्रेन: #${trainNumber} ${localizedTrainName}
रूट: ${localizedOrigin} ➔ ${localizedDest}
प्लेटफ़ॉर्म: ${platform}
सेक्शन: ${routeSection || 'मुख्य लाइन मंडल'}

📍 वास्तविक समय टेलीमेट्री (Real-time Telemetry)
स्थिति: ${statusText}
अनुमानित गंतव्य आगमन (ETA): ${formattedEta} (सटीकता: ${Math.round(confidence * 100)}%)
${nextStation ? `अगला स्टेशन: ${localizedNext} (${distanceToNextKm ? distanceToNextKm.toFixed(1) : '—'} किमी शेष)` : ''}
${speed !== undefined ? `वर्तमान गति: ${Math.round(speed)} किमी/घंटा` : ''}
${heading !== undefined ? `दिशा: ${Math.round(heading)}° ${headingCardinal || ''}` : ''}
${hasGps ? `जीपीएस निर्देशांक: ${latitude.toFixed(4)}°N, ${longitude.toFixed(4)}°E (WGS-84)` : ''}
समय मुहर: ${timestamp} IST

🔗 लाइव ट्रैकिंग
लाइव डैशबोर्ड: ${baseUrl}/train/${trainNumber}
${mapsLink ? `गूगल मैप्स: ${mapsLink}` : ''}
==================================================
नावरा — इंटेलिजेंट नेविगेशन एंड कंट्रोल सिस्टम द्वारा सत्यापित`;
    }

    return `🚆 NAVRA LIVE ETA & GPS DOSSIER
==================================================
Train: #${trainNumber} ${trainName}
Route: ${origin} ➔ ${destination}
Platform: ${platform}
Section: ${routeSection || 'Mainline Division'}

📍 REAL-TIME TELEMETRY
Status: ${currentDelay > 5 ? `DELAYED (${formatDelay(currentDelay, { prefixPlus: true })})` : 'ON SCHEDULE'}
Predicted Destination ETA: ${formattedEta} (Confidence: ${Math.round(confidence * 100)}%)
${nextStation ? `Next Station: ${nextStation} (${distanceToNextKm ? distanceToNextKm.toFixed(1) : '—'} km remaining)` : ''}
${speed !== undefined ? `Current Speed: ${Math.round(speed)} km/h` : ''}
${heading !== undefined ? `Direction: ${Math.round(heading)}° ${headingCardinal || ''}` : ''}
${hasGps ? `GPS Coordinates: ${latitude.toFixed(4)}°N, ${longitude.toFixed(4)}°E (WGS-84)` : ''}
Fix Timestamp: ${timestamp} IST

🔗 LIVE TRACKING
Live Dashboard: ${baseUrl}/train/${trainNumber}
${mapsLink ? `Google Maps: ${mapsLink}` : ''}
==================================================
Verified by NAVRA — Intelligent Navigation & Control System`;
  };

  const handleCopy = () => {
    const text = generateDossierText();
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const handleWhatsAppShare = () => {
    const text = generateDossierText();
    const encoded = encodeURIComponent(text);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank');
  };

  const handleNativeShare = async () => {
    const text = generateDossierText();
    if (navigator.share) {
      try {
        await navigator.share({
          title: language === 'hi' ? `ट्रेन #${trainNumber} लाइव ईटीए विवरण` : `Train #${trainNumber} Live ETA Dossier`,
          text: text,
        });
      } catch (err) {
        // User cancelled or share failed
      }
    } else {
      handleCopy();
    }
  };

  const handleDownload = () => {
    const text = generateDossierText();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `NAVRA_Telemetry_Train_${trainNumber}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="flex items-center gap-1.5 flex-wrap">
        {/* Copy Dossier Button */}
        <button
          type="button"
          onClick={handleCopy}
          className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs ${
            copied
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : 'bg-white hover:bg-slate-50 text-slate-800 border-blue-200 hover:border-blue-400'
          }`}
          title={t('copy_dossier')}
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-[#1677FF]" />}
          <span>{copied ? t('dossier_copied') : t('copy_dossier')}</span>
        </button>

        {/* WhatsApp Share Button */}
        <button
          type="button"
          onClick={handleWhatsAppShare}
          className="px-2.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs"
          title={t('send_via_whatsapp')}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{t('share_whatsapp')}</span>
        </button>

        {/* Preview / More Options */}
        <button
          type="button"
          onClick={() => setShowPreview(true)}
          className="p-2 rounded-xl bg-white hover:bg-slate-50 border border-blue-200 text-slate-700 transition-all shadow-xs"
          title={t('preview_dossier')}
        >
          <Eye className="w-3.5 h-3.5 text-[#1677FF]" />
        </button>

        {/* Download Text */}
        <button
          type="button"
          onClick={handleDownload}
          title={t('download_dossier')}
          className="p-2 rounded-xl bg-white hover:bg-slate-50 border border-blue-200 text-slate-700 transition-all shadow-xs"
        >
          <Download className="w-3.5 h-3.5 text-blue-700" />
        </button>
      </div>

      {/* Dossier Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full border border-blue-200 shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 duration-150">
            {/* Header */}
            <div className="bg-[#1677FF] text-white px-5 py-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Share2 className="w-4 h-4 text-blue-200" />
                <h3 className="font-bold text-sm tracking-wide">{t('dossier_preview_title')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPreview(false)}
                className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Dossier Terminal Content */}
            <div className="p-5">
              <div className="bg-slate-900 text-slate-100 p-4 rounded-xl font-mono text-xs leading-relaxed max-h-72 overflow-y-auto whitespace-pre-wrap border border-slate-800 shadow-inner">
                {generateDossierText()}
              </div>

              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-4 py-2 bg-[#1677FF] hover:bg-blue-800 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copied ? t('dossier_copied') : t('copy_to_clipboard')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleWhatsAppShare}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-xs flex items-center gap-1.5 transition-all"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{t('send_via_whatsapp')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

