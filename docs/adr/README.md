# Registro de decisiones de arquitectura (ADR)

Cada decisión importante se documenta en un archivo `NNNN-titulo-corto.md`
con la plantilla de abajo. Los ADR no se editan después de aceptados: si una
decisión cambia, se crea uno nuevo que la reemplaza ("Reemplazado por 00XX").

| #    | Decisión                                                                                       | Estado   |
| ---- | ---------------------------------------------------------------------------------------------- | -------- |
| 0001 | [Arquitectura y stack](0001-arquitectura-y-stack.md)                                           | Aceptado |
| 0002 | [Contrato de inversión y reglas de cálculo](0002-contrato-de-inversion-y-reglas-de-calculo.md) | Aceptado |
| 0003 | [Repositorios y estado](0003-repositorios-y-estado.md)                                         | Aceptado |
| 0004 | [Dashboard y gráficas](0004-dashboard-y-graficas.md)                                           | Aceptado |
| 0005 | [Simulador](0005-simulador.md)                                                                 | Aceptado |
| 0006 | [Supabase](0006-supabase.md)                                                                   | Aceptado |
| 0007 | [Neon: API v1, Drizzle y Clerk](0007-neon-api-clerk.md)                                        | Aceptado |
| 0008 | [Calidad y accesibilidad](0008-calidad-y-accesibilidad.md)                                     | Aceptado |

## Plantilla

```md
# NNNN. Título

- Estado: Propuesto | Aceptado | Reemplazado por NNNN
- Fecha: AAAA-MM-DD

## Contexto

¿Qué problema o fuerza obliga a decidir?

## Decisión

¿Qué se decidió?

## Consecuencias

¿Qué se gana, qué se pierde y qué queda pendiente?
```
