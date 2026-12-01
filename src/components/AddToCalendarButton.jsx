import { useState, useEffect } from 'react';
import { CalendarPlus } from 'lucide-react';
import './AddToCalendarButton.css';

function detectDevicePlatform() {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || navigator.vendor || '';
  const platform = navigator.platform || '';
  const maxTouchPoints = navigator.maxTouchPoints || 0;

  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (platform === 'MacIntel' && maxTouchPoints > 1);
  if (isIOS) return 'ios';

  if (/Android/i.test(ua)) return 'android';

  if (/Mac/i.test(platform) || /Macintosh/i.test(ua)) return 'mac';

  return 'desktop';
}

function formatGoogleUtcDate(dateObj) {
  const pad = (n) => String(n).padStart(2, '0');
  return (
    `${dateObj.getUTCFullYear()}` +
    `${pad(dateObj.getUTCMonth() + 1)}` +
    `${pad(dateObj.getUTCDate())}T` +
    `${pad(dateObj.getUTCHours())}` +
    `${pad(dateObj.getUTCMinutes())}` +
    `${pad(dateObj.getUTCSeconds())}Z`
  );
}

function buildNaturalEventTitle(eventConfig) {
  const hero = eventConfig?.hero || {};
  const primary = String(hero.primaryName || '').trim();
  const connector = String(hero.connector || '').trim();
  const secondary = String(hero.secondaryName || '').trim();
  const names = [primary, connector, secondary].filter(Boolean).join(' ');

  const rawTag = String(hero.tag || '')
    .replace(/[¡!¿?]/g, '')
    .trim();
  const eventType = String(eventConfig?.eventType || '').toLowerCase();

  let eventLabel = '';
  if (/xv|quince/i.test(rawTag) || eventType === 'xv') {
    eventLabel = 'XV Años';
  } else if (/boda|casamos|matrimonio/i.test(rawTag) || eventType === 'wedding') {
    eventLabel = 'Boda';
  } else if (/bautizo/i.test(rawTag) || eventType === 'baptism') {
    eventLabel = 'Bautizo';
  } else if (/graduaci[oó]n/i.test(rawTag) || eventType === 'graduation') {
    eventLabel = 'Graduación';
  } else if (/baby/i.test(rawTag) || eventType === 'babyshower') {
    eventLabel = 'Baby Shower';
  } else if (rawTag) {
    eventLabel = rawTag;
  }

  if (eventLabel && names) return `${eventLabel} de ${names}`;
  if (names) return names;
  if (eventConfig?.pageTitle?.trim()) return eventConfig.pageTitle.trim();
  return 'Evento Especial';
}

function resolveSlugFromContext(eventConfig) {
  if (eventConfig?.slug && String(eventConfig.slug).trim()) {
    return String(eventConfig.slug).trim();
  }
  if (typeof window !== 'undefined') {
    const parts = window.location.pathname.split('/').filter(Boolean);
    if (parts.length > 0 && parts[0] !== 'admin') {
      return parts[0];
    }
  }
  return '';
}

export default function AddToCalendarButton({
  eventConfig,
  targetDate,
  buttonText,
  durationHours = 4,
}) {
  const [devicePlatform, setDevicePlatform] = useState('desktop');

  useEffect(() => {
    setDevicePlatform(detectDevicePlatform());
  }, []);

  const hero = eventConfig?.hero || {};
  const effectiveDateISO = targetDate || hero.dateISO;
  const label =
    (buttonText && String(buttonText).trim()) ||
    hero.calendarButtonText?.trim() ||
    'Agendar en mi Calendario';

  const buildPayload = () => {
    const parsedStart = new Date(effectiveDateISO);
    const validStart = Number.isNaN(parsedStart.getTime())
      ? new Date()
      : parsedStart;
    const endObj = new Date(
      validStart.getTime() + durationHours * 60 * 60 * 1000
    );

    const title = buildNaturalEventTitle(eventConfig);
    const activeActs = Array.isArray(eventConfig?.events)
      ? eventConfig.events.filter((ev) => ev.enabled !== false)
      : [];

    const primaryAct = activeActs[0] || null;
    const location = primaryAct
      ? [primaryAct.venue, primaryAct.address].filter(Boolean).join(' - ')
      : '';

    const inviteUrl =
      typeof window !== 'undefined' ? window.location.href : '';

    const descLines = [];

    if (eventConfig?.quote?.enabled && eventConfig?.quote?.text) {
      descLines.push(eventConfig.quote.text);
      descLines.push('');
    }

    if (activeActs.length > 0) {
      descLines.push('ITINERARIO:');
      activeActs.forEach((act) => {
        descLines.push(
          `• ${act.type || 'Evento'} (${act.time || ''}): ${act.venue || ''}${
            act.address ? ` - ${act.address}` : ''
          }`
        );
        if (act.mapUrl) descLines.push(`  Ubicación GPS: ${act.mapUrl}`);
      });
      descLines.push('');
    }

    if (inviteUrl) {
      descLines.push(`Invitación digital: ${inviteUrl}`);
    }

    return {
      title,
      startObj: validStart,
      endObj,
      location,
      description: descLines.join('\n'),
    };
  };

  const getGoogleCalendarUrl = () => {
    const data = buildPayload();
    const datesParam = `${formatGoogleUtcDate(
      data.startObj
    )}/${formatGoogleUtcDate(data.endObj)}`;
    const params = new URLSearchParams({
      action: 'TEMPLATE',
      text: data.title,
      dates: datesParam,
      details: data.description,
      location: data.location,
    });
    return `https://calendar.google.com/calendar/render?${params.toString()}`;
  };

  const getAppleWebcalUrl = () => {
    const slug = resolveSlugFromContext(eventConfig);
    if (typeof window === 'undefined' || !slug) {
      return getGoogleCalendarUrl();
    }
    const apiBase = import.meta.env.VITE_API_URL || '/api';
    const fullHttpsUrl = new URL(
      `${apiBase}/calendar_ics.php?slug=${encodeURIComponent(slug)}`,
      window.location.origin
    ).toString();

    return fullHttpsUrl.replace(/^https?:\/\//i, 'webcal://');
  };

  const useAddCalLink = Boolean(hero.useAddCalLink);
  const rawAddCalUrl = String(hero.addCalUrl || '').trim();
  const hasValidAddCalUrl =
    useAddCalLink && /^https?:\/\//i.test(rawAddCalUrl);

  if (hasValidAddCalUrl) {
    return (
      <div className="atc-wrapper">
        <a
          href={rawAddCalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="atc-trigger-btn"
        >
          <CalendarPlus size={16} />
          <span>{label}</span>
        </a>
      </div>
    );
  }

  const isAppleDevice = devicePlatform === 'ios' || devicePlatform === 'mac';

  return (
    <div className="atc-wrapper">
      {isAppleDevice ? (
        <>
          <a href={getAppleWebcalUrl()} className="atc-trigger-btn">
            <CalendarPlus size={16} />
            <span>{label}</span>
          </a>
          <a
            href={getGoogleCalendarUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="atc-alt-link"
          >
            ¿Usas Google Calendar? Ábrelo aquí
          </a>
        </>
      ) : (
        <a
          href={getGoogleCalendarUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="atc-trigger-btn"
        >
          <CalendarPlus size={16} />
          <span>{label}</span>
        </a>
      )}
    </div>
  );
}
