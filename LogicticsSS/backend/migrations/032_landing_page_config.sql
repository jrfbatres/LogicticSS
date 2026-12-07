-- ============================================================================
-- Migración 032: Configuración editable en tiempo real de la Página Principal
--                (Contenido e Imágenes basadas en el diseño de Stitch)
-- Esquema: "LogicticSS"
-- ============================================================================

SET search_path TO "LogicticSS";

CREATE TABLE IF NOT EXISTS landing_page_config (
    slug VARCHAR(60) PRIMARY KEY,
    config JSONB NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO landing_page_config (slug, config)
VALUES (
    'main',
    '{
      "brand": {
        "name": "TRAMITADORA DE VEHÍCULOS SAN SALVADOR & OFICINA JURÍDICA",
        "footerTagline": "Confianza y respaldo legal en cada trámite.",
        "whatsappNumber": "50368469277",
        "whatsappDisplay": "+503 6846 9277",
        "googleMapsUrl": "https://share.google/f0WKChdt0JRTxLYL1",
        "facebookUrl": "https://www.facebook.com/profile.php?id=61592483084267&locale=es_LA",
        "instagramUrl": "https://www.instagram.com/tramitadorasansalvador/",
        "tiktokUrl": "https://www.tiktok.com/@tramitadoradevehiculosv"
      },
      "images": {
        "logoHeader": "/landing/stitch_img_1.png",
        "heroBackground": "/landing/stitch_img_2.jpg",
        "beneficioBackground": "/landing/stitch_img_3.jpg",
        "serviciosCollage": "/landing/stitch_img_4.jpg",
        "contactoBackground": "/landing/stitch_img_5.jpg",
        "logoFooter": "/landing/stitch_img_6.png"
      },
      "buttons": {
        "vehiculoLabel": "Cotizar envío de vehículo",
        "contenedorLabel": "Cotizar contenedor completo",
        "leyCeroLabel": "¿Dudas de la Ley Cero Impuestos?"
      },
      "hero": {
        "badge": "Estados Unidos — El Salvador",
        "title": "¡De Estados Unidos a El Salvador o Guatemala, nosotros te ayudamos!",
        "subtitle": "Somos especialistas en transporte marítimo, importación de vehículos, mudanzas internacionales y un apoyo legal en todo momento."
      },
      "beneficio": {
        "badge": "Beneficio Principal para El Salvador",
        "title": "¡Envía hasta 2 vehículos y $100,000 en artículos del hogar SIN PAGAR IMPUESTOS!",
        "paragraph1": "En El Salvador, la ley contempla estos beneficios para salvadoreños que retornan a nuestro país y cumplen los requisitos establecidos.",
        "paragraph2": "Nosotros te ayudamos a gestionar tu proceso y coordinar todo el envío."
      },
      "servicios": {
        "badge": "Nuestros Servicios",
        "title": "¡Tenemos la solución para tu envío!",
        "items": [
          { "icon": "ship", "text": "Transporte marítimo de vehículos." },
          { "icon": "package", "text": "Alquiler de contenedores completos." },
          { "icon": "truck", "text": "Mudanzas desde Estados Unidos a El Salvador." },
          { "icon": "shield", "text": "Trámites aduanales y gestión de importación." },
          { "icon": "car", "text": "Te entregamos tu vehículo con placas y tarjeta de circulación." },
          { "icon": "scale", "text": "Servicios jurídicos y notariales." }
        ]
      },
      "conocenos": {
        "badge": "CONÓCENOS",
        "title": "Transporte, logística y respaldo legal en un solo lugar.",
        "paragraph1": "Somos Tramitadora de Vehículos San Salvador & Oficina Jurídica. Integramos servicios de transporte internacional, gestión aduanal y asesoría jurídica para acompañarte en cada etapa del envío de tus vehículos y pertenencias a El Salvador.",
        "paragraph2": "Nuestro equipo te brinda soluciones logísticas y respaldo legal para que realices tus trámites con mayor seguridad y confianza."
      },
      "contacto": {
        "title": "¡No tienes que encargarte de todo por tu cuenta!",
        "paragraph1": "Coordinamos tu transporte y te acompañamos con la gestión logística, aduanal y legal, desde Estados Unidos hasta El Salvador.",
        "paragraph2": "¿Tienes dudas? Escríbenos y con gusto te asesoramos en todo el proceso."
      },
      "ubicacion": {
        "badge": "NUESTRA UBICACIÓN",
        "title": "Desde San Salvador coordinamos toda tu logística y gestión legal para tus envíos.",
        "address": "Col. Buenos Aires, Av. Santa Mónica, casa 14, local #8, distrito de San Salvador. A 100 metros de las Tres Torres MH.",
        "mapsButtonLabel": "Abrir en Google Maps"
      }
    }'::jsonb
)
ON CONFLICT (slug) DO NOTHING;
