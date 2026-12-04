import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { t } from '@/shared/i18n'
import { PortfolioContext } from '../../hooks/portfolioContext'
import type { PortfolioData } from '../../lib/portfolioData'
import { makePortfolioData } from '../../lib/testData'
import { AlertsWidget } from './AlertsWidget'
import {
  AccruedWidget,
  GoalWidget,
  HeroWidget,
  NextMaturityWidget,
  ProjectedWidget,
  RateWidget,
  WithholdingWidget,
} from './KpiWidgets'

function renderWidget(widget: ReactNode, data: PortfolioData = makePortfolioData()) {
  const router = createMemoryRouter([
    { path: '/', element: <PortfolioContext value={data}>{widget}</PortfolioContext> },
  ])
  return render(<RouterProvider router={router} />)
}

describe('KPIs del dashboard', () => {
  it('capital invertido como cifra principal, con valor actual y CDT activos', () => {
    renderWidget(<HeroWidget />)
    expect(screen.getByText(t.dashboard.hero.label)).toBeInTheDocument()
    expect(screen.getByText('$4.000.000')).toBeInTheDocument()
    expect(screen.getByText(/2 CDT activos/)).toBeInTheDocument()
  })

  it('intereses netos proyectados y retención estimada (caso oficial + CDT al 12 %)', () => {
    const data = makePortfolioData()
    renderWidget(
      <>
        <ProjectedWidget />
        <WithholdingWidget />
      </>,
      data,
    )
    // $46.857 (caso oficial) + intereses netos del CDT de $3.000.000 al 12 % a 360 días.
    expect(data.resumen.proyectado.neto).toBe(46_857 + 345_600)
    expect(screen.getByText('$392.457')).toBeInTheDocument()
    expect(screen.getByText('$16.352')).toBeInTheDocument()
    expect(screen.getByText('4 % de $408.809 en intereses brutos')).toBeInTheDocument()
  })

  it('devengado a hoy', () => {
    const data = makePortfolioData()
    renderWidget(<AccruedWidget />, data)
    expect(screen.getByText(t.dashboard.kpi.accrued)).toBeInTheDocument()
    expect(data.resumen.devengado.neto).toBeGreaterThan(0)
  })

  it('tasa promedio ponderada y tasa real', () => {
    renderWidget(<RateWidget />)
    expect(screen.getByText('11,50% E.A.')).toBeInTheDocument()
    expect(screen.getByText('Tasa real: 6,19%')).toBeInTheDocument()
  })

  it('tasa real negativa: en rojo con ícono y texto, no solo color', () => {
    renderWidget(<RateWidget />, makePortfolioData({ settings: { inflacionAnual: 0.2 } }))
    const real = screen.getByText(/Tasa real negativa/)
    expect(real.closest('span')).toHaveClass('text-risk')
    expect(real.closest('span')?.querySelector('svg')).not.toBeNull()
  })

  it('próximo vencimiento enlaza al CDT', () => {
    renderWidget(<NextMaturityWidget />)
    expect(screen.getByRole('link', { name: '7 dic 2026' })).toHaveAttribute('href', '/cdts/c1')
    expect(screen.getByText('Vence en 3 días')).toBeInTheDocument()
  })

  it('progreso a la meta con barra accesible', () => {
    const data = makePortfolioData()
    renderWidget(<GoalWidget />, data)
    // Meta $8.000.000; actual = capital $4.000.000 + intereses netos devengados.
    const esperado = Math.round(((4_000_000 + data.resumen.devengado.neto) / 8_000_000) * 100)
    const bar = screen.getByRole('progressbar', { name: t.dashboard.kpi.goal })
    expect(Number(bar.getAttribute('aria-valuenow'))).toBe(esperado)
    expect(screen.getByText(`${String(esperado)}%`)).toBeInTheDocument()
  })

  it('sin meta definida invita a definirla', () => {
    renderWidget(<GoalWidget />, makePortfolioData({ settings: { metaAhorro: 0 } }))
    expect(screen.getByText(t.dashboard.kpi.goalEmpty)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: t.dashboard.kpi.goalEmptyAction })).toHaveAttribute(
      'href',
      '/ajustes',
    )
  })
})

describe('AlertsWidget', () => {
  it('lista alertas con etiqueta de severidad y enlace', () => {
    renderWidget(<AlertsWidget />)
    const links = screen.getAllByRole('link')
    expect(links.map((l) => l.getAttribute('href'))).toEqual(['/cdts/c1', '/bancos/b2/editar'])
    expect(links[0]).toHaveTextContent('Alerta: Tu CDT en Banco Uno vence en 3 días.')
  })

  it('no renderiza nada sin alertas', () => {
    const { container } = renderWidget(<AlertsWidget />, makePortfolioData({ cdts: [], banks: [] }))
    expect(container).toBeEmptyDOMElement()
  })
})
