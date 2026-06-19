'use client';
import { useEffect, useState } from 'react';
import {
  TrendingUp, DollarSign, Globe, Sparkles,
  CheckCircle2, Circle, ChevronRight, ArrowRight,
  Zap, Brain, Calculator, GitBranch, FileText, ShieldCheck,
} from 'lucide-react';
import {
  sessionStorage, transactionStorage, classificationStorage,
  simulationStorage, trackerStorage, documentStorage,
} from '@/lib/storage';
import { Session, StripeTransaction, TransactionClassification } from '@/types';
import { toUSD, formatAmount } from '@/lib/stripe-mock';
import { formatCurrency } from '@/lib/calculations';
import Link from 'next/link';

interface Activity {
  text: string;
  sub: string;
  time: string;
  type: 'tx' | 'classify' | 'doc' | 'tracker' | 'sim';
}

const NEXT_ACTION = [
  {
    condition: (d: DashboardData) => d.txCount === 0,
    icon: Zap,
    title: 'Conecta tu cuenta Stripe',
    desc: 'Importa tus transacciones para analizar tu exposición fiscal.',
    href: '/transactions',
    cta: 'Conectar Stripe',
    color: '#6359FF',
    bg: 'rgba(99,89,255,0.08)',
  },
  {
    condition: (d: DashboardData) => d.txCount > 0 && d.clsCount === 0,
    icon: Brain,
    title: 'Clasifica tus transacciones',
    desc: `Tienes ${0} transacciones sin clasificar. La IA determina cuáles son no gravables.`,
    descFn: (d: DashboardData) => `Tienes ${d.txCount} transacciones sin clasificar. La IA determina cuáles son no gravables bajo territorialidad panameña.`,
    href: '/transactions',
    cta: 'Clasificar con IA',
    color: 'var(--accent-gold)',
    bg: 'rgba(230,180,74,0.08)',
  },
  {
    condition: (d: DashboardData) => d.clsCount > 0 && !d.hasSimulation,
    icon: Calculator,
    title: 'Simula tu ahorro fiscal',
    desc: 'Tus clasificaciones están listas. Calcula cuánto ahorrarías con la estructura Panama Hub.',
    href: '/simulator',
    cta: 'Abrir simulador',
    color: 'var(--success)',
    bg: 'rgba(34,197,94,0.08)',
  },
  {
    condition: (d: DashboardData) => d.hasSimulation && d.trackerState <= 4,
    icon: GitBranch,
    title: 'Avanza en tu implementación',
    desc: 'El simulador está guardado. Revisa los pasos para constituir tu Sociedad de Emprendimiento.',
    href: '/tracker',
    cta: 'Ver roadmap',
    color: 'var(--accent-blue)',
    bg: 'rgba(59,130,246,0.08)',
  },
  {
    condition: (d: DashboardData) => d.trackerState > 4 && d.docsCount === 0,
    icon: FileText,
    title: 'Genera tu documentación corporativa',
    desc: 'Estás en el estado correcto para generar tu Pacto Social y documentos KYC.',
    href: '/documents',
    cta: 'Generar documentos',
    color: 'var(--accent-gold)',
    bg: 'rgba(230,180,74,0.08)',
  },
  {
    condition: (d: DashboardData) => d.docsCount > 0,
    icon: ShieldCheck,
    title: 'Revisa tu cumplimiento',
    desc: 'Documentos generados. Verifica tu score y las obligaciones fiscales pendientes.',
    href: '/compliance',
    cta: 'Ver cumplimiento',
    color: 'var(--success)',
    bg: 'rgba(34,197,94,0.08)',
  },
];

interface DashboardData {
  txCount: number;
  clsCount: number;
  hasSimulation: boolean;
  trackerState: number;
  docsCount: number;
}

export default function DashboardPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [transactions, setTransactions] = useState<StripeTransaction[]>([]);
  const [classifications, setClassifications] = useState<TransactionClassification[]>([]);
  const [hasSimulation, setHasSimulation] = useState(false);
  const [trackerState, setTrackerState] = useState(0);
  const [docsCount, setDocsCount] = useState(0);
  const [activity, setActivity] = useState<Activity[]>([]);

  useEffect(() => {
    const s = sessionStorage.get();
    if (!s) return;
    setSession(s);
    const txs = transactionStorage.get(s.tenantId);
    const cls = classificationStorage.get(s.tenantId);
    const sim = simulationStorage.get(s.tenantId);
    const tracker = trackerStorage.get(s.tenantId);
    const docs = documentStorage.get(s.tenantId);
    setTransactions(txs);
    setClassifications(cls);
    setHasSimulation(!!sim);
    setTrackerState(tracker.currentState);
    setDocsCount(docs.length);

    // Build cross-module activity feed
    const acts: Activity[] = [];
    txs.slice(0, 5).forEach(tx => acts.push({
      text: tx.description,
      sub: formatAmount(tx.amount, tx.currency),
      time: new Date(tx.created * 1000).toLocaleDateString('es-PA', { month: 'short', day: 'numeric' }),
      type: 'tx',
    }));
    if (cls.length > 0) acts.push({
      text: `${cls.length} transacciones clasificadas con IA`,
      sub: `${cls.filter(c => c.tax_treatment === 'no_gravable_territorialidad').length} no gravables`,
      time: 'Reciente',
      type: 'classify',
    });
    if (sim) acts.push({
      text: 'Simulación fiscal guardada',
      sub: formatCurrency(sim.netSavings),
      time: 'Reciente',
      type: 'sim',
    });
    docs.slice(0, 2).forEach(doc => acts.push({
      text: doc.title,
      sub: 'Documento generado',
      time: new Date(doc.createdAt).toLocaleDateString('es-PA', { month: 'short', day: 'numeric' }),
      type: 'doc',
    }));
    setActivity(acts.slice(0, 6));
  }, []);

  const totalVolume = transactions.reduce((sum, tx) => sum + toUSD(tx.amount, tx.currency), 0);
  const foreignPct = classifications.length > 0
    ? Math.round((classifications.filter(c => c.income_source === 'extranjera').length / classifications.length) * 100)
    : 0;
  const estimatedSavings = classifications.reduce((sum, c) => {
    if (c.tax_treatment === 'no_gravable_territorialidad') return sum + c.amount_usd * 0.25;
    return sum;
  }, 0);

  const dashData: DashboardData = {
    txCount: transactions.length,
    clsCount: classifications.length,
    hasSimulation,
    trackerState,
    docsCount,
  };

  const nextAction = NEXT_ACTION.find(a => a.condition(dashData));

  const quickSteps = [
    { label: 'Conectar Stripe', done: transactions.length > 0, href: '/transactions' },
    { label: 'Clasificar con IA', done: classifications.length > 0, href: '/transactions' },
    { label: 'Simular exposición fiscal', done: hasSimulation, href: '/simulator' },
    { label: 'Revisar implementación', done: trackerState > 4, href: '/tracker' },
    { label: 'Generar documentos', done: docsCount > 0, href: '/documents' },
  ];
  const stepsCompleted = quickSteps.filter(s => s.done).length;

  const kpis = [
    {
      label: 'Transacciones',
      value: transactions.length > 0 ? transactions.length.toString() : '—',
      sub: transactions.length > 0 ? 'Últimos 30 días' : 'Sin conectar aún',
      icon: TrendingUp,
      color: 'var(--accent-blue)',
    },
    {
      label: 'Volumen procesado',
      value: totalVolume > 0 ? formatCurrency(totalVolume) : '—',
      sub: totalVolume > 0 ? 'Total USD equivalente' : 'Conecta Stripe primero',
      icon: DollarSign,
      color: 'var(--success)',
    },
    {
      label: 'Ingreso extranjero',
      value: classifications.length > 0 ? `${foreignPct}%` : '—',
      sub: classifications.length > 0 ? 'Bajo principio de territorialidad' : 'Clasificación pendiente',
      icon: Globe,
      color: 'var(--accent-gold)',
    },
    {
      label: 'Ahorro estimado',
      value: estimatedSavings > 0 ? formatCurrency(estimatedSavings) : '—',
      sub: estimatedSavings > 0 ? 'Al aplicar estructura Panama Hub' : 'Requiere clasificación IA',
      icon: Sparkles,
      color: 'var(--accent-gold)',
      highlight: true,
    },
  ];

  const activityIcons: Record<Activity['type'], string> = {
    tx: '💳', classify: '🤖', doc: '📄', tracker: '📍', sim: '📊',
  };

  const legalFramework = [
    { item: 'Principio de Territorialidad', detail: 'Art. 694 Código Fiscal', status: 'active' },
    { item: 'Ley 186/2020 — Soc. Emprendimiento', detail: 'ISR B/.0 años 1–2', status: 'active' },
    { item: 'Ley 451 de 2024', detail: 'Marco actualizado', status: 'active' },
    { item: 'Registro AMPYME', detail: 'Sociedad de Emprendimiento', status: trackerState >= 10 ? 'active' : 'pending' },
    { item: 'Aviso de Operación', detail: 'Requisito para operar', status: trackerState >= 10 ? 'active' : 'pending' },
    { item: 'Onboarding bancario', detail: 'Cuenta empresarial PA', status: trackerState >= 11 ? 'active' : 'pending' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div>
          <p className="text-xs mb-0.5" style={{ color: 'var(--text-muted)' }}>
            {new Date().toLocaleDateString('es-PA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
          <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
            Hola, {session?.name?.split(' ')[0] ?? 'Usuario'} 👋
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--text-secondary)' }}>
            Resumen de tu estructura fiscal — Panama Hub
          </p>
        </div>
        {estimatedSavings > 0 && (
          <div
            className="px-4 py-2 rounded-lg text-right"
            style={{ background: 'rgba(230,180,74,0.08)', border: '1px solid rgba(230,180,74,0.2)' }}
          >
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Ahorro estimado</p>
            <p className="font-mono font-bold text-lg" style={{ color: 'var(--accent-gold)' }}>
              {formatCurrency(estimatedSavings)}
            </p>
          </div>
        )}
      </div>

      {/* Next action card */}
      {nextAction && (
        <Link
          href={nextAction.href}
          className="block mb-6 p-4 rounded-lg border group transition-all duration-200"
          style={{
            background: nextAction.bg,
            borderColor: `${nextAction.color}30`,
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = `${nextAction.color}60`; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = `${nextAction.color}30`; }}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ background: `${nextAction.color}20` }}
            >
              <nextAction.icon className="w-4 h-4" style={{ color: nextAction.color }} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--text-muted)' }}>Próximo paso recomendado</p>
              <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>{nextAction.title}</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                {nextAction.descFn ? nextAction.descFn(dashData) : nextAction.desc}
              </p>
            </div>
            <div
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium flex-shrink-0 transition-all"
              style={{ background: nextAction.color, color: nextAction.color === 'var(--accent-gold)' ? '#0A0F1E' : '#fff' }}
            >
              {nextAction.cta}
              <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
            </div>
          </div>
        </Link>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 mb-6">
        {kpis.map(kpi => (
          <div
            key={kpi.label}
            className="p-4 rounded-lg border"
            style={{
              background: kpi.highlight ? 'rgba(230,180,74,0.06)' : 'var(--bg-surface)',
              borderColor: kpi.highlight ? 'rgba(230,180,74,0.25)' : 'var(--border)',
            }}
          >
            <div className="flex items-center justify-between mb-2">
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{kpi.label}</p>
              <div className="w-7 h-7 rounded-md flex items-center justify-center" style={{ background: `${kpi.color}18` }}>
                <kpi.icon className="w-3.5 h-3.5" style={{ color: kpi.color }} />
              </div>
            </div>
            <p
              className="font-mono text-xl font-bold mb-0.5"
              style={{ color: kpi.highlight ? 'var(--accent-gold)' : 'var(--text-primary)' }}
            >
              {kpi.value}
            </p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{kpi.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 mb-4">
        {/* Quick Start */}
        <div className="p-4 rounded-lg border" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Inicio rápido</h2>
            <span className="text-xs font-mono" style={{ color: stepsCompleted === 5 ? 'var(--success)' : 'var(--text-muted)' }}>
              {stepsCompleted}/5 completados
            </span>
          </div>
          <div className="space-y-2.5">
            {quickSteps.map((step, i) => {
              const isNext = !step.done && (i === 0 || quickSteps[i - 1].done);
              return (
                <Link key={step.label} href={step.href} className="flex items-center gap-2.5 group">
                  {step.done
                    ? <CheckCircle2 className="w-4 h-4 flex-shrink-0" style={{ color: 'var(--success)' }} />
                    : <Circle className="w-4 h-4 flex-shrink-0" style={{ color: isNext ? 'var(--accent-gold)' : 'var(--border)' }} />
                  }
                  <span
                    className="text-sm flex-1"
                    style={{
                      color: step.done ? 'var(--text-muted)' : isNext ? 'var(--text-primary)' : 'var(--text-muted)',
                      textDecoration: step.done ? 'line-through' : 'none',
                      fontWeight: isNext ? 500 : 400,
                    }}
                  >
                    {step.label}
                  </span>
                  {isNext && <ChevronRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" style={{ color: 'var(--accent-gold)' }} />}
                </Link>
              );
            })}
          </div>
          <div className="mt-4 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
            <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${(stepsCompleted / 5) * 100}%`,
                  background: stepsCompleted === 5 ? 'var(--success)' : 'var(--accent-gold)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Legal Framework */}
        <div className="xl:col-span-2 p-4 rounded-lg border" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
          <h2 className="text-sm font-semibold mb-4" style={{ color: 'var(--text-primary)' }}>Marco legal aplicable</h2>
          <div className="space-y-0">
            {legalFramework.map((row, i) => (
              <div
                key={i}
                className="flex items-center justify-between py-2.5 border-t first:border-t-0"
                style={{ borderColor: 'var(--border)' }}
              >
                <div>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{row.item}</p>
                  <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{row.detail}</p>
                </div>
                <span
                  className="text-xs px-2 py-0.5 rounded font-medium whitespace-nowrap"
                  style={{
                    background: row.status === 'active' ? 'rgba(34,197,94,0.1)' : 'rgba(71,85,105,0.2)',
                    color: row.status === 'active' ? 'var(--success)' : 'var(--text-muted)',
                  }}
                >
                  {row.status === 'active' ? '✓ Activo' : 'Pendiente'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Activity Feed */}
      {activity.length > 0 && (
        <div className="p-4 rounded-lg border" style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}>
          <h2 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>Actividad reciente</h2>
          <div className="space-y-0">
            {activity.map((a, i) => (
              <div
                key={i}
                className="flex items-center gap-3 py-2.5 border-t first:border-t-0"
                style={{ borderColor: 'var(--border)' }}
              >
                <span className="text-base flex-shrink-0 w-6 text-center">{activityIcons[a.type]}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm truncate" style={{ color: 'var(--text-secondary)' }}>{a.text}</p>
                </div>
                <span className="text-xs font-mono flex-shrink-0" style={{ color: 'var(--accent-gold)' }}>{a.sub}</span>
                <span className="text-xs flex-shrink-0" style={{ color: 'var(--text-muted)' }}>{a.time}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state when no activity */}
      {activity.length === 0 && (
        <div
          className="p-8 rounded-lg border text-center"
          style={{ background: 'var(--bg-surface)', borderColor: 'var(--border)' }}
        >
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(230,180,74,0.1)' }}>
            <Zap className="w-6 h-6" style={{ color: 'var(--accent-gold)' }} />
          </div>
          <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-primary)' }}>Sin actividad todavía</p>
          <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
            Conecta Stripe para importar tus transacciones y comenzar el análisis.
          </p>
          <Link
            href="/transactions"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium"
            style={{ background: 'var(--accent-gold)', color: '#0A0F1E' }}
          >
            Conectar Stripe <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
