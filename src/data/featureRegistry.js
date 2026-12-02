// Registro Central de Módulos del Sistema (Extensible para futuros componentes)
// Agregar un nuevo componente aquí lo habilita automáticamente en:
// 1. El panel de checkboxes Freemium del AdminDashboard
// 2. La sanitización del servidor y cliente
// 3. El asistente público /crear

export const FEATURE_REGISTRY = [
  // --- SECCIONES BÁSICAS DE INFORMACIÓN ---
  {
    key: 'allowCountdown',
    label: 'Cuenta Regresiva',
    description: 'Contador en tiempo real hasta la fecha y hora del evento.',
    group: 'basic',
    defaultFreeAllowed: true,
  },
  {
    key: 'allowFamilySection',
    label: 'Frase y Padres / Padrinos',
    description: 'Cita o bendición y listado de padres, padrinos o anfitriones.',
    group: 'basic',
    defaultFreeAllowed: true,
  },
  {
    key: 'allowLocations',
    label: 'Itinerario (Ceremonia y Recepción)',
    description: 'Tarjetas con horario, nombre del lugar y dirección.',
    group: 'basic',
    defaultFreeAllowed: true,
  },
  {
    key: 'allowFooter',
    label: 'Pie de Página (Footer)',
    description: 'Cierre con monograma, fecha y mensaje de despedida.',
    group: 'basic',
    defaultFreeAllowed: true,
  },

  // --- MÓDULOS PREMIUM / LIBERABLES POR CAMPAÑA ---
  {
    key: 'allowCalendarButton',
    label: 'Botón "Agendar en Calendario"',
    description: 'Permite a los invitados guardar el evento en Google/Apple Calendar.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowMaps',
    label: 'Enlaces a Google Maps (GPS)',
    description: 'Botones de ubicación GPS en ceremonia y recepción.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowDressCode',
    label: 'Código de Vestimenta',
    description: 'Indicaciones de etiqueta y paleta sugerida para invitados.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowGifts',
    label: 'Mesa de Regalos (Banco / Tienda)',
    description: 'Datos bancarios/CLABE y enlace a mesa de regalos.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowRsvp',
    label: 'Confirmación de Asistencia (WhatsApp RSVP)',
    description: 'Formulario interactivo de confirmación directo al WhatsApp del anfitrión.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowCustomImages',
    label: 'Subir Fotografía Propia de Portada',
    description: 'Si está desactivado, asigna automáticamente una foto aleatoria del banco por ocasión.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowSectionBackgrounds',
    label: 'Fondos Fotográficos por Sección',
    description: 'Imágenes de fondo con oscurecimiento independiente en cada bloque.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowMusic',
    label: 'Música de Fondo',
    description: 'Reproductor de canción MP3 ambiental al abrir la invitación.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowGallery',
    label: 'Galería / Carrusel de Fotos',
    description: 'Carrusel fotográfico dentro de la invitación.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowCustomHeroes',
    label: 'Secciones Hero Personalizadas (100vh)',
    description: 'Bloques extra a pantalla completa con texto y botón.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowAlbum',
    label: 'Álbum Colaborativo QR de Invitados',
    description: 'Permite a los invitados escanear QR y subir fotos/videos.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowSectionOrder',
    label: 'Cambiar Orden de Secciones',
    description: 'Permite reordenar libremente los bloques de la invitación.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowThemes',
    label: 'Selector de Paletas de Colores',
    description: 'Permite elegir entre las 10 paletas editoriales del sistema.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
  {
    key: 'allowEnvelopeStyles',
    label: 'Estilos de Sobre de Bienvenida',
    description: 'Permite elegir entre los 11 diseños de sobre y sello.',
    group: 'premium',
    defaultFreeAllowed: false,
  },
];

export function buildDefaultPermissions() {
  const perms = {};
  for (const feat of FEATURE_REGISTRY) {
    perms[feat.key] = Boolean(feat.defaultFreeAllowed);
  }
  return perms;
}

export const DEFAULT_FREE_TIER_CONFIG = {
  enabled: true,
  slugPrefix: 'demo-',
  expirationHours: 48,
  security: {
    enableIpRateLimit: true,
    maxPerIpPerHour: 3,
    enableCaptcha: true,
    enableStrictValidation: true,
  },
  permissions: buildDefaultPermissions(),
};
