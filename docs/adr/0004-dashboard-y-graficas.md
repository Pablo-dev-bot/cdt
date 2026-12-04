# 0004. Dashboard por registro de widgets, fuentes de portafolio y gráficas accesibles

- Estado: Aceptado
- Fecha: 2026-12-04

## Contexto

El dashboard debe crecer con nuevos tipos de inversión (fondos, cuentas, dólares…)
sin modificarse, y sus gráficas deben ser legibles en celular, en modo oscuro y
para personas con daltonismo.

## Decisión

### Datos: fuentes de portafolio

- Cada tipo de inversión registra en su `AppModule` una o más `PortfolioSource`
  (`shared/investments`): `subscribe`/`getState` (compatibles con
  `useSyncExternalStore`), `load`/`reload`, `getPosiciones(hoy)` (vía
  `InvestmentType.resumir`) y `detailPath(id)`.
- El dashboard combina todas las fuentes (`combineSources`, snapshot cacheado),
  junto con bancos y ajustes, y calcula todo una sola vez con la función pura
  `buildPortfolioData`. Los widgets leen el resultado con `usePortfolio()`.
- Los CDT son la primera fuente (`features/cdt/portfolioSource.ts`).

### Presentación: registro de widgets

- Los widgets se declaran en `AppModule.widgets` (id, orden, tamaño). El dashboard
  no conoce ninguno: los ordena y los renderiza en una grilla de 2 columnas en el
  celular y 4 en escritorio.
- Cada widget se carga en diferido (`React.lazy`) y queda aislado con `Suspense`
  y un `ErrorBoundary`: si uno falla, el resto sigue funcionando.
- Sin posiciones, el dashboard muestra una bienvenida con llamado a la acción en
  vez de indicadores en cero.

### Gráficas (método de la skill _dataviz_)

- **Forma:** capital por banco = donut (lo pidió el requisito; leyenda con % y
  monto); tasas por banco = barras horizontales en HTML con el nombre completo
  sobre cada barra (con Recharts los nombres se recortaban y quedaban idénticos);
  vencimientos = columnas; crecimiento = 3 líneas en **un solo eje**.
- **Color:** la paleta de series (azul, naranja, aqua) se validó con el script
  de la skill sobre las superficies de la app (`#ffffff` y `#0f172a`): pasa la
  separación para daltonismo (ΔE ≥ 12,6) y el piso de visión normal. En modo claro,
  naranja y aqua quedan bajo 3:1 de contraste con el fondo, lo que obliga a llevar
  leyenda con texto y tabla.
- **Colores de banco:** el donut usa el color de cada banco, que es el mismo en
  ambos temas. Se ofrecen 6 muestras validadas en los dos modos. Se excluyeron el
  amarillo y el rosa porque fallan la banda de luminosidad sobre el fondo oscuro.
  Los datos de ejemplo usan las 3 primeras.
- **Accesibilidad:** cada gráfica tiene su tabla equivalente ("Ver datos en
  tabla"); los tooltips muestran primero el valor y nunca son la única vía al dato.
  El texto nunca va en el color de la serie, y los estados (alerta y riesgo)
  siempre llevan ícono y texto.
- **Marcas:** barras de 24 px o menos con 4 px de redondeo en la punta, líneas
  de 2 px y grilla de línea fina continua.
- **Cifra principal:** el capital invertido. Su tamaño es fluido (48 px o más
  desde 480 px de ancho) para que no se parta en celulares angostos.

### Rendimiento

- React y el router van en un fragmento `react-vendor` (`codeSplitting` de
  Rolldown), que se cachea entre despliegues.
- Recharts solo lo importan widgets diferidos: no pesa en el arranque (unos
  160 kB comprimidos al inicio; las gráficas, unos 130 kB, llegan después).

## Consecuencias

- (+) Un tipo de inversión nuevo aparece en KPIs, gráficas y alertas solo con
  registrar su `PortfolioSource`; un widget nuevo, solo con declararlo.
- (+) Paleta verificada con un script, no a ojo.
- (−) El usuario puede elegir un color libre para un banco (selector nativo); fuera
  de las muestras, la distinción de colores no está garantizada. La leyenda y la
  tabla siguen identificando cada banco por su nombre.
