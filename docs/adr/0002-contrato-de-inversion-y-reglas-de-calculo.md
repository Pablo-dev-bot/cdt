# 0002. Contrato de inversión en dos capas y reglas de cálculo

- Estado: Aceptado
- Fecha: 2026-12-04

## Contexto

1. El requisito pide un contrato `InvestmentType` con cálculo, validación **y**
   componentes de formulario y detalle, pero `src/domain` no puede importar React
   (ADR 0001).
2. Las reglas financieras dejaban abiertos tres puntos: cómo se calculan los
   pagos periódicos, dónde se redondea y cómo se agregan inversiones distintas
   en el dashboard.

## Decisión

### Contrato en dos capas

- `src/domain/investments/types.ts` → `InvestmentType<TPosicion, TBorrador>`
  (puro): `id`, `nombre`, `calcularRendimiento`, `calcularDevengado`, `validar`
  y `resumir`.
- `src/shared/investments/types.ts` → `InvestmentModule<TPosicion, TBorrador>`
  (UI): `type` (el contrato puro), `label`, `FormComponent` y `DetailComponent`.
  Cada feature (p. ej. `features/cdt`) lo implementa.
- `resumir` convierte cualquier inversión en una `Posicion` común
  (capital, tasa, entidad, vencimiento, rendimiento, devengado). Portafolio,
  dashboard y alertas solo conocen `Posicion`, así que un tipo nuevo no los toca.
- `validar` devuelve **códigos** de error (`monto_invalido`…), no textos; la UI
  los traduce con i18n.

### Reglas de cálculo

- **Tasas** como fracción decimal (0,1 = 10 %). Al persistir en
  `numeric(7,4)` se guardan como porcentaje (10,0000) para no perder precisión;
  la conversión es tarea del repositorio.
- **Pagos periódicos:** el capital es constante; cada pago es
  `capital × ((1 + EA)^(días_periodo / base) − 1)`, con periodos de 30, 90 o
  180 días. Si el plazo no es múltiplo del periodo, el último pago cubre los
  días restantes. La retención se aplica **en cada pago**.
- **Redondeo:** el dinero se maneja en pesos enteros. Cada pago de intereses
  se redondea a peso (mitad hacia arriba); la retención es
  `round(bruto × 4 %)` y el neto es `bruto − retención`, así que siempre
  `bruto = retención + neto`. Así se reproduce exactamente el caso de prueba
  ($48.809 / $1.952 / $46.857); con valores sin redondear el neto daría
  $46.856. Las tasas nunca se redondean salvo al mostrar.
- **Devengado:** pagos ya causados + intereses del periodo en curso por días
  transcurridos. Para pago al vencimiento equivale a la fórmula con días
  transcurridos.
- **Vencimiento:** apertura + plazo en días calendario. No se modelan días
  festivos (no cambian los intereses pactados).
- **Proyección:** mes a mes con `i_m = (1 + EA)^(1/12) − 1`, retención mensual,
  reinversión del neto y aporte al final de cada mes.
- **Renovación:** `capital nuevo = capital + intereses netos + aporte`; el
  nuevo abre el día del vencimiento del anterior y guarda `renovadoDesde`.
- **Fechas:** `yyyy-MM-dd` en hora local; diferencias en días calendario
  (inmunes a cambios de horario).

## Consecuencias

- (+) Agregar un tipo de inversión = implementar `InvestmentType` + `InvestmentModule`
  y registrarlo; dashboard y alertas no cambian.
- (+) Montos siempre cuadran (bruto = retención + neto) en pantalla y en base de datos.
- (−) Con pago periódico el total es menor que al vencimiento (no hay
  capitalización dentro del CDT); es el comportamiento real y la UI debe explicarlo.
- (−) Los bancos pueden redondear distinto por un peso; se acepta esa diferencia.
