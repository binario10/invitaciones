import { useState } from 'react';
import { Send } from 'lucide-react';
import './RsvpForm.css';

export default function RsvpForm({ rsvp }) {
  const [name, setName] = useState('');
  const [attending, setAttending] = useState('Sí, asistiremos con gusto');
  const [guests, setGuests] = useState('2');
  const [notes, setNotes] = useState('');

  if (!rsvp || rsvp.enabled === false) {
    return null;
  }

  const showNameField = rsvp.showNameField !== false;
  const showAttendanceField = rsvp.showAttendanceField !== false;
  const showGuestsField = rsvp.showGuestsField !== false;
  const showMessageField = rsvp.showMessageField !== false;

  const hasAnyField =
    showNameField ||
    showAttendanceField ||
    showGuestsField ||
    showMessageField;

  const subtitle =
    rsvp.subtitle !== undefined
      ? rsvp.subtitle
      : 'Será un honor contar contigo';
  const title =
    rsvp.title !== undefined ? rsvp.title : 'Confirma tu Asistencia';
  const description =
    rsvp.description !== undefined
      ? rsvp.description
      : 'Por favor confírmanos tu asistencia a través de nuestro formulario directo a WhatsApp.';
  const buttonText =
    rsvp.buttonText?.trim() || 'Confirmar por WhatsApp';
  const directWhatsappMessage =
    rsvp.directWhatsappMessage?.trim() ||
    '¡Hola! Confirmo mi asistencia al evento.';

  const openWhatsapp = (text) => {
    const phone = String(rsvp.whatsappPhone || '').replace(/\D/g, '');
    const encodedText = encodeURIComponent(text);
    const whatsappUrl = `https://wa.me/${phone}?text=${encodedText}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  const handleDirectClick = () => {
    openWhatsapp(directWhatsappMessage);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!hasAnyField) {
      openWhatsapp(directWhatsappMessage);
      return;
    }

    const isAttending = !showAttendanceField || attending.startsWith('Sí');
    const guestCount = Number(guests) || 1;
    const guestLabel =
      guestCount === 1 ? '1 persona' : `${guestCount} personas`;

    const messageLines = [
      '¡Hola! Confirmo mi asistencia al evento:',
      '',
      showNameField && name.trim() ? `• *Nombre:* ${name.trim()}` : null,
      showAttendanceField ? `• *Asistencia:* ${attending}` : null,
      showGuestsField && isAttending
        ? `• *Número de personas:* ${guestLabel}`
        : null,
      showMessageField && notes.trim()
        ? `• *Mensaje / Restricciones:* ${notes.trim()}`
        : null,
    ].filter(Boolean);

    openWhatsapp(messageLines.join('\n'));
  };

  const guestOptions = Array.from({ length: 10 }, (_, idx) => idx + 1);
  const shouldShowGuestsSelect =
    showGuestsField && (!showAttendanceField || attending.startsWith('Sí'));

  return (
    <div id="confirmacion" className="rsvp-wrapper">
      <section className="rsvp-section">
        {subtitle && <span className="section-subtitle">{subtitle}</span>}
        {title && <h2 className="section-title">{title}</h2>}
        {description && <p className="rsvp-description">{description}</p>}

        {!hasAnyField ? (
          <div className="rsvp-direct-only">
            <button
              type="button"
              onClick={handleDirectClick}
              className="btn-solid rsvp-direct-btn"
            >
              <Send size={15} /> {buttonText}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="rsvp-form">
            {showNameField && (
              <div className="rsvp-field">
                <label htmlFor="rsvp-name" className="rsvp-label">
                  Nombre completo o Familia *
                </label>
                <input
                  id="rsvp-name"
                  type="text"
                  required
                  className="rsvp-input"
                  placeholder="Ej. Familia Pérez López"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            {showAttendanceField && (
              <div className="rsvp-field">
                <label htmlFor="rsvp-attending" className="rsvp-label">
                  ¿Podrás acompañarnos?
                </label>
                <select
                  id="rsvp-attending"
                  className="rsvp-select"
                  value={attending}
                  onChange={(e) => setAttending(e.target.value)}
                >
                  <option value="Sí, asistiremos con gusto">
                    Sí, asistiremos con gusto
                  </option>
                  <option value="Lamentablemente no podremos asistir">
                    Lamentablemente no podremos asistir
                  </option>
                </select>
              </div>
            )}

            {shouldShowGuestsSelect && (
              <div className="rsvp-field">
                <label htmlFor="rsvp-guests" className="rsvp-label">
                  Número de personas
                </label>
                <select
                  id="rsvp-guests"
                  className="rsvp-select"
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                >
                  {guestOptions.map((count) => (
                    <option key={count} value={String(count)}>
                      {count === 1 ? '1 persona' : `${count} personas`}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {showMessageField && (
              <div className="rsvp-field">
                <label htmlFor="rsvp-notes" className="rsvp-label">
                  Mensaje para los anfitriones (opcional)
                </label>
                <textarea
                  id="rsvp-notes"
                  rows="3"
                  className="rsvp-textarea"
                  placeholder="Escribe aquí tus buenos deseos..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            )}

            <button type="submit" className="btn-solid rsvp-submit">
              <Send size={15} /> {buttonText}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
