'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  LayoutDashboard, ArrowLeftRight, Calculator, GitBranch,
  FileText, ShieldCheck, Settings, LogOut,
} from 'lucide-react';
import {
  sessionStorage, transactionStorage, classificationStorage,
  simulationStorage, trackerStorage, documentStorage,
} from '@/lib/storage';
import { Session } from '@/types';

interface ProgressState {
  txCount: number;
  clsCount: number;
  hasSimulation: boolean;
  trackerState: number;
  docsCount: number;
  complianceScore: number;
}

function ComplianceRing({ score }: { score: number }) {
  const r = 14;
  const circ = 2 * Math.PI * r;
  const progress = (score / 100) * circ;
  const color = score >= 70 ? '#22C55E' : score >= 40 ? '#F59E0B' : '#EF4444';

  return (
    <div style={{ position: 'relative', width: 36, height: 36, flexShrink: 0 }}>
      <svg width="36" height="36" viewBox="0 0 36 36" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="18" cy="18" r={r} fill="none" stroke="var(--border)" strokeWidth="3" />
        <circle
          cx="18" cy="18" r={r} fill="none"
          stroke={color} strokeWidth="3"
          strokeDasharray={`${progress} ${circ}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.6s ease' }}
        />
      </svg>
      <span style={{
        position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
        justifyContent: 'center', fontSize: 9, fontWeight: 600, color,
      }}>
        {score}
      </span>
    </div>
  );
}

function StatusDot({ status }: { status: 'done' | 'partial' | 'pending' }) {
  const colors = { done: '#22C55E', partial: '#F59E0B', pending: 'var(--border)' };
  return (
    <span style={{
      display: 'inline-block', width: 6, height: 6, borderRadius: '50%',
      background: colors[status], flexShrink: 0, marginLeft: 'auto',
    }} />
  );
}

export function Sidebar({ session }: { session: Session | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const [progress, setProgress] = useState<ProgressState>({
    txCount: 0, clsCount: 0, hasSimulation: false,
    trackerState: 0, docsCount: 0, complianceScore: 0,
  });

  useEffect(() => {
    if (!session) return;
    const id = session.tenantId;
    const txs = transactionStorage.get(id);
    const cls = classificationStorage.get(id);
    const sim = simulationStorage.get(id);
    const tracker = trackerStorage.get(id);
    const docs = documentStorage.get(id);

    let score = 0;
    if (txs.length > 0) score += 20;
    if (cls.length > 0) score += 25;
    if (tracker.currentState > 4) score += 20;
    if (tracker.currentState > 8) score += 15;
    if (docs.length > 0) score += 10;
    if (tracker.currentState >= 14) score += 10;

    setProgress({
      txCount: txs.length,
      clsCount: cls.length,
      hasSimulation: !!sim,
      trackerState: tracker.currentState,
      docsCount: docs.length,
      complianceScore: score,
    });
  }, [session, pathname]);

  const logout = () => {
    sessionStorage.clear();
    router.push('/auth');
  };

  const NAV = [
    {
      href: '/dashboard',
      icon: LayoutDashboard,
      label: 'Dashboard',
      badge: null,
      status: 'done' as const,
    },
    {
      href: '/transactions',
      icon: ArrowLeftRight,
      label: 'Transacciones',
      badge: progress.txCount > 0 ? `${progress.txCount}` : null,
      status: (progress.clsCount > 0 ? 'done' : progress.txCount > 0 ? 'partial' : 'pending') as 'done' | 'partial' | 'pending',
    },
    {
      href: '/simulator',
      icon: Calculator,
      label: 'Simulador',
      badge: null,
      status: (progress.hasSimulation ? 'done' : progress.clsCount > 0 ? 'partial' : 'pending') as 'done' | 'partial' | 'pending',
    },
    {
      href: '/tracker',
      icon: GitBranch,
      label: 'Implementación',
      badge: `${progress.trackerState}/14`,
      status: (progress.trackerState >= 14 ? 'done' : progress.trackerState > 0 ? 'partial' : 'pending') as 'done' | 'partial' | 'pending',
    },
    {
      href: '/documents',
      icon: FileText,
      label: 'Documentos',
      badge: progress.docsCount > 0 ? `${progress.docsCount}` : null,
      status: (progress.docsCount >= 3 ? 'done' : progress.docsCount > 0 ? 'partial' : 'pending') as 'done' | 'partial' | 'pending',
    },
    {
      href: '/compliance',
      icon: ShieldCheck,
      label: 'Cumplimiento',
      badge: null,
      status: (progress.complianceScore >= 70 ? 'done' : progress.complianceScore >= 40 ? 'partial' : 'pending') as 'done' | 'partial' | 'pending',
    },
  ];

  const stepsCompleted = [
    progress.txCount > 0,
    progress.clsCount > 0,
    progress.hasSimulation,
    progress.trackerState > 4,
    progress.docsCount > 0,
  ].filter(Boolean).length;

  return (
    <aside
      className="fixed left-0 top-0 h-full flex flex-col border-r z-30"
      style={{ width: 240, background: 'var(--bg-surface)', borderColor: 'var(--border)' }}
    >
      {/* Logo */}
      <div className="px-5 py-5 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-base">🇵🇦</span>
          <span className="font-mono font-bold text-base tracking-wide" style={{ color: 'var(--accent-gold)' }}>TAXTECH</span>
          <span
            className="ml-auto text-xs px-1.5 py-0.5 rounded font-mono"
            style={{ background: 'rgba(230,180,74,0.12)', color: 'var(--accent-gold)', border: '1px solid rgba(230,180,74,0.2)' }}
          >
            starter
          </span>
        </div>
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Panama Tax Infrastructure</p>
      </div>

      {/* Progress summary */}
      {!session?.isAdmin && (
        <div className="px-4 py-3 border-b" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>Configuración</span>
            <span className="text-xs font-mono" style={{ color: stepsCompleted === 5 ? 'var(--success)' : 'var(--accent-gold)' }}>
              {stepsCompleted}/5
            </span>
          </div>
          <div className="h-1 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                background: stepsCompleted === 5
                  ? 'var(--success)'
                  : 'linear-gradient(90deg, var(--accent-gold), #f5991d)',
                width: `${(stepsCompleted / 5) * 100}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-0.5 overflow-y-auto">
        {NAV.map(({ href, icon: Icon, label, badge, status }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150"
              style={{
                background: active ? 'rgba(230,180,74,0.1)' : 'transparent',
                color: active ? 'var(--accent-gold)' : 'var(--text-secondary)',
                borderLeft: active ? '2px solid var(--accent-gold)' : '2px solid transparent',
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="flex-1 truncate">{label}</span>
              {badge && (
                <span
                  className="text-xs px-1.5 py-0.5 rounded font-mono"
                  style={{
                    background: active ? 'rgba(230,180,74,0.2)' : 'var(--bg-elevated)',
                    color: active ? 'var(--accent-gold)' : 'var(--text-muted)',
                  }}
                >
                  {badge}
                </span>
              )}
              {!badge && <StatusDot status={status} />}
            </Link>
          );
        })}

        {session?.isAdmin && (
          <Link
            href="/admin"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-150"
            style={{
              background: pathname.startsWith('/admin') ? 'rgba(207,70,68,0.1)' : 'transparent',
              color: pathname.startsWith('/admin') ? 'var(--accent-red)' : 'var(--text-secondary)',
              borderLeft: pathname.startsWith('/admin') ? '2px solid var(--accent-red)' : '2px solid transparent',
            }}
          >
            <Settings className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1">Admin Panel</span>
          </Link>
        )}
      </nav>

      {/* Compliance indicator */}
      {!session?.isAdmin && progress.complianceScore > 0 && (
        <div
          className="mx-3 mb-2 px-3 py-2.5 rounded-lg flex items-center gap-2.5"
          style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}
        >
          <ComplianceRing score={progress.complianceScore} />
          <div style={{ minWidth: 0 }}>
            <p className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>Score de cumplimiento</p>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {progress.complianceScore >= 70 ? 'En regla' : progress.complianceScore >= 40 ? 'En progreso' : 'Requiere atención'}
            </p>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="p-3 border-t" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-2.5 px-2 py-1.5 mb-1">
          <div
            className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold"
            style={{ background: 'rgba(230,180,74,0.15)', color: 'var(--accent-gold)' }}
          >
            {session?.name?.[0]?.toUpperCase() ?? 'U'}
          </div>
          <div style={{ minWidth: 0 }}>
            <p className="text-xs font-medium truncate" style={{ color: 'var(--text-secondary)' }}>
              {session?.name ?? 'Usuario'}
            </p>
            <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{session?.email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all"
          style={{ color: 'var(--text-muted)' }}
          onMouseEnter={e => {
            e.currentTarget.style.color = 'var(--accent-red)';
            e.currentTarget.style.background = 'rgba(207,70,68,0.08)';
          }}
          onMouseLeave={e => {
            e.currentTarget.style.color = 'var(--text-muted)';
            e.currentTarget.style.background = 'transparent';
          }}
        >
          <LogOut className="w-3.5 h-3.5" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
