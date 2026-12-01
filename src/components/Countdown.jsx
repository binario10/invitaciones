import { useState, useEffect } from 'react';
import AddToCalendarButton from './AddToCalendarButton';
import './Countdown.css';

export default function Countdown({ targetDate, eventConfig }) {
  const calculateTimeLeft = () => {
    const difference = +new Date(targetDate) - +new Date();
    if (difference <= 0) {
      return { dias: 0, horas: 0, min: 0, seg: 0 };
    }
    return {
      dias: Math.floor(difference / (1000 * 60 * 60 * 24)),
      horas: Math.floor((difference / (1000 * 60 * 60)) % 24),
      min: Math.floor((difference / 1000 / 60) % 60),
      seg: Math.floor((difference / 1000) % 60),
    };
  };

  const [timeLeft, setTimeLeft] = useState(calculateTimeLeft);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, [targetDate]);

  const hero = eventConfig?.hero || {};
  const showCalendarButton = hero.showCalendarButton !== false;

  const items = [
    { label: 'Días', value: timeLeft.dias },
    { label: 'Horas', value: timeLeft.horas },
    { label: 'Minutos', value: timeLeft.min },
    { label: 'Segundos', value: timeLeft.seg },
  ];

  return (
    <div id="cuenta-regresiva" className="countdown-wrapper">
      <section className="countdown-section">
        <span className="section-subtitle">Falta muy poco</span>
        <h2 className="section-title">Cuenta Regresiva</h2>

        <div className="countdown-grid">
          {items.map((item) => (
            <div key={item.label} className="countdown-box">
              <span className="countdown-number">
                {String(item.value).padStart(2, '0')}
              </span>
              <span className="countdown-label">{item.label}</span>
            </div>
          ))}
        </div>

        {showCalendarButton && (
          <AddToCalendarButton
            eventConfig={eventConfig}
            targetDate={targetDate}
            buttonText={hero.calendarButtonText}
          />
        )}
      </section>
    </div>
  );
}
