# OficiosCerca — Guía de marca y producto

> Documento canónico de identidad, tono y reglas de UX. Toda pantalla, texto y componente debe
> poder auditarse contra este archivo. Si el código contradice a BRAND.md, el código está mal.

---

## 1. Propuesta de valor

**Para clientes:** "Encontrá profesionales de confianza cerca tuyo. Pedí presupuesto gratis,
compará opciones y elegí con tranquilidad."

**Para profesionales:** "Conseguí clientes en tu zona sin pagar por adelantado. Mostrá tu
trabajo, recibí solicitudes y cotizá desde el celular."

**Diferencial:** cercanía local + confianza verificable (reseñas reales, badge de verificación,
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
  Ej.: en Solicitudes → "Acá vas a ver todos los presupuestos que pediste y sus respuestas."
- Formularios: label siempre visible + ayuda debajo cuando el campo puede generar duda.
  El placeholder es ejemplo, nunca instrucción ("Ej.: Cambiar térmica que salta").
- Números legibles: precios con separador de miles ("$85.000"), fechas relativas ("hace 2 días").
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
- Los colores de estado de solicitud/cotización/verificación salen del mapa único
  `src/lib/constants.ts` (enum → {label, colores, icono}) — UI y seed nunca divergen.

## 7. Botones y CTAs

- **Específicos, nunca genéricos**: "Pedir presupuesto", "Buscar profesionales", "Enviar
  cotización", "Completar mi perfil", "Ver mis solicitudes", "Dejá tu reseña".
  Prohibido: "Enviar", "Continuar", "Aceptar", "OK" sin contexto.
- Primario = la acción que el usuario vino a hacer. Uno por pantalla. Full-width en mobile
  cuando es el CTA principal del flujo.
- Botones destructivos (cancelar solicitud, suspender) siempre con confirm dialog que explica
  la consecuencia ("El profesional va a dejar de verla. Esto no se puede deshacer.").
- En submit: spinner + texto de progreso ("Enviando…") + deshabilitado. Nunca doble submit.
- Acciones que requieren sesión (favorito, pedir presupuesto) → redirigen a login con retorno y
  un toast que explica por qué.

## 8. Estados vacíos (reglas)

Todo empty state tiene **tres partes**: icono (lucide 40px `ink-400`) + explicación en una línea
de qué significa + **acción sugerida** (botón o link). Nunca una lista vacía muda.

| Contexto | Mensaje canónico | Acción |
|---|---|---|
| Búsqueda sin resultados | "No encontramos profesionales con esos filtros." | "Quitar filtros" + sugerencia |
| Cliente sin solicitudes | "Todavía no pediste ningún presupuesto." | "Buscar profesionales" |
| Pro sin leads | "Todavía no recibiste solicitudes. Cuando un cliente te contacte, las vas a ver acá. Un perfil completo aparece mejor en las búsquedas." | "Mejorar mi perfil" |
| Sin cotización aún (cliente) | "Todavía no te cotizó. Podés mandarle un mensaje si querés agregar información." | ir a Mensajes |
| Sin mensajes | "Todavía no hay mensajes. Escribile para coordinar detalles." | foco en el input |
| Sin favoritos | "Todavía no guardaste favoritos. Tocá el corazón en un perfil para tenerlo a mano." | "Explorar profesionales" |
| Perfil sin reseñas | "Todavía no tiene reseñas. Puede ser un gran descubrimiento." | — |
| Perfil pro incompleto | Banner: "Te falta completar tu perfil. Los perfiles completos reciben más solicitudes." | "Completar mi perfil" |
| Pro no verificado | Banner según estado (en revisión / rechazada con motivo + re-enviar) | CTA correspondiente |
| Admin sin pendientes | "No hay verificaciones pendientes. Todo al día." | — |

## 9. Mensajes de error (reglas)

1. Decir **qué pasó** y **qué hacer**, en lenguaje humano. Nunca códigos, stack traces ni jerga.
2. Errores de formulario: inline bajo el campo, color `danger` + icono, asociados con
   `aria-describedby`/`aria-invalid`; al enviar con errores, foco al primero. El texto ya
   ingresado **nunca se pierde**.
3. Error de servidor en un form: bloque arriba del CTA — "No pudimos enviar tu solicitud.
   Tus datos siguen acá: probá de nuevo."
4. Errores de página: `error.tsx` con el mismo patrón + botón "Reintentar"; 404 con salida útil
   ("Este perfil no existe o ya no está disponible." + "Buscar profesionales").
5. Seguridad: los errores nunca revelan si un recurso/email existe (mensajes genéricos en login
   y 404 uniforme en recursos ajenos).

## 10. Guías de usuario (orientación en producto)

- **Subtítulo orientativo en cada página** de dashboard y formulario (qué es esto, qué hago acá).
- **Explicar el paso siguiente** al completar una acción: al enviar solicitud → "Te avisamos
  cuando [pro] responda. Podés ver el estado en Mis solicitudes."
- **Notas de privacidad visibles** (icono candado + texto corto) donde se piden datos sensibles:
  dirección ("Solo la ve este profesional. Nunca aparece en público."), teléfono ("Si lo ocultás,
  los clientes te contactan solo por la app.").
- **Estados con lenguaje humano**: los badges técnicos siempre acompañados de la explicación en
  el detalle ("Cotizada: el profesional ya te envió un presupuesto. Revisalo y decidí.").
- **Onboarding y forms largos**: divididos en pasos con progreso visible ("Paso 2 de 4") y
  guardado por paso; nada se pierde al abandonar.
- **"Cómo funciona" en la landing** en 3 pasos + FAQ simple para dudas frecuentes (¿cuánto
  cuesta?, ¿estoy obligado a contratar?, ¿quién ve mis datos?).

## 11. Principios de accesibilidad

- Labels reales en todo control (nunca placeholder-como-label).
- Contraste AA en todo texto (la paleta de §6 ya lo garantiza; no inventar colores fuera de ella).
- Foco visible global; navegación completa por teclado (tabs, dialogs con focus-trap, escape).
- Targets ≥44px; texto base 15–16px; jerarquía con un solo H1 por página.
- Los estados nunca dependen solo del color: badge = color + texto + icono.
- Icon-buttons con `aria-label`; imágenes con `alt`; toasts con `aria-live="polite"`.
- `prefers-reduced-motion` respetado (sin pulse/transiciones para quien lo pida).

## 12. Ejemplos de microcopy (canónicos)

**Hero:** "Encontrá un profesional de confianza cerca tuyo" / "Electricistas, plomeros, gasistas
y más. Pedí presupuesto gratis y sin compromiso."

**CTAs:** "Buscar profesionales" · "Pedir presupuesto" · "Sumate como profesional" · "Crear
cuenta" · "Ingresar" · "Enviar solicitud" · "Enviar cotización" · "Aceptar cotización" ·
"Publicar mi perfil" · "Completar mi perfil" · "Empezar trabajo" · "Marcar como finalizado" ·
"Dejá tu reseña".

**Ayudas de formulario:** "Contá el problema con detalle: qué pasa, desde cuándo, qué probaste.
No hace falta que sea perfecto; el profesional puede pedirte más detalles." · "Si no sabés el
presupuesto, dejalo vacío. El profesional te va a cotizar."

**Confirmaciones:** "¿Aceptás esta cotización? Al aceptar, [pro] va a coordinar con vos el
trabajo." · "¿Terminaste el trabajo? El cliente va a poder dejarte una reseña."

**Toasts de éxito:** "¡Listo! Tu solicitud llegó a [pro]. Te avisamos cuando responda." ·
"Cotización enviada." · "Perfil actualizado." · "Reseña publicada. ¡Gracias por contar tu
experiencia!" · "Guardado en favoritos." (+ "Deshacer")

**Errores:** "Email o contraseña incorrectos. Revisá los datos e intentá de nuevo." · "Ya existe
una cuenta con ese email. ¿Querés ingresar?" · "Completá este campo." · "Contanos un poco más:
mínimo 20 caracteres." · "Algo salió mal de nuestro lado. Probá de nuevo en un momento."

**Confianza:** "Tu dirección exacta solo la ve el profesional que elegiste." · "Los profesionales
con insignia Verificado fueron revisados por nuestro equipo." · "Las reseñas son de clientes que
contrataron de verdad."
