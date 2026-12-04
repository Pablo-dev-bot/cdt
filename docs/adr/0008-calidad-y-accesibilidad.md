# 0008. Accesibilidad AA y calidad verificadas con pruebas automáticas

- Estado: Aceptado
- Fecha: 2026-12-04

## Contexto

El requisito pide accesibilidad AA (contraste, etiquetas, teclado) y una app
mantenible a largo plazo. Revisar a mano es frágil: cada cambio de UI puede
romper algo sin que nadie lo note.

## Decisión

1. **Auditoría automática con axe-core** (`src/test/a11y.test.tsx`): cada pantalla
   se renderiza con datos de ejemplo y se audita con las reglas WCAG 2.x A/AA y
   _best-practice_. También el menú de acciones y el diálogo de confirmación
   abiertos (que se renderizan en un portal). La primera corrida encontró cuatro
   problemas reales, ya corregidos:
   - dos navegaciones con el mismo nombre;
   - títulos de tarjeta `h3` sin `h2`;
   - un `dd` sin `dt` en el simulador;
   - la página 404 sin `h1`.
2. **Contraste calculado** (`src/test/contrast.test.ts`): lee los tokens de
   `src/index.css` y aplica la fórmula de WCAG en ambos temas. Exige 4,5:1 para el
   texto (también el de las etiquetas sobre su fondo tintado y el de los botones) y
   3:1 para los bordes de controles y el foco (criterio 1.4.11). Resultado:
   - `--warn` claro pasó de `#b45309` a `#a8480a` (sobre su tinte daba 4,39:1);
   - se agregó `--border-strong` para campos, selectores e interruptores, porque el
     borde decorativo (1,2:1) no identificaba los controles.
3. **Movimiento reducido**: con `prefers-reduced-motion` se anulan animaciones y
   transiciones.
4. **Gráficas**: la paleta se valida con un script (ADR 0004) y cada gráfica tiene
   su tabla equivalente.
5. **i18n**: todos los textos, incluidas abreviaturas (`E.A.`, `NMV`, `—`), viven en
   `shared/i18n` (`formatTasaEA`, `formatTasaNmv`, `t.units`).
6. **Cobertura del dominio**: 99 % de líneas y 100 % de funciones, con casos borde
   (todos los bancos bajo el mínimo, monto 0, datos externos inválidos).
7. **Pruebas aisladas del entorno**: Vitest fija `VITE_DB_PROVIDER=local` sin claves,
   para no depender de `.env.local` ni tocar proyectos reales.
8. **Panel de depuración** detrás de `VITE_FF_DEBUG_PANEL` y **cabeceras de
   seguridad** en `vercel.json` (nosniff, frame DENY, HSTS, Referrer y Permissions
   Policy).

## Consecuencias

- (+) Una regresión de accesibilidad o de contraste rompe `npm run check`, igual que
  un error de tipos.
- (−) axe en jsdom no mide el contraste ni el layout reales. Por eso existe la prueba
  de tokens, y en cada fase se revisó la app en el navegador (celular de 300 px,
  escritorio y modo oscuro).
- (−) Las pruebas de pantalla completa tardan más (carga diferida y PGlite); algunas
  tienen límites de tiempo mayores, documentados en el código.
