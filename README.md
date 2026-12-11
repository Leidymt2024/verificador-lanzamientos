# Verificador de lanzamientos

En un lanzamiento con directo, un enlace mal puesto cuesta dinero. Esta herramienta comprueba fechas, enlaces y mensajes antes de que salgan. Tiene dos partes:

1. **Panel web** (`index.html`): introduces los datos del lanzamiento y te muestra los errores al momento. También genera el calendario de emails y WhatsApp y calcula la conversión del embudo.
2. **Script de terminal** (`comprobar-enlaces.mjs`): visita cada enlace de verdad y comprueba que responde y que no pierde la UTM al redirigir.

## Panel web

Ábrelo en el navegador; no necesita instalación.

**Control de calidad.** Revisa automáticamente:
- Que no falte ningún enlace (landing, directo, replay y pago), que todos sean URLs válidas con https y sin espacios.
- Que todos lleven el `utm_campaign` de este lanzamiento y no el de otro.
- Que dos enlaces no apunten a la misma página, como un replay que lleva a la sala del directo.
- Que no queden restos del lanzamiento anterior en los enlaces.
- Que las fechas estén en orden: directo en el futuro, cierre después del directo y replay que no termine antes del directo.
- Que ningún mensaje se programe después del cierre o en una fecha que ya ha pasado.

**Calendario de comunicaciones.** A partir de la fecha del directo y del cierre genera 8 mensajes:
- Anuncio a 7 días.
- Recordatorio el día anterior.
- Mensaje el mismo día.
- Avisos 1 hora antes y en directo.
- Replay.
- Cierre a 24 horas y a 2 horas.

Cada mensaje lleva ya su enlace correcto. Se copian uno a uno o todos en CSV para importarlos en la herramienta de envío.

**Embudo.** Con las cifras de visitas, registros, asistentes y ventas calcula la conversión de cada paso, la compara con el objetivo y señala el paso más flojo.

## Script de terminal

Necesita Node.js 18 o superior.

```bash
# 1. En el panel, pulsa "Copiar JSON para el script" y guárdalo como lanzamiento.json
# 2. Ejecuta:
node comprobar-enlaces.mjs lanzamiento.json
```

Para cada enlace muestra:
- El código HTTP y el tiempo de respuesta.
- Si redirige y si en la redirección se pierde la UTM.
- Si la campaña no coincide o si el enlace está duplicado.

Si encuentra algún error, termina con código 1. Por eso puede usarse como paso previo obligatorio en una automatización, por ejemplo antes de programar los envíos.

## Cómo se hizo

Construido con **Claude Code**. Yo definí los problemas a resolver, sacados de cómo fallan los lanzamientos reales: UTMs de la campaña anterior, replays que apuntan al directo, mensajes programados después del cierre. Después revisé y probé lo que generaba el agente. El script se probó contra un servidor local que simula páginas rotas (404), redirecciones que pierden la UTM y enlaces duplicados.

## Siguientes pasos

- Leer el calendario desde la herramienta de email o el CRM mediante su API, en lugar de introducirlo a mano.
- Ejecutar el script cada mañana durante el lanzamiento y avisar por Slack o WhatsApp si algún enlace cae.
- Añadir un agente de IA que revise el texto de cada mensaje frente a los datos del lanzamiento.

---
Leidy Troconis · Tenerife
