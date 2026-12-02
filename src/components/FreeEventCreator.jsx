import { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Sparkles,
  Heart,
  Crown,
  Baby,
  Calendar,
  MapPin,
  Users,
  MessageCircle,
  Lock,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ShieldCheck,
  Music,
  Image as ImageIcon,
  Palette,
  Mail,
  Gift,
  Shirt,
  Layers,
} from 'lucide-react';
import {
  FEATURE_REGISTRY,
  DEFAULT_FREE_TIER_CONFIG,
} from '../data/featureRegistry';
import { colorPalettes } from '../data/colorPalettes';
import { ENVELOPE_PRESETS } from '../data/envelopePresets';
import './FreeEventCreator.css';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const OCCASIONS = [
  {
    id: 'wedding',
    title: 'Boda',
    subtitle: 'Ceremonia, recepción y bendición familiar',
    icon: Heart,
  },
  {
    id: 'xv',
    title: 'XV Años',
    subtitle: 'Misa, vals, padres y padrinos',
    icon: Crown,
  },
  {
    id: 'baptism',
    title: 'Bautizo',
    subtitle: 'Sacramento, comida y padrinos',
    icon: Baby,
  },
  {
    id: 'custom',
    title: 'Evento Social',
    subtitle: 'Aniversario, graduación o celebración',
    icon: Sparkles,
  },
];

const ORDER_LABELS = {
  countdown: 'Cuenta Regresiva',
  familyQuote: 'Frase y Padres / Padrinos',
  locations: 'Itinerario (Ceremonia y Recepción)',
  dressCodeGifts: 'Vestimenta y Mesa de Regalos',
  gallery: 'Galería de Fotos',
  album: 'Álbum Colaborativo QR',
  rsvp: 'Confirmación WhatsApp',
  custom_hero_1: 'Hero Personalizado Extra',
};

function generateCaptchaPair() {
  const a = Math.floor(Math.random() * 8) + 2;
  const b = Math.floor(Math.random() * 8) + 1;
  return { a, b };
}

export default function FreeEventCreator() {
  const navigate = useNavigate();
  const [freeTier, setFreeTier] = useState(DEFAULT_FREE_TIER_CONFIG);
  const [loadingConfig, setLoadingConfig] = useState(true);

  const [step, setStep] = useState(1);
  const [eventType, setEventType] = useState('wedding');

  // Datos principales
  const [primaryName, setPrimaryName] = useState('');
  const [secondaryName, setSecondaryName] = useState('');
  const [dateISO, setDateISO] = useState('2026-12-19T18:00');

  // Familia y frase
  const [quoteText, setQuoteText] = useState('');
  const [parentsGroup1, setParentsGroup1] = useState('');
  const [parentsGroup2, setParentsGroup2] = useState('');
  const [godparents, setGodparents] = useState('');

  // Lugares y mapas
  const [ceremonyVenue, setCeremonyVenue] = useState('');
  const [ceremonyTime, setCeremonyTime] = useState('17:00 HRS');
  const [ceremonyAddress, setCeremonyAddress] = useState('');
  const [ceremonyMapUrl, setCeremonyMapUrl] = useState('');

  const [receptionVenue, setReceptionVenue] = useState('');
  const [receptionTime, setReceptionTime] = useState('19:30 HRS');
  const [receptionAddress, setReceptionAddress] = useState('');
  const [receptionMapUrl, setReceptionMapUrl] = useState('');

  // Módulos liberables
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [customHeroImage, setCustomHeroImage] = useState('');
  const [musicUrl, setMusicUrl] = useState('');
  const [dressCodeTitle, setDressCodeTitle] = useState('');
  const [dressCodeDescription, setDressCodeDescription] = useState('');
  const [giftsBankName, setGiftsBankName] = useState('');
  const [giftsClabe, setGiftsClabe] = useState('');
  const [giftsStoreUrl, setGiftsStoreUrl] = useState('');
  const [galleryUrlsText, setGalleryUrlsText] = useState('');
  const [customHeroEyebrow, setCustomHeroEyebrow] = useState('');
  const [customHeroTitle, setCustomHeroTitle] = useState('');
  const [customHeroBody, setCustomHeroBody] = useState('');
  const [selectedPaletteId, setSelectedPaletteId] = useState('');
  const [envelopeStyle, setEnvelopeStyle] = useState('default');
  const [sectionOrder, setSectionOrder] = useState([
    'countdown',
    'familyQuote',
    'locations',
    'dressCodeGifts',
    'gallery',
    'album',
    'rsvp',
  ]);

  // Seguridad Anti-Spam
  const [websiteHp, setWebsiteHp] = useState('');
  const [captchaPair, setCaptchaPair] = useState(() => generateCaptchaPair());
  const [captchaAnswer, setCaptchaAnswer] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    document.title = 'Crear Invitación Digital Gratis | Vista Previa';

    fetch(`${API_URL}/free_tier_config.php?t=${Date.now()}`, {
      cache: 'no-store',
    })
      .then((res) => res.json())
      .then((data) => {
        if (active && data?.success && data?.freeTier) {
          setFreeTier(data.freeTier);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingConfig(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const perms = freeTier?.permissions || {};
  const security = freeTier?.security || {};

  const lockedFeatures = useMemo(() => {
    return FEATURE_REGISTRY.filter(
      (f) => f.group === 'premium' && !perms[f.key]
    );
  }, [perms]);

  const unlockedPromoFeatures = useMemo(() => {
    return FEATURE_REGISTRY.filter(
      (f) => f.group === 'premium' && Boolean(perms[f.key])
    );
  }, [perms]);

  const moveOrder = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= sectionOrder.length) return;
    const next = [...sectionOrder];
    const tmp = next[idx];
    next[idx] = next[target];
    next[target] = tmp;
    setSectionOrder(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!primaryName.trim()) {
      setErrorMsg('Por favor escribe el nombre principal del evento.');
      return;
    }
    if (eventType === 'wedding' && !secondaryName.trim()) {
      setErrorMsg('Por favor escribe el nombre de ambos novios.');
      return;
    }

    const chosenPalette = colorPalettes.find((p) => p.id === selectedPaletteId);

    setSubmitting(true);
    try {
      const payload = {
        eventType,
        primaryName: primaryName.trim(),
        secondaryName: secondaryName.trim(),
        dateISO,
        quoteText: quoteText.trim(),
        parentsGroup1: parentsGroup1.trim(),
        parentsGroup2: parentsGroup2.trim(),
        godparents: godparents.trim(),
        ceremonyVenue: ceremonyVenue.trim(),
        ceremonyTime: ceremonyTime.trim(),
        ceremonyAddress: ceremonyAddress.trim(),
        ceremonyMapUrl: ceremonyMapUrl.trim(),
        receptionVenue: receptionVenue.trim(),
        receptionTime: receptionTime.trim(),
        receptionAddress: receptionAddress.trim(),
        receptionMapUrl: receptionMapUrl.trim(),
        whatsappPhone: whatsappPhone.trim(),
        customHeroImage: customHeroImage.trim(),
        musicUrl: musicUrl.trim(),
        dressCodeTitle: dressCodeTitle.trim(),
        dressCodeDescription: dressCodeDescription.trim(),
        giftsBankName: giftsBankName.trim(),
        giftsClabe: giftsClabe.trim(),
        giftsStoreUrl: giftsStoreUrl.trim(),
        galleryUrls: galleryUrlsText
          .split('\n')
          .map((u) => u.trim())
          .filter(Boolean),
        customHeroEyebrow: customHeroEyebrow.trim(),
        customHeroTitle: customHeroTitle.trim(),
        customHeroBody: customHeroBody.trim(),
        theme: chosenPalette ? chosenPalette.theme : undefined,
        envelopeStyle,
        sectionOrder,
        website_hp: websiteHp,
        captchaA: captchaPair.a,
        captchaB: captchaPair.b,
        captchaAnswer: Number(captchaAnswer),
      };

      const res = await fetch(`${API_URL}/create_free_event.php`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (data.success && data.slug) {
        navigate(`/${data.slug}`, {
          state: { justCreatedFreeDemo: true },
        });
      } else {
        setErrorMsg(
          data.message || 'No se pudo generar la invitación. Revisa tus datos.'
        );
        setCaptchaPair(generateCaptchaPair());
        setCaptchaAnswer('');
      }
    } catch {
      setErrorMsg('Error de conexión con el servidor. Intenta de nuevo.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingConfig) {
    return (
      <div className="state-screen">Preparando creador de invitaciones...</div>
    );
  }

  if (freeTier.enabled === false) {
    return (
      <div className="state-screen">
        <h1
          style={{
            fontFamily: 'var(--font-serif)',
            fontSize: '2.3rem',
            marginBottom: '0.75rem',
          }}
        >
          Creador Gratuito Pausado Temporalmente
        </h1>
        <p
          style={{
            color: 'var(--text-secondary)',
            maxWidth: '480px',
            marginBottom: '1.5rem',
          }}
        >
          En este momento estamos preparando nuevas plantillas. Contáctanos
          directamente para crear tu invitación personalizada hoy mismo.
        </p>
        <Link to="/" className="btn-solid">
          Volver al Inicio
        </Link>
      </div>
    );
  }

  return (
    <div className="fc-shell">
      <header className="fc-header">
        <Link to="/" className="fc-back-link">
          <ArrowLeft size={15} /> Volver al inicio
        </Link>
        <span className="fc-badge">
          <Sparkles size={13} /> Vista Previa Gratuita en 1 Minuto
        </span>
      </header>

      <main className="fc-container">
        <div className="fc-intro">
          <span className="fc-eyebrow">Prueba nuestro sistema sin costo</span>
          <h1 className="fc-title">Crea tu Invitación Digital Gratis</h1>
          <p className="fc-subtitle">
            Completa los datos básicos de tu evento y obtén al instante un
            enlace interactivo listo para probar y compartir.
            {freeTier.expirationHours > 0 && (
              <>
                {' '}
                Tu vista previa estará activa durante{' '}
                <strong>{freeTier.expirationHours} horas</strong>.
              </>
            )}
          </p>

          {unlockedPromoFeatures.length > 0 && (
            <div className="fc-promo-banner">
              <Sparkles size={16} />
              <span>
                <strong>¡Promoción activa!</strong> Hoy tienes liberadas gratis
                funciones especiales:{' '}
                {unlockedPromoFeatures.map((f) => f.label).join(', ')}.
              </span>
            </div>
          )}
        </div>

        {/* Indicador de pasos */}
        <div className="fc-stepper">
          <button
            type="button"
            className={`fc-step-pill ${step === 1 ? 'active' : 'done'}`}
            onClick={() => setStep(1)}
          >
            <span>1</span> Elige la Ocasión
          </button>
          <div className="fc-step-line" />
          <button
            type="button"
            className={`fc-step-pill ${step === 2 ? 'active' : ''}`}
            onClick={() => setStep(2)}
          >
            <span>2</span> Datos del Evento
          </button>
        </div>

        {step === 1 ? (
          <section className="fc-card">
            <h2 className="fc-card-title">
              ¿Qué tipo de evento vas a celebrar?
            </h2>
            <div className="fc-occasions-grid">
              {OCCASIONS.map((occ) => {
                const Icon = occ.icon;
                const isSelected = eventType === occ.id;
                return (
                  <button
                    key={occ.id}
                    type="button"
                    className={`fc-occasion-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => setEventType(occ.id)}
                  >
                    <div className="fc-occasion-icon">
                      <Icon size={24} strokeWidth={1.5} />
                    </div>
                    <h3>{occ.title}</h3>
                    <p>{occ.subtitle}</p>
                    {isSelected && (
                      <span className="fc-occasion-check">
                        <CheckCircle2 size={16} /> Seleccionado
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="fc-card-footer">
              <button
                type="button"
                className="btn-solid"
                onClick={() => setStep(2)}
              >
                Continuar con los datos <ArrowRight size={16} />
              </button>
            </div>
          </section>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* BLOQUE 1: DATOS PRINCIPALES (SIEMPRE VISIBLES) */}
            <section className="fc-card">
              <div className="fc-card-header-row">
                <h2 className="fc-card-title">
                  <Calendar size={19} /> 1. Protagonistas y Fecha
                </h2>
                <button
                  type="button"
                  className="fc-text-btn"
                  onClick={() => setStep(1)}
                >
                  Cambiar ocasión
                </button>
              </div>

              <div className="fc-grid-2">
                <div className="fc-field">
                  <label>
                    {eventType === 'wedding'
                      ? 'Nombre de la Novia *'
                      : eventType === 'xv'
                      ? 'Nombre de la Quinceañera *'
                      : eventType === 'baptism'
                      ? 'Nombre del Bebé / Festejado *'
                      : 'Nombre del Evento o Festejado *'}
                  </label>
                  <input
                    type="text"
                    required
                    className="fc-input"
                    placeholder={
                      eventType === 'wedding'
                        ? 'Ej. Sofía'
                        : eventType === 'xv'
                        ? 'Ej. Valeria Guadalupe'
                        : 'Ej. Mateo Sebastián'
                    }
                    value={primaryName}
                    onChange={(e) => setPrimaryName(e.target.value)}
                  />
                </div>

                {eventType === 'wedding' ? (
                  <div className="fc-field">
                    <label>Nombre del Novio *</label>
                    <input
                      type="text"
                      required
                      className="fc-input"
                      placeholder="Ej. Alejandro"
                      value={secondaryName}
                      onChange={(e) => setSecondaryName(e.target.value)}
                    />
                  </div>
                ) : (
                  <div className="fc-field">
                    <label>Fecha y Hora del Evento *</label>
                    <input
                      type="datetime-local"
                      required
                      className="fc-input"
                      value={dateISO}
                      onChange={(e) => setDateISO(e.target.value)}
                    />
                  </div>
                )}
              </div>

              {eventType === 'wedding' && (
                <div className="fc-field" style={{ marginTop: '0.5rem' }}>
                  <label>Fecha y Hora del Evento *</label>
                  <input
                    type="datetime-local"
                    required
                    className="fc-input"
                    value={dateISO}
                    onChange={(e) => setDateISO(e.target.value)}
                  />
                </div>
              )}

              {perms.allowCustomImages ? (
                <div className="fc-field" style={{ marginTop: '0.75rem' }}>
                  <label>
                    <ImageIcon size={14} /> URL de Fotografía de Portada
                    (Opcional — si lo dejas vacío se asigna una automática)
                  </label>
                  <input
                    type="url"
                    className="fc-input"
                    placeholder="https://..."
                    value={customHeroImage}
                    onChange={(e) => setCustomHeroImage(e.target.value)}
                  />
                </div>
              ) : (
                <p className="fc-auto-stock-note">
                  <ImageIcon size={15} /> Se asignará automáticamente una
                  fotografía editorial acorde a tu ocasión.
                </p>
              )}
            </section>

            {/* BLOQUE 2: PADRES Y PADRINOS */}
            {perms.allowFamilySection && (
              <section className="fc-card">
                <h2 className="fc-card-title">
                  <Users size={19} /> 2. Padres y Padrinos (Opcional)
                </h2>
                <div className="fc-field">
                  <label>Frase o Bendición de Bienvenida</label>
                  <input
                    type="text"
                    className="fc-input"
                    placeholder="Ej. Con la bendición de Dios y nuestros padres..."
                    value={quoteText}
                    onChange={(e) => setQuoteText(e.target.value)}
                  />
                </div>

                <div className="fc-grid-2">
                  <div className="fc-field">
                    <label>
                      {eventType === 'wedding'
                        ? 'Padres de la Novia (separados por coma)'
                        : 'Nombre de los Papás (separados por coma)'}
                    </label>
                    <input
                      type="text"
                      className="fc-input"
                      placeholder="Ej. Sr. Roberto Mendoza, Sra. Elena Carrillo"
                      value={parentsGroup1}
                      onChange={(e) => setParentsGroup1(e.target.value)}
                    />
                  </div>

                  {eventType === 'wedding' ? (
                    <div className="fc-field">
                      <label>Padres del Novio (separados por coma)</label>
                      <input
                        type="text"
                        className="fc-input"
                        placeholder="Ej. Sr. Carlos Vargas, Sra. Patricia Gómez"
                        value={parentsGroup2}
                        onChange={(e) => setParentsGroup2(e.target.value)}
                      />
                    </div>
                  ) : (
                    <div className="fc-field">
                      <label>Padrinos (separados por coma)</label>
                      <input
                        type="text"
                        className="fc-input"
                        placeholder="Ej. Ing. Fernando Solorio, Lic. Gabriela Navarro"
                        value={godparents}
                        onChange={(e) => setGodparents(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                {eventType === 'wedding' && (
                  <div className="fc-field" style={{ marginTop: '0.5rem' }}>
                    <label>Padrinos de Velación (separados por coma)</label>
                    <input
                      type="text"
                      className="fc-input"
                      placeholder="Ej. Ing. Fernando Solorio, Lic. Gabriela Navarro"
                      value={godparents}
                      onChange={(e) => setGodparents(e.target.value)}
                    />
                  </div>
                )}
              </section>
            )}

            {/* BLOQUE 3: LUGARES (CEREMONIA Y RECEPCIÓN) */}
            {perms.allowLocations && (
              <section className="fc-card">
                <h2 className="fc-card-title">
                  <MapPin size={19} /> 3. Lugares del Evento
                </h2>

                <div className="fc-subblock">
                  <h3>Ceremonia / Misa (Opcional)</h3>
                  <div className="fc-grid-2">
                    <div className="fc-field">
                      <label>Templo o Lugar</label>
                      <input
                        type="text"
                        className="fc-input"
                        placeholder="Ej. Parroquia de San José"
                        value={ceremonyVenue}
                        onChange={(e) => setCeremonyVenue(e.target.value)}
                      />
                    </div>
                    <div className="fc-field">
                      <label>Hora</label>
                      <input
                        type="text"
                        className="fc-input"
                        placeholder="17:00 HRS"
                        value={ceremonyTime}
                        onChange={(e) => setCeremonyTime(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="fc-field">
                    <label>Dirección</label>
                    <input
                      type="text"
                      className="fc-input"
                      placeholder="Calle, Colonia, Ciudad"
                      value={ceremonyAddress}
                      onChange={(e) => setCeremonyAddress(e.target.value)}
                    />
                  </div>
                  {perms.allowMaps && (
                    <div className="fc-field">
                      <label>Enlace de Google Maps (Ceremonia)</label>
                      <input
                        type="url"
                        className="fc-input"
                        placeholder="https://maps.google.com/..."
                        value={ceremonyMapUrl}
                        onChange={(e) => setCeremonyMapUrl(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                <div className="fc-subblock" style={{ marginBottom: 0 }}>
                  <h3>Recepción / Fiesta</h3>
                  <div className="fc-grid-2">
                    <div className="fc-field">
                      <label>Salón o Jardín</label>
                      <input
                        type="text"
                        className="fc-input"
                        placeholder="Ej. Salón Quinta Real"
                        value={receptionVenue}
                        onChange={(e) => setReceptionVenue(e.target.value)}
                      />
                    </div>
                    <div className="fc-field">
                      <label>Hora</label>
                      <input
                        type="text"
                        className="fc-input"
                        placeholder="19:30 HRS"
                        value={receptionTime}
                        onChange={(e) => setReceptionTime(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="fc-field">
                    <label>Dirección</label>
                    <input
                      type="text"
                      className="fc-input"
                      placeholder="Av. Principal #123"
                      value={receptionAddress}
                      onChange={(e) => setReceptionAddress(e.target.value)}
                    />
                  </div>
                  {perms.allowMaps && (
                    <div className="fc-field">
                      <label>Enlace de Google Maps (Recepción)</label>
                      <input
                        type="url"
                        className="fc-input"
                        placeholder="https://maps.google.com/..."
                        value={receptionMapUrl}
                        onChange={(e) => setReceptionMapUrl(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* BLOQUE 4: MÓDULOS EXTRAS LIBERADOS POR EL ADMIN */}
            {(perms.allowRsvp ||
              perms.allowDressCode ||
              perms.allowGifts ||
              perms.allowMusic ||
              perms.allowGallery ||
              perms.allowCustomHeroes ||
              perms.allowThemes ||
              perms.allowEnvelopeStyles ||
              perms.allowSectionOrder) && (
              <section className="fc-card">
                <h2 className="fc-card-title">
                  <Sparkles size={19} /> Funciones Especiales Habilitadas
                </h2>

                {perms.allowRsvp && (
                  <div className="fc-field">
                    <label>
                      <MessageCircle size={14} /> WhatsApp para Confirmaciones
                      (10 dígitos o con lada 521)
                    </label>
                    <input
                      type="tel"
                      className="fc-input"
                      placeholder="Ej. 5214531234567"
                      value={whatsappPhone}
                      onChange={(e) => setWhatsappPhone(e.target.value)}
                    />
                  </div>
                )}

                {perms.allowDressCode && (
                  <div className="fc-grid-2">
                    <div className="fc-field">
                      <label>
                        <Shirt size={14} /> Código de Vestimenta
                      </label>
                      <input
                        type="text"
                        className="fc-input"
                        placeholder="Ej. Formal / Etiqueta"
                        value={dressCodeTitle}
                        onChange={(e) => setDressCodeTitle(e.target.value)}
                      />
                    </div>
                    <div className="fc-field">
                      <label>Indicaciones de Vestimenta</label>
                      <input
                        type="text"
                        className="fc-input"
                        placeholder="Ej. Mujeres vestido largo, hombres traje"
                        value={dressCodeDescription}
                        onChange={(e) =>
                          setDressCodeDescription(e.target.value)
                        }
                      />
                    </div>
                  </div>
                )}

                {perms.allowGifts && (
                  <div className="fc-grid-3">
                    <div className="fc-field">
                      <label>
                        <Gift size={14} /> Banco (Opcional)
                      </label>
                      <input
                        type="text"
                        className="fc-input"
                        placeholder="BBVA / Banamex"
                        value={giftsBankName}
                        onChange={(e) => setGiftsBankName(e.target.value)}
                      />
                    </div>
                    <div className="fc-field">
                      <label>CLABE / Tarjeta</label>
                      <input
                        type="text"
                        className="fc-input"
                        placeholder="18 dígitos"
                        value={giftsClabe}
                        onChange={(e) => setGiftsClabe(e.target.value)}
                      />
                    </div>
                    <div className="fc-field">
                      <label>URL Mesa de Regalos</label>
                      <input
                        type="url"
                        className="fc-input"
                        placeholder="https://mesaderegalos..."
                        value={giftsStoreUrl}
                        onChange={(e) => setGiftsStoreUrl(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {perms.allowMusic && (
                  <div className="fc-field">
                    <label>
                      <Music size={14} /> Enlace directo MP3 de Música de Fondo
                    </label>
                    <input
                      type="url"
                      className="fc-input"
                      placeholder="https://.../cancion.mp3"
                      value={musicUrl}
                      onChange={(e) => setMusicUrl(e.target.value)}
                    />
                  </div>
                )}

                {perms.allowGallery && (
                  <div className="fc-field">
                    <label>
                      <ImageIcon size={14} /> URLs de Fotos para Galería (una
                      por línea, máx. 6)
                    </label>
                    <textarea
                      rows="3"
                      className="fc-input"
                      placeholder="https://..."
                      value={galleryUrlsText}
                      onChange={(e) => setGalleryUrlsText(e.target.value)}
                    />
                  </div>
                )}

                {perms.allowCustomHeroes && (
                  <div className="fc-grid-2">
                    <div className="fc-field">
                      <label>Título de Sección Hero Extra</label>
                      <input
                        type="text"
                        className="fc-input"
                        placeholder="Ej. ¡Te Esperamos!"
                        value={customHeroTitle}
                        onChange={(e) => setCustomHeroTitle(e.target.value)}
                      />
                    </div>
                    <div className="fc-field">
                      <label>Mensaje de Sección Hero Extra</label>
                      <input
                        type="text"
                        className="fc-input"
                        placeholder="Frase especial a pantalla completa"
                        value={customHeroBody}
                        onChange={(e) => setCustomHeroBody(e.target.value)}
                      />
                    </div>
                  </div>
                )}

                {perms.allowThemes && (
                  <div className="fc-field">
                    <label>
                      <Palette size={14} /> Paleta de Colores
                    </label>
                    <select
                      className="fc-input"
                      value={selectedPaletteId}
                      onChange={(e) => setSelectedPaletteId(e.target.value)}
                    >
                      <option value="">Paleta clásica según ocasión</option>
                      {colorPalettes.map((pal) => (
                        <option key={pal.id} value={pal.id}>
                          {pal.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {perms.allowEnvelopeStyles && (
                  <div className="fc-field">
                    <label>
                      <Mail size={14} /> Diseño del Sobre Inicial
                    </label>
                    <select
                      className="fc-input"
                      value={envelopeStyle}
                      onChange={(e) => setEnvelopeStyle(e.target.value)}
                    >
                      {ENVELOPE_PRESETS.filter(
                        (p) => p.id !== 'custom-image'
                      ).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.category} — {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {perms.allowSectionOrder && (
                  <div className="fc-field" style={{ marginTop: '0.75rem' }}>
                    <label>
                      <Layers size={14} /> Orden de Secciones
                    </label>
                    <div className="fc-order-list">
                      {sectionOrder.map((key, idx) => (
                        <div key={key} className="fc-order-row">
                          <span>
                            {idx + 1}. {ORDER_LABELS[key] || key}
                          </span>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              type="button"
                              className="fc-mini-icon-btn"
                              disabled={idx === 0}
                              onClick={() => moveOrder(idx, -1)}
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              type="button"
                              className="fc-mini-icon-btn"
                              disabled={idx === sectionOrder.length - 1}
                              onClick={() => moveOrder(idx, 1)}
                            >
                              <ArrowDown size={14} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* BLOQUE INFORMATIVO DE FUNCIONES PREMIUM */}
            {lockedFeatures.length > 0 && (
              <section className="fc-card fc-locked-box">
                <div className="fc-locked-header">
                  <Lock size={16} />
                  <span>
                    Funciones incluidas en la{' '}
                    <strong>Versión Completa Oficial</strong> (bloqueadas en
                    esta prueba básica):
                  </span>
                </div>
                <div className="fc-locked-pills">
                  {lockedFeatures.map((feat) => (
                    <span key={feat.key} className="fc-locked-pill">
                      {feat.label}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {/* VERIFICACIÓN ANTI-SPAM */}
            {security.enableCaptcha && (
              <section className="fc-card fc-captcha-card">
                {/* Honeypot invisible para bots */}
                <input
                  type="text"
                  name="website"
                  tabIndex="-1"
                  autoComplete="off"
                  value={websiteHp}
                  onChange={(e) => setWebsiteHp(e.target.value)}
                  style={{
                    position: 'absolute',
                    left: '-9999px',
                    opacity: 0,
                    height: 0,
                    width: 0,
                  }}
                />
                <div className="fc-captcha-row">
                  <div className="fc-captcha-label">
                    <ShieldCheck size={18} />
                    <span>
                      Verificación rápida: ¿Cuánto es{' '}
                      <strong>
                        {captchaPair.a} + {captchaPair.b}
                      </strong>
                      ? *
                    </span>
                  </div>
                  <input
                    type="number"
                    required
                    className="fc-input fc-captcha-input"
                    placeholder="?"
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value)}
                  />
                </div>
              </section>
            )}

            {errorMsg && <div className="fc-error-alert">{errorMsg}</div>}

            <div className="fc-submit-bar">
              <button
                type="submit"
                className="btn-solid fc-submit-btn"
                disabled={submitting}
              >
                <Sparkles size={17} />
                {submitting
                  ? 'Generando tu invitación...'
                  : 'Generar mi Invitación Ahora'}
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
