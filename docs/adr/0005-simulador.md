# 0005. Simulador: comparación por banco y plan de ahorro

- Estado: Aceptado
- Fecha: 2026-12-04

## Contexto

El simulador debe comparar el mismo CDT en distintos bancos y proyectar un plan
de ahorro mensual, reutilizando el dominio y las gráficas existentes.

## Decisión

1. **Comparación** (`compararBancos` en `domain/finance/simulator.ts`): aplica
   monto, plazo, periodicidad y base a la tasa E.A. actual de cada banco del
   catálogo y ordena por intereses netos. La **mejor opción** es la de más
   intereses netos **entre los bancos que admiten el monto** (si el monto está bajo
   el mínimo del banco, la opción se muestra marcada pero no se elige como mejor).
   Un plazo que el banco no publica solo se marca como aviso informativo.
2. **Plan de ahorro**: `proyectarAhorro` del dominio con horizonte de 1 a 30 años
   y `mesParaMeta` para saber cuándo se alcanza la meta de Ajustes.
3. **Valores iniciales desde tus datos** (`simulator/lib/defaults.ts`): el aporte
   mensual de Ajustes (o $1.000.000), el plazo más común del catálogo, el valor
   actual del portafolio, la tasa promedio ponderada (o la mejor del catálogo) y la
   inflación de Ajustes. El portafolio se obtiene con `usePortfolioData` del
   dashboard, así que el simulador no conoce tipos de inversión concretos.
4. **De la comparación al registro**: "Crear CDT con…" abre
   `/cdts/nuevo?banco=&monto=&plazo=&periodicidad=&base=`; el formulario aplica
   solo los parámetros válidos (`applyPrefill`).
5. **Gráficas compartidas** en `@/shared/charts` (entrada separada de
   `@/shared/ui`), para que Recharts solo se descargue en pantallas diferidas.
   `ProjectionChart` la usan el dashboard y el plan. El tope del eje Y se
   redondea a un número limpio (`niceCeil`) y admite una línea de meta.
6. **Pestañas** con el patrón WAI-ARIA (flechas, Inicio y Fin) y la vista activa
   en la URL (`?vista=plan`).

## Consecuencias

- (+) Todos los cálculos del simulador salen del mismo dominio que registra los
  CDT: la vista previa del formulario coincide peso a peso con la comparación.
- (−) La comparación usa las tasas del catálogo; si están desactualizadas, el
  simulador lo advierte, pero el resultado depende de que el usuario las mantenga.
