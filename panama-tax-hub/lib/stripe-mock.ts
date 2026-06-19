import { StripeTransaction } from '@/types';

function seededRandom(seed: string, index: number): number {
  let hash = index * 2654435761;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 2654435761);
  }
  return (hash >>> 0) / 4294967295;
}

const FOREIGN_CLIENTS = [
  { email: 'ceo@techstartup.io', country: 'US', company: 'TechStartup Inc' },
  { email: 'cto@berlintech.de', country: 'DE', company: 'BerlinTech GmbH' },
  { email: 'ops@latamhub.mx', country: 'MX', company: 'LatamHub' },
  { email: 'finance@northbound.ca', country: 'CA', company: 'Northbound Capital' },
  { email: 'dev@ukstartup.co.uk', country: 'GB', company: 'UK Startup Ltd' },
  { email: 'billing@paris-agency.fr', country: 'FR', company: 'Paris Agency' },
  { email: 'admin@empresa.com.br', country: 'BR', company: 'Empresa Digital BR' },
  { email: 'hello@sydney-labs.au', country: 'AU', company: 'Sydney Labs' },
  { email: 'team@madridtech.es', country: 'ES', company: 'MadridTech SL' },
  { email: 'info@bogota-vc.co', country: 'CO', company: 'Bogotá Ventures' },
  { email: 'accounts@toronto-saas.ca', country: 'CA', company: 'Toronto SaaS' },
  { email: 'payments@amsterdam-dg.nl', country: 'NL', company: 'Amsterdam Digital' },
  { email: 'cfo@sf-fund.us', country: 'US', company: 'SF Venture Fund' },
  { email: 'growth@nycstudio.us', country: 'US', company: 'NYC Studio' },
  { email: 'finance@stockholm-io.se', country: 'SE', company: 'Stockholm.io' },
];

const PRODUCT_TEMPLATES = [
  { type: 'subscription', desc: (co: string) => `${co} — Pro Plan Monthly`, pool: ['usd', 'usd', 'eur'] },
  { type: 'subscription', desc: (co: string) => `${co} — Team Plan Annual`, pool: ['usd'] },
  { type: 'subscription', desc: (co: string) => `${co} — Growth Subscription`, pool: ['usd', 'eur'] },
  { type: 'license', desc: (co: string) => `${co} — Software License Q2`, pool: ['usd', 'eur'] },
  { type: 'license', desc: (co: string) => `${co} — Enterprise Annual License`, pool: ['usd'] },
  { type: 'service', desc: (co: string) => `${co} — Consulting Services`, pool: ['usd'] },
  { type: 'service', desc: (co: string) => `${co} — Professional Services`, pool: ['usd', 'eur', 'gbp'] },
  { type: 'digital_product', desc: (co: string) => `${co} — Online Course Bundle`, pool: ['usd'] },
  { type: 'digital_product', desc: (co: string) => `${co} — Digital Asset Pack`, pool: ['usd', 'eur'] },
  { type: 'api_access', desc: (co: string) => `${co} — API Enterprise Tier`, pool: ['usd', 'gbp'] },
  { type: 'api_access', desc: (co: string) => `${co} — API Starter Plan`, pool: ['usd'] },
  { type: 'consultoria', desc: (co: string) => `${co} — Strategy Retainer`, pool: ['usd', 'eur'] },
];

const AMOUNT_RANGES: Record<string, [number, number]> = {
  '< $5,000 / mes': [25000, 220000],
  '$5,000 – $20,000 / mes': [90000, 650000],
  '$20,000 – $100,000 / mes': [280000, 1800000],
  '> $100,000 / mes': [700000, 5500000],
};

const TX_COUNTS: Record<string, number> = {
  '< $5,000 / mes': 13,
  '$5,000 – $20,000 / mes': 22,
  '$20,000 – $100,000 / mes': 34,
  '> $100,000 / mes': 47,
};

export function generatePersonalizedTransactions(
  tenantId: string,
  monthlyVolume: string
): StripeTransaction[] {
  const count = TX_COUNTS[monthlyVolume] ?? 15;
  const [minAmt, maxAmt] = AMOUNT_RANGES[monthlyVolume] ?? [100000, 500000];
  const now = Math.floor(Date.now() / 1000);
  const thirtyDaysAgo = now - 30 * 24 * 3600;
  const txs: StripeTransaction[] = [];

  for (let i = 0; i < count; i++) {
    const r = (o: number) => seededRandom(tenantId, i * 17 + o);
    const client = FOREIGN_CLIENTS[Math.floor(r(0) * FOREIGN_CLIENTS.length)];
    const tmpl = PRODUCT_TEMPLATES[Math.floor(r(1) * PRODUCT_TEMPLATES.length)];
    const amount = Math.floor(minAmt + r(2) * (maxAmt - minAmt));
    const created = Math.floor(thirtyDaysAgo + r(3) * (now - thirtyDaysAgo));
    const currency = tmpl.pool[Math.floor(r(4) * tmpl.pool.length)];

    txs.push({
      id: `pi_${tenantId.replace(/-/g, '').slice(0, 8)}_${i.toString().padStart(3, '0')}`,
      amount,
      currency,
      status: 'succeeded',
      description: tmpl.desc(client.company),
      created,
      customer: { email: client.email, address: { country: client.country } },
      metadata: {
        product_type: tmpl.type,
        billing_cycle: tmpl.type === 'subscription' ? (r(5) > 0.55 ? 'monthly' : 'annual') : undefined,
      },
    });
  }

  return txs.sort((a, b) => b.created - a.created);
}

export const MOCK_TRANSACTIONS: StripeTransaction[] = [
  { id: 'pi_test_3xK9mA', amount: 299900, currency: 'usd', status: 'succeeded', description: 'SaaS Pro Plan - Monthly Subscription', created: 1718500000, customer: { email: 'founder@acmecorp.io', address: { country: 'US' } }, metadata: { product_type: 'subscription', billing_cycle: 'monthly' } },
  { id: 'pi_test_7qR2nB', amount: 150000, currency: 'eur', status: 'succeeded', description: 'Software License Q2 2026', created: 1718450000, customer: { email: 'cto@berlintech.de', address: { country: 'DE' } }, metadata: { product_type: 'license' } },
  { id: 'pi_test_1mN4pC', amount: 500000, currency: 'usd', status: 'succeeded', description: 'Consulting Services - April 2026', created: 1718400000, customer: { email: 'ops@latamdigital.mx', address: { country: 'MX' } }, metadata: { product_type: 'service' } },
  { id: 'pi_test_8tF6vD', amount: 89900, currency: 'usd', status: 'succeeded', description: 'Online Course Bundle - Advanced', created: 1718350000, customer: { email: 'student@learner.ca', address: { country: 'CA' } }, metadata: { product_type: 'digital_product' } },
  { id: 'pi_test_2zW5kE', amount: 350000, currency: 'gbp', status: 'succeeded', description: 'API Access - Enterprise Tier', created: 1718300000, customer: { email: 'dev@ukstartup.co.uk', address: { country: 'GB' } }, metadata: { product_type: 'api_access' } },
  { id: 'pi_test_9sL8jF', amount: 75000, currency: 'usd', status: 'succeeded', description: 'Digital Templates + E-book Pack', created: 1718250000, customer: { email: 'buyer@creator.com', address: { country: 'US' } }, metadata: { product_type: 'digital_product' } },
  { id: 'pi_test_4yH3qG', amount: 220000, currency: 'brl', status: 'succeeded', description: 'Membresía Anual SaaS Platform', created: 1718200000, customer: { email: 'user@empresa.com.br', address: { country: 'BR' } }, metadata: { product_type: 'subscription' } },
  { id: 'pi_test_6cB1rH', amount: 180000, currency: 'usd', status: 'succeeded', description: 'UX/UI Design Services - Q2', created: 1718150000, customer: { email: 'client@agencynyc.us', address: { country: 'US' } }, metadata: { product_type: 'service' } },
  { id: 'pi_test_5kD7mI', amount: 420000, currency: 'usd', status: 'succeeded', description: 'SaaS Enterprise Annual License', created: 1718100000, customer: { email: 'cfo@fortune500.com', address: { country: 'US' } }, metadata: { product_type: 'license' } },
  { id: 'pi_test_3nP9xJ', amount: 65000, currency: 'eur', status: 'succeeded', description: 'Marketing Automation Subscription', created: 1718050000, customer: { email: 'mktg@paris-agency.fr', address: { country: 'FR' } }, metadata: { product_type: 'subscription' } },
];

export function formatAmount(amount: number, currency: string): string {
  const value = amount / 100;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(value);
}

export function toUSD(amount: number, currency: string): number {
  const value = amount / 100;
  const rates: Record<string, number> = { usd: 1, eur: 1.08, gbp: 1.27, brl: 0.18 };
  return value * (rates[currency.toLowerCase()] ?? 1);
}

export const COUNTRY_FLAGS: Record<string, string> = {
  US: '🇺🇸', DE: '🇩🇪', MX: '🇲🇽', CA: '🇨🇦', GB: '🇬🇧', FR: '🇫🇷', BR: '🇧🇷',
  PA: '🇵🇦', ES: '🇪🇸', AR: '🇦🇷', CO: '🇨🇴', CL: '🇨🇱', PE: '🇵🇪',
};

export const PRODUCT_TYPE_LABELS: Record<string, string> = {
  subscription: 'Suscripción',
  license: 'Licencia',
  service: 'Servicio',
  digital_product: 'Producto Digital',
  api_access: 'API Access',
  consultoria: 'Consultoría',
};

export const PRODUCT_TYPE_COLORS: Record<string, string> = {
  subscription: 'bg-blue-500/20 text-blue-400',
  license: 'bg-purple-500/20 text-purple-400',
  service: 'bg-amber-500/20 text-amber-400',
  digital_product: 'bg-green-500/20 text-green-400',
  api_access: 'bg-cyan-500/20 text-cyan-400',
  consultoria: 'bg-orange-500/20 text-orange-400',
};
