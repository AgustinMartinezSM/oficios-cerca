# OficiosCerca — Guía de marca y producto

> Documento canónico de identidad, tono y reglas de UX. Toda pantalla, texto y componente debe
> poder auditarse contra este archivo. Si el código contradice a BRAND.md, el código está mal.

---

## 1. Propuesta de valor

**Para clientes:** "Encontrá profesionales de confianza cerca tuyo. Pedí presupuesto gratis,
compará opciones y elegí con tranquilidad."

**Para profesionales:** "Conseguí clientes en tu zona sin pagar por adelantado. Mostrá tu
trabajo, recibí pedidos y pasá tu precio desde el celular."

**Diferencial:** cercanía local + confianza verificable (reseñas reales, chapita de verificado,
datos privados protegidos). No somos un buscador frío: acompañamos a la persona en cada paso.

## 2. Personalidad de marca

**"El cartel del barrio, bien hecho."** OficiosCerca es como ese vecino que siempre tiene el
contacto justo: confiable, práctico, cálido y sin vueltas.

- **Confiable**: cumple lo que promete, explica lo que va a pasar, protege los datos.
- **Cercana**: habla como se habla acá (voseo), sin tecnicismos ni frialdad corporativa.
- **Trabajadora**: estética de oficio real — colores tierra, tipografía honesta, cero humo.
- **Clara**: prefiere una palabra simple a dos técnicas. Nunca hace sentir tonto al usuario.

**No somos**: una startup fría de gradientes violetas, un formulario del Estado, ni una app
infantil con globos y emojis.

## 3. Tono de comunicación

- **Voseo argentino suave**: "Encontrá", "Pedí", "Contá qué necesitás". Nunca "tú" ni "usted".
- **Directo y concreto**: sin marketing inflado ("la mejor plataforma #1"), sin diminutivos.
- **Tranquilizador donde hay fricción**: pedir presupuesto, dar la dirección, esperar respuesta —
  ahí siempre explicamos qué pasa después y qué protegemos.
- **Sin culpa en los errores**: decimos qué pasó y qué hacer. "No pudimos guardar los cambios.
  Probá de nuevo." — nunca "Error 500" ni "Operación inválida".
- Máximo un "!" por pantalla. Sin MAYÚSCULAS SOSTENIDAS salvo siglas.

## 4. Principios visuales

1. **Claridad antes que complejidad**: cada pantalla responde en 3 segundos "¿dónde estoy, qué
   puedo hacer, cuál es el próximo paso?".
2. **Una acción principal por pantalla**: un solo botón primario visible por vista; el resto son
   secundarios o ghost.
3. **Jerarquía por espacio y peso**, no por decoración: títulos claros, aire generoso, cards
   limpias con borde `ink-200` y sombra mínima.
4. **El cartel manda**: la pared es verde portón, la página es cal y el cobre (`brand`) queda para la
   acción. El color fuerte lo ponen los carteles de los profesionales, no los fondos.
5. **Prohibido**: gradientes violeta/azul de plantilla, glassmorphism, emojis como iconografía,
   blobs decorativos, ilustraciones 3D stock, spinners de página completa.
6. **Estados siempre diseñados**: toda lista tiene loading (skeleton con la silueta real), empty
   (con explicación + acción) y error (con salida).

## 5. Estilo de textos

- Títulos: frase corta con verbo o beneficio ("Encontrá un profesional de confianza"), nunca
  etiquetas frías ("Módulo de búsqueda").
- Subtítulos orientativos bajo cada título de página: una línea que explica qué se hace ahí.
  Ej.: en Pedidos recibidos → "Clientes que te pidieron precio. Si respondés en el día, tu perfil lo muestra."
- Formularios: label siempre visible + ayuda debajo cuando el campo puede generar duda.
  El placeholder es ejemplo, nunca instrucción ("Ej.: Cambiar térmica que salta").
- Números legibles: precios con separador de miles ("$85.000"), fechas relativas ("hace 2 días").
- **Una sola palabra por cosa**: el cliente hace un *pedido*, el profesional le pasa un *presupuesto*
  (o "su precio"). En pantalla no se dice "solicitud" ni "cotización": esos nombres quedan en el código.
- Nunca: lorem ipsum, textos de demo, jerga técnica visible (IDs, enums, stack traces), inglés
  en la UI.

## 6. Colores / tokens de diseño

Definidos en `globals.css` con `@theme` (Tailwind v4). Contraste AA verificado.

| Token | Hex | Uso |
|---|---|---|
| `brand-600` | `#BC4A20` | **Primario** (cobre/terracota): botones primarios, links, foco. 5.1:1 sobre blanco |
| `brand-700` | `#9C3B1A` | Hover/active del primario |
| `brand-50/100` | `#FDF3EE` / `#FAE3D7` | Fondos suaves de acento, hover de items |
| `porton-600/800` | `#14473D` / `#0C322B` | **Verde portón**: pared de los encabezados (`.porton`), barra y pie |
| `esmalte-600` | `#24588A` | **Azul esmalte**: chapita de Verificado en los carteles |
| `cal` / `crema` | `#FBFAF6` / `#F3EBDA` | Fondo de página / secciones alternas |
| `trust-600` | `#166B5C` | **Verde pino**: badge Verificado, éxito de confianza. 6.4:1 sobre blanco |
| `trust-50` | `#EDF7F4` | Fondo del badge Verificado |
| `ink-900/800` | `#1C1917` / `#292623` | Títulos / texto principal |
| `ink-600/500` | `#57534A` / `#78746B` | Texto secundario / terciario (AA) |
| `ink-200/300` | `#E7E5E0` / `#D6D3CC` | Bordes de cards / de inputs |
| `ink-50/100` | `#FAFAF8` / `#F4F3F0` | Fondos suaves dentro de los paneles y skeletons |
| `success` | `#15803D` | Confirmaciones |
| `warning` | `#B45309` | Avisos, estado PENDIENTE, EN_PROGRESO |
| `danger` | `#B91C1C` | Errores, acciones destructivas, URGENTE_24H |
| `info` | `#0369A1` | Estado ABIERTA, avisos informativos (uso mínimo) |

- **Tipografía**: Hanken Grotesk (variable, `next/font/google`, self-host automático). Números
  tabulares en precios/ratings/métricas.
- **Letra de cartel**: Bevan (`font-display`), solo en títulos, precios y carteles. Nunca en textos
  largos, botones ni formularios.
- **Carteles** (`<Cartel>`, reglas en `src/lib/cartel.ts`): cada profesional tiene uno, armado con su
  nombre, su oficio y su frase. La forma y los colores salen de su dirección web, así que no cambian.
  La chapita azul cuelga solo si está verificado. Si no hay nadie, va `<CartelLibre>`.
- **Vereda** (`.vereda`): baldosas vainilla al pie de cada portón. Es el único adorno repetido.
- **Radios**: 8px inputs/botones, 12px cards, full en badges/avatares.
- **Sombras**: `shadow-card` (mínima, cards en reposo), `shadow-raised` (dropdowns/hover),
  `shadow-overlay` (dialogs). Nunca glow.
- **Targets táctiles**: ≥44px. **Foco visible**: outline 2px `brand-600` offset 2px, siempre.
- Los colores de estado de pedido, presupuesto y verificación salen del mapa único
  `src/lib/constants.ts` (enum → {label, colores, icono}) — UI y seed nunca divergen.

## 7. Botones y CTAs

- **Específicos, nunca genéricos**: "Pedir presupuesto", "Pasarle mi precio", "Enviar a 3
  profesionales", "Colgar mi cartel". Prohibido: "Enviar", "Aceptar" u "OK" sin contexto.
- Primario = la acción que la persona vino a hacer. Uno por pantalla. En el celular ocupa todo el ancho.
- Lo que no se puede deshacer pide confirmación y explica la consecuencia.
- Al enviar: texto de progreso ("Guardando…") y botón deshabilitado. Nunca doble envío.
- Lo que pide una cuenta lleva a ingresar y después vuelve a donde estaba.

## 8. Estados vacíos (reglas)

Todo estado vacío dice qué significa y ofrece una **acción**. Nunca una lista vacía muda. Cuando lo
que falta es gente o una página, va el `<CartelLibre>`: un cartel sin pintar.

| Contexto | Mensaje | Acción |
|---|---|---|
| Nadie trabaja de eso en la ciudad | "Cartel libre", con el oficio y la ciudad | Otras ciudades u oficios |
| Profesional sin pedidos | "Todavía no recibiste pedidos." | "Mejorar mi perfil" |
| Profesional al día | "Estás al día: nadie espera una respuesta tuya." | |
| Dueño sin pendientes | "Hoy no hay nada esperándote." | |
| Página inexistente | "Cartel libre. Acá no hay nadie." | "Ir al inicio" |

## 9. Mensajes de error (reglas)

1. Decir **qué pasó** y **qué hacer**, en lenguaje humano. Nunca códigos, stack traces ni jerga.
2. Errores de formulario: inline bajo el campo, color `danger` + icono, asociados con
   `aria-describedby`/`aria-invalid`; al enviar con errores, foco al primero. El texto ya
   ingresado **nunca se pierde**.
3. Error de servidor en un form: bloque arriba del CTA — "No pudimos enviarlo. Revisá tu
   conexión y probá de nuevo: lo que escribiste sigue acá."
4. Errores de página: `error.tsx` con el mismo patrón + botón "Reintentar"; 404 con salida útil
   ("Este perfil no está disponible" + "Buscar profesionales").
5. Seguridad: los errores nunca revelan si un recurso/email existe (mensajes genéricos en login
   y 404 uniforme en recursos ajenos).

## 10. Orientación en el producto

- **Una línea bajo el título** de cada panel y formulario: qué es esto y qué se hace acá.
- **El avance a la vista**: cada pedido marca por dónde va (pedido, precio, trabajo, reseña), con las
  mismas cuatro paradas para el cliente y el profesional.
- **Primero lo que espera una respuesta**: "Te toca a vos" en el panel del profesional, "Para
  resolver" en el del dueño.
- **Notas de privacidad visibles** (candado + texto corto) donde se piden datos sensibles.
- **Estados con lenguaje humano**: "Esperando precio", "Te pasó precio", "Trabajando".
- **Formularios largos** en pasos, con el progreso visible y guardado en cada uno.

## 11. Principios de accesibilidad

- Labels reales en todo control (nunca placeholder-como-label).
- Contraste AA en todo texto (la paleta de §6 ya lo garantiza; no inventar colores fuera de ella).
- Foco visible global; navegación completa por teclado (tabs, dialogs con focus-trap, escape).
- Targets ≥44px; texto base 15–16px; jerarquía con un solo H1 por página.
- Los estados nunca dependen solo del color: badge = color + texto + icono.
- Icon-buttons con `aria-label`; imágenes con `alt`; avisos con `aria-live="polite"`.
- `prefers-reduced-motion` respetado (sin pulse/transiciones para quien lo pida).

## 12. Ejemplos de textos

- **Portada:** "¿Quién te lo arregla?" · "Contalo una vez y compará tres precios" · "Pintamos tu cartel"
- **Ayudas:** "Va pintada abajo de tu nombre. Corta y concreta: qué hacés o qué te distingue."
- **Éxito:** "¡Tu cartel ya está colgado!" · "¡Gracias! Tu reseña ya se ve en el perfil."
- **Errores:** "Contanos un poco más: mínimo 50 caracteres." · "Algo falló de nuestro lado."
- **Confianza:** "El cliente compartió esta dirección solo con vos. No la difundas."
