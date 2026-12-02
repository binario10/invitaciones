# Plataforma SaaS de Invitaciones Digitales Interactivo (`invite.uberreyes.com`)

Sistema integral desarrollado en **React (Vite)** + **PHP (JSON & File-based Storage)** para crear, personalizar, comercializar y gestionar invitaciones digitales interactivas para eventos sociales (**Bodas, XV Años, Bautizos y Eventos Sociales**), incluyendo un **Álbum Colaborativo QR**, un **Creador Público Freemium (`/crear`)** controlado dinámicamente desde el panel administrativo y una **Landing Page Comercial (`/`)**.

---

## 1. Arquitectura General del Proyecto

El proyecto funciona sin necesidad de bases de datos SQL externas; toda la configuración de eventos, páginas y planes se almacena en archivos JSON estructurados y carpetas organizadas en el servidor PHP, lo que permite un despliegue rápido en hosting compartido (como Hostinger).

```text
invitaciones-main/
├── api/                          # Backend PHP (REST JSON + Gestión de Archivos)
│   ├── admin_auth.php            # Autenticación maestra y generación de Bearer Token
│   ├── admin_events.php          # CRUD de eventos, listado, normalización y promoción de demos
│   ├── admin_upload_asset.php    # Subida de imágenes/audios y conversión automática a .webp
│   ├── calendar_ics.php          # Generación dinámica de archivos .ics para calendarios
│   ├── config.php                # Configuración global, rutas, CORS, validaciones y seguridad
│   ├── create_free_event.php     # Creación pública de invitaciones gratuitas (anti-spam + stock)
│   ├── delete_media.php          # Eliminación de fotos/videos del álbum colaborativo
│   ├── demo_seeds.php            # Eventos de demostración iniciales precargados
│   ├── download_all.php          # Descarga masiva en ZIP de todo el álbum colaborativo
│   ├── free_stock_manager.php    # Gestión del banco de imágenes aleatorias (demo-stock)
│   ├── free_tier_config.php      # Configuración pública/admin del plan gratuito y permisos
│   ├── get_event.php             # Obtención pública del JSON de una invitación por slug
│   ├── get_media.php             # Listado público de fotos/videos del álbum de un evento
│   ├── landing_config.php        # Configuración editable de precios y contenido de la Landing (/)
│   └── upload.php                # Subida pública de fotos/videos de invitados al álbum QR
├── public/
│   └── .htaccess                 # Reglas Apache para SPA React Router y protección de rutas
├── src/
│   ├── components/
│   │   ├── AddToCalendarButton.* # Botón agendar en Google/Apple/Outlook o enlace AddCal
│   │   ├── AdminDashboard.*      # Panel Administrativo Maestro + Editor de Invitaciones + Freemium
│   │   ├── AlbumPage.*           # Galería colaborativa QR pública (/{slug}/album)
│   │   ├── AlbumSection.*        # Bloque de acceso y código QR al álbum dentro de la invitación
│   │   ├── Countdown.*           # Cuenta regresiva en tiempo real hacia la fecha del evento
│   │   ├── CustomHeroSection.*   # Secciones fotográficas personalizadas a pantalla completa (100vh)
│   │   ├── DressCodeAndGifts.*   # Código de vestimenta y mesa de regalos (CLABE / Tienda)
│   │   ├── EventLocations.*      # Itinerario de ceremonia/recepción con enlaces GPS a Google Maps
│   │   ├── FamilyAndQuote.*      # Frase principal y bloques configurables de padres/padrinos
│   │   ├── Footer.jsx            # Pie de página con monograma, fecha y mensaje de despedida
│   │   ├── FreeEventCreator.*    # Asistente público (/crear) para generar invitaciones de prueba
│   │   ├── Gallery.*             # Carrusel interactivo de fotos y videos de la invitación
│   │   ├── Hero.*                # Portada principal con nombres, fecha y fotografía
│   │   ├── LandingPage.*         # Página principal comercial (/) con precios, demos y CTA
│   │   ├── MusicPlayer.*         # Reproductor flotante de música de fondo (.mp3)
│   │   ├── RsvpForm.*            # Confirmación de asistencia directa a WhatsApp configurable
│   │   ├── SectionBgWrapper.*    # Envoltorio para alternar color de paleta vs fotografía de fondo
│   │   ├── UploadProgressModal.* # Modal con barra de progreso en tiempo real vía XHR
│   │   └── WelcomeOverlay.*      # Pantalla inicial con 11 estilos de sobres y sello de lacre
│   ├── data/
│   │   ├── colorPalettes.js      # 10 paletas de colores predefinidas
│   │   ├── envelopePresets.js    # 11 estilos de sobres, sellos, formas, fuentes y animaciones
│   │   ├── eventTemplates.js     # Plantillas base para Boda, XV Años, Bautizo y Evento Social
│   │   └── featureRegistry.js    # Registro maestro de permisos básicos y premium del modo gratuito
│   ├── styles/
│   │   └── variables.css         # Variables CSS globales, tipografías editoriales y estilos base
│   ├── utils/
│   │   ├── versionCheck.js       # Detección de nuevas versiones desplegadas en producción
│   │   └── xhrUpload.js          # Cliente de subida con progreso porcentual
│   ├── App.jsx                   # Enrutador principal, renderizado dinámico de secciones y banner demo
│   └── main.jsx                  # Punto de entrada React
├── index.html
├── package.json
├── vite.config.js
├── start-php.bat / start-php.sh  # Scripts de inicio rápido del servidor PHP local
└── README.md
```

---

## 2. Rutas Principales de la Aplicación

| Ruta | Componente | Acceso | Descripción |
| :--- | :--- | :--- | :--- |
| `/` | `LandingPage.jsx` | Público | Página comercial de ventas con precios, lista de beneficios, tarjetas de demos en vivo, botón de WhatsApp y CTA condicional **"Probar Creador Gratis"**. |
| `/crear` | `FreeEventCreator.jsx` | Público | Asistente guiado para que visitantes creen una invitación de prueba según los permisos habilitados en `freeTier`. |
| `/admin` | `AdminDashboard.jsx` | Protegido (Bearer Token) | Panel administrativo completo para gestionar invitaciones, editor visual, álbumes, landing page y configuración del plan gratuito. |
| `/:slug` | `App.jsx` | Público | Invitación digital interactiva del evento (ej. `/karina-brayan` o `/demo-sofia-482`). |
| `/:slug/album` | `AlbumPage.jsx` | Público | Álbum colaborativo QR donde los invitados suben y visualizan fotos/videos del evento en tiempo real. |

---

## 3. Funcionamiento de los Módulos Principales

### A. Invitación Digital Interactiva (`/:slug`)
Cada invitación se renderiza dinámicamente a partir de su JSON individual (`api/get_event.php?slug=...`):
1. **Pantalla de Bienvenida (`WelcomeOverlay.jsx`)**:
   - Sobre interactivo con **11 estilos predefinidos** (Original, Tenue, Sobrio, Con Diseño, Realista) o **imagen personalizada `.webp`**.
   - Personalización de color de papel, forro interior, solapas, sello de lacre, forma del sello, tipografía de iniciales, animación de invitación y animación de apertura.
   - Al abrir el sobre, inicia automáticamente la música de fondo (si está habilitada).
2. **Portada Principal (`Hero.jsx`) y Cuenta Regresiva (`Countdown.jsx`)**:
   - Muestra etiqueta superior, nombres, conector, fecha visible, fotografía principal y reloj en tiempo real.
   - Incluye `AddToCalendarButton.jsx`, que genera un evento de calendario automáticamente o redirige a un enlace personalizado de **AddCal**.
3. **Secciones Intermedias Reordenables (`sectionOrder`)**:
   - El administrador puede alterar el orden exacto de visualización desde el editor (`App.jsx` recorre `sectionOrder`):
     - `countdown`: Cuenta regresiva.
     - `familyQuote`: Frase romántica/bendición y grupos dinámicos de padres, padrinos o damas.
     - `locations`: Itinerario de actos (Iglesia, Recepción, Vals, Banquete) con hora, dirección y botón a Google Maps.
     - `dressCodeGifts`: Código de vestimenta y mesa de regalos (transferencia bancaria con botón de copia de CLABE y/o tienda externa como Liverpool/Amazon).
     - `gallery`: Carrusel multimedia de fotos y videos con proporción configurable (`auto`, `2/3`, `4/5`, `1/1`, `3/2`, `16/9`) y modo de ajuste (`cover` / `contain`).
     - `album`: Tarjeta de invitación al Álbum Colaborativo QR con botón directo a `/:slug/album`.
     - `rsvp`: Formulario de confirmación de asistencia conectado a WhatsApp con campos activables individualmente o modo **Botón Directo Único**.
     - `custom_hero_*`: Secciones fotográficas adicionales a pantalla completa (`100vh`) con textos, alineación y botón opcional.
4. **Fondos por Sección (`SectionBgWrapper.jsx`)**:
   - Cada sección permite elegir entre usar el color de la paleta del evento o una fotografía de fondo con control de oscurecimiento (`overlayOpacity`) para mantener la legibilidad del texto.

---

### B. Álbum Colaborativo QR (`/:slug/album`)
- Permite que los invitados escaneen un código QR en el evento y suban fotografías o videos desde su teléfono sin instalar aplicaciones.
- **`api/upload.php`**: procesa imágenes y videos, genera miniaturas optimizadas para carga rápida en cuadrícula y guarda metadatos.
- **`api/download_all.php`**: permite a los anfitriones descargar todo el contenido del álbum comprimido en un archivo `.zip`.
- Desde `/admin`, el administrador puede moderar y eliminar archivos individuales (`api/delete_media.php`).

---

### C. Módulo Freemium / Lead Magnet (`/crear`)
Diseñado para captar clientes potenciales permitiendo crear una invitación de prueba en segundos:
1. **Control Total desde el Admin (`api/free_tier_config.php` + `featureRegistry.js`)**:
   - El administrador activa o desactiva `/crear` (`enabled`), define las **horas de vigencia** (`expirationHours`, por defecto 48h) y el **límite anti-spam por IP por hora** (`maxPerIpPerHour`).
   - Matriz de **18 permisos granulares** divididos en **Secciones Básicas** y **Funciones Avanzadas / Premium**, con botones rápidos **"Solo Básicos"** y **"Liberar Todo (Promo)"**.
2. **Banco de Imágenes Aleatorias (`api/free_stock_manager.php`)**:
   - Almacena fotografías por categoría en `uploads/demo-stock/{wedding,xv,baptism,custom}/`.
   - Si el usuario gratuito no sube portada (o el permiso está bloqueado), el servidor asigna una imagen aleatoria de la categoría elegida (con respaldo a las plantillas base).
3. **Generación y Monogramas por Ocasión (`api/create_free_event.php`)**:
   - Valida honeypot, desafío matemático anti-bot y límite por IP.
   - Genera un slug con prefijo `demo-` (ej. `demo-sofia-482`), marca `isFreeDemo: true` y calcula `expiresAt`.
   - Asigna sellos acordes a la ocasión (`A & B` en Bodas, `Mis XV` en XV Años, `Mi Bautizo` en Bautizos y `Te Invito` en Eventos Sociales) y estructura un objeto `rsvp` válido.
4. **Ciclo de Vida y Conversión en `App.jsx`**:
   - **Recién creada (`?created=1`)**: muestra una tarjeta de bienvenida con el enlace listo para copiar y compartir.
   - **Vigente**: muestra una cinta superior discreta indicando el tiempo restante de prueba y un botón directo a WhatsApp para contratar la versión oficial sin expiración.
   - **Expirada**: bloquea la vista de la invitación y muestra una pantalla comercial de expiración con llamada a la acción para activar el evento completo.

---

### D. Panel Administrativo (`/admin`)
- **Autenticación (`api/admin_auth.php`)**: acceso protegido mediante contraseña maestra definida en `api/config.php`, generando un `Bearer Token` almacenado en `sessionStorage`.
- **Gestión de Invitaciones (`api/admin_events.php`)**:
  - Creación desde 4 plantillas base (`Boda`, `XV Años`, `Bautizo`, `Otro`).
  - Identificación visual de eventos `Demo Gratis` con su fecha de expiración y botón **"Promover a Oficial"** (`action: "promote"`), que convierte una prueba en invitación permanente eliminando su vencimiento y manteniendo 100 % de compatibilidad con el editor completo.
  - Editor visual en 10 bloques para personalizar colores, sobre, portada, música, familia, ubicaciones, vestimenta, regalos, galería, secciones Hero extra, álbum, footer, RSVP y orden de secciones.
- **Editor de Landing Page (`api/landing_config.php`)**: permite modificar desde el panel los precios regular y de oferta, moneda, WhatsApp de ventas, beneficios incluidos, portada comercial y tarjetas de demos en vivo sin tocar código.

---

## 4. Instalación, Desarrollo Local y Despliegue

### Requisitos
- **Node.js** 18+ y **npm**
- **PHP** 8.0+ con extensiones `gd` (para conversión y optimización a `.webp`), `zip` (para descarga masiva de álbum) y `json`.
- Servidor web Apache (con `mod_rewrite` habilitado para `.htaccess`) o Nginx.

### Desarrollo Local
1. Instalar dependencias de frontend:
   ```bash
   npm install
   ```
2. Iniciar el servidor PHP local en el puerto configurado (ej. `8000`):
   ```bash
   ./start-php.sh
   # O en Windows:
   start-php.bat
   ```
3. Iniciar el entorno de desarrollo Vite:
   ```bash
   npm run dev
   ```

### Compilación y Despliegue en Producción (Hostinger / Apache)
1. Configurar la contraseña maestra y parámetros de seguridad en `api/config.php`.
2. Compilar los archivos estáticos optimizados:
   ```bash
   npm run build
   ```
3. Subir al directorio raíz (`public_html` o subdominio):
   - Todo el contenido generado dentro de la carpeta **`dist/`** (incluyendo `index.html`, `assets/` y `.htaccess`).
   - La carpeta completa **`api/`**.
4. Verificar permisos de escritura (`755` en carpetas / `644` en archivos) en los directorios de datos y `uploads/` que genera PHP automáticamente.