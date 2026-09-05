/**
 * RailPulse Utility: Delay and Duration Formatter
 * Formats minute durations into standard railway terminology.
 * When delay is 60 minutes or greater, converts to hours and minutes (e.g. 70 min -> 1 hr 10 min).
 */

export interface FormatDelayOptions {
  prefixPlus?: boolean; // prepend '+' if delay > 0
  onTimeText?: string;  // text when <= 0 (e.g., 'On Time' or '0 min')
  unitStyle?: 'long' | 'compact'; // 'long': 'hr'/'min', 'compact': 'h'/'m'
  language?: 'en' | 'hi';
}

/**
 * Converts a delay in minutes to a human-readable string.
 * Example:
 *   formatDelay(70) => "+1 hr 10 min"
 *   formatDelay(60) => "+1 hr"
 *   formatDelay(135) => "+2 hr 15 min"
 *   formatDelay(25) => "+25 min"
 *   formatDelay(0) => "On Time"
 */
export function formatDelay(
  minutes: number | null | undefined,
  options: FormatDelayOptions = {}
): string {
  const isOps = typeof window !== 'undefined' && window.location.pathname.startsWith('/operations');
  const activeLang = isOps ? 'en' : (options.language || (typeof window !== 'undefined' ? (localStorage.getItem('railpulse_lang') as 'en' | 'hi') : 'en'));
  const isHi = activeLang === 'hi';

  const defaultOnTime = isHi ? 'समय पर' : 'On Time';
  const {
    prefixPlus = true,
    onTimeText = defaultOnTime,
    unitStyle = 'long',
  } = options;

  if (minutes === undefined || minutes === null || isNaN(minutes)) {
    return onTimeText;
  }

  const rounded = Math.round(minutes);
  if (rounded <= 0) {
    return onTimeText;
  }

  const sign = prefixPlus ? '+' : '';
  const minUnit = isHi ? 'मिनट' : 'min';
  const hrUnit = isHi ? 'घंटे' : 'hr';

  if (rounded < 60) {
    return unitStyle === 'compact'
      ? (isHi ? `${sign}${rounded} मि.` : `${sign}${rounded}m`)
      : `${sign}${rounded} ${minUnit}`;
  }

  const hours = Math.floor(rounded / 60);
  const remainingMinutes = rounded % 60;

  if (unitStyle === 'compact') {
    return remainingMinutes === 0
      ? (isHi ? `${sign}${hours} घं.` : `${sign}${hours}h`)
      : (isHi ? `${sign}${hours}घं ${remainingMinutes}मि` : `${sign}${hours}h ${remainingMinutes}m`);
  }

  if (remainingMinutes === 0) {
    return `${sign}${hours} ${hrUnit}`;
  }

  return `${sign}${hours} ${hrUnit} ${remainingMinutes} ${minUnit}`;
}

/**
 * Compact delay formatter for tight tables, badges, and chips.
 * Example:
 *   formatDelayCompact(70) => "+1h 10m"
 *   formatDelayCompact(35) => "+35m"
 *   formatDelayCompact(0) => "On Time"
 */
export function formatDelayCompact(
  minutes: number | null | undefined,
  prefixPlus: boolean = true,
  onTimeText?: string
): string {
  const isOps = typeof window !== 'undefined' && window.location.pathname.startsWith('/operations');
  const activeLang = isOps ? 'en' : (typeof window !== 'undefined' ? (localStorage.getItem('railpulse_lang') as 'en' | 'hi') : 'en');
  const defaultOnTime = activeLang === 'hi' ? 'समय पर' : 'On Time';
  return formatDelay(minutes, {
    prefixPlus,
    onTimeText: onTimeText || defaultOnTime,
    unitStyle: 'compact',
    language: activeLang
  });
}

/**
 * Natural language speech formatter for passenger railway announcements.
 * Example:
 *   formatDelaySpeech(70) => "1 hour and 10 minutes"
 *   formatDelaySpeech(60) => "1 hour"
 *   formatDelaySpeech(125) => "2 hours and 5 minutes"
 *   formatDelaySpeech(20) => "20 minutes"
 */
export function formatDelaySpeech(minutes: number | null | undefined): string {
  if (!minutes || Math.round(minutes) <= 0) return 'on time';
  const rounded = Math.round(minutes);
  if (rounded < 60) {
    return `${rounded} minute${rounded === 1 ? '' : 's'}`;
  }
  const hours = Math.floor(rounded / 60);
  const remainingMinutes = rounded % 60;
  const hourPart = `${hours} hour${hours === 1 ? '' : 's'}`;

  if (remainingMinutes === 0) {
    return hourPart;
  }
  return `${hourPart} and ${remainingMinutes} minute${remainingMinutes === 1 ? '' : 's'}`;
}

/**
 * Converts 24-hour time or timestamps into 12-hour AM/PM railway format.
 * Examples:
 *   formatTime12h("14:26") => "02:26 PM"
 *   formatTime12h("00:43") => "12:43 AM"
 *   formatTime12h("08:39") => "08:39 AM"
 *   formatTime12h("02:26 PM") => "02:26 PM"
 */
export function formatTime12h(timeStr: string | null | undefined): string {
  if (!timeStr || timeStr === '—' || timeStr === '-') return '—';
  const str = timeStr.trim();

  // If already in 12h format e.g. "06:26 AM" or "6:26.5 pm"
  const ampmMatch = str.match(/^(\d{1,2}):([\d.]+)(?::[\d.]+)?\s*(am|pm)$/i);
  if (ampmMatch) {
    let h = parseInt(ampmMatch[1], 10);
    let m = Math.round(parseFloat(ampmMatch[2]) || 0);
    const period = ampmMatch[3].toUpperCase();
    if (m >= 60) {
      h = h + Math.floor(m / 60);
      m = m % 60;
    }
    const hStr = h < 10 ? `0${h}` : `${h}`;
    const mStr = m < 10 ? `0${m}` : `${m}`;
    return `${hStr}:${mStr} ${period}`;
  }

  // If 24-hour format or float format e.g. "23:19.59999999999991" or "10:6.7999999999999545"
  const match24 = str.match(/^(\d{1,2}):([\d.]+)(?::[\d.]+)?$/);
  if (match24) {
    let hours = parseInt(match24[1], 10);
    let minutes = Math.round(parseFloat(match24[2]) || 0);
    if (minutes >= 60) {
      hours = (hours + Math.floor(minutes / 60)) % 24;
      minutes = minutes % 60;
    }
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const h12 = hours % 12 || 12;
    const hStr = h12 < 10 ? `0${h12}` : `${h12}`;
    const mStr = minutes < 10 ? `0${minutes}` : `${minutes}`;
    return `${hStr}:${mStr} ${ampm}`;
  }

  // If ISO string like 2026-09-05T14:26:00
  if (str.includes('T') || (str.includes('-') && str.includes(':'))) {
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return d.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    }
  }

  return str;
}

/**
 * Natural language Hindi speech formatter for time (12-hour basis)
 * Example:
 *   formatTimeSpeechHi("14:26") => "दोपहर 2 बजकर 26 मिनट पर"
 *   formatTimeSpeechHi("09:15") => "सुबह 9 बजकर 15 मिनट पर"
 */
export function formatTimeSpeechHi(timeStr: string | null | undefined): string {
  if (!timeStr || timeStr === '—' || timeStr === '-') return '';
  const str = timeStr.trim();
  let hours = 0;
  let minutes = 0;
  let period = '';

  const match12 = str.match(/^(\d{1,2}):([\d.]+)(?::[\d.]+)?\s*(AM|PM)?$/i);
  if (match12) {
    hours = parseInt(match12[1], 10);
    minutes = Math.round(parseFloat(match12[2]) || 0);
    if (minutes >= 60) {
      hours = hours + Math.floor(minutes / 60);
      minutes = minutes % 60;
    }
    period = (match12[3] || '').toUpperCase();
    if (!period) {
      period = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
    }
  } else {
    return str;
  }

  const timePeriodText = period === 'PM'
    ? (hours >= 4 && hours < 8 ? 'शाम' : hours >= 8 ? 'रात' : 'दोपहर')
    : (hours >= 4 && hours < 12 ? 'सुबह' : 'रात');

  const minText = minutes === 0 ? `${hours} बजे` : `${hours} बजकर ${minutes} मिनट पर`;
  return `${timePeriodText} ${minText}`;
}

/**
 * Natural language English speech formatter for time (12-hour basis)
 * Example:
 *   formatTimeSpeechEn("14:26") => "2:26 PM"
 *   formatTimeSpeechEn("09:00") => "9 o'clock AM"
 */
export function formatTimeSpeechEn(timeStr: string | null | undefined): string {
  if (!timeStr || timeStr === '—' || timeStr === '-') return '';
  const str = timeStr.trim();
  const match = str.match(/^(\d{1,2}):([\d.]+)(?::[\d.]+)?\s*(AM|PM)?$/i);
  if (match) {
    let hours = parseInt(match[1], 10);
    let minutes = Math.round(parseFloat(match[2]) || 0);
    if (minutes >= 60) {
      hours = hours + Math.floor(minutes / 60);
      minutes = minutes % 60;
    }
    let ampm = (match[3] || '').toUpperCase();
    if (!ampm) {
      ampm = hours >= 12 ? 'PM' : 'AM';
      hours = hours % 12 || 12;
    }
    const minStr = minutes === 0 ? "o'clock" : minutes < 10 ? `0${minutes}` : `${minutes}`;
    return `${hours}:${minStr} ${ampm}`;
  }
  return formatTime12h(str);
}

