import type { State, Id, ISODate, Asset, AssetCategory, AssetDisposal, DepreciationMethod, DepreciationRun } from './types';
import { DomainError } from './types';
import { r2, sum, addMonths, addDays } from './money';
import { nextId, audit, mapped, nextNumber, requirePost, requireRole, PARTNER_ROLES, accountById, apAccountFor } from './core';
import { createDraft, postEntry, reverseEntry, type DraftLineInput } from './ledger';

// Fixed assets: a sheet per asset, a depreciation schedule (linear or declining, prorata temporis in months),
// the year-end simulation and the posting of the dotations in one entry per fiscal year.

const DEFAULT_CATEGORIES: { code: string; name: string; lifeMonths: number; method: DepreciationMethod }[] = [
  { code: 'IT', name: 'Matériel informatique', lifeMonths: 36, method: 'linear' },
  { code: 'SOFTWARE', name: 'Logiciels et licences', lifeMonths: 36, method: 'linear' },
  { code: 'VEHICLE', name: 'Matériel de transport', lifeMonths: 60, method: 'linear' },
  { code: 'FURNITURE', name: 'Mobilier et matériel de bureau', lifeMonths: 120, method: 'linear' },
  { code: 'FITTINGS', name: 'Agencements et installations', lifeMonths: 120, method: 'linear' },
];

export function seedAssetCategories(state: State, entityId: Id): State {
  let s = state;
  for (const c of DEFAULT_CATEGORIES) {
    if (s.assetCategories.some((x) => x.entityId === entityId && x.code === c.code)) continue;
    const [s1, id] = nextId(s, 'acat');
    s = { ...s1, assetCategories: [...s1.assetCategories, { id, entityId, code: c.code, name: c.name, lifeMonths: c.lifeMonths, method: c.method, assetAccountId: mapped(s1, entityId, 'ASSET', c.code).id, accDeprAccountId: mapped(s1, entityId, 'ACC_DEPR', c.code).id }] };
  }
  return s;
}

export function addAssetCategory(state: State, input: { entityId: Id; code: string; name: string; lifeMonths: number; method: DepreciationMethod; assetAccountId: Id; accDeprAccountId?: Id; nonDepreciable?: boolean }): [State, AssetCategory] {
  requireRole(state, [...PARTNER_ROLES, 'accountant', 'manager'], 'de paramétrer les immobilisations');
  const code = input.code.trim().toUpperCase();
  if (!/^[A-Z0-9_]{2,16}$/.test(code)) throw new DomainError('code', 'Code de catégorie : 2 à 16 caractères');
  if (state.assetCategories.some((c) => c.entityId === input.entityId && c.code === code)) throw new DomainError('exists', `La catégorie ${code} existe déjà`);
  // [bumex-one] a non-depreciable category (land, 0021) has neither duration nor depreciation account: the database
  // keeps a duration all the same, the longest
  const lifeMonths = input.nonDepreciable && !(input.lifeMonths >= 6 && input.lifeMonths <= 600) ? 600 : input.lifeMonths;
  if (!(lifeMonths >= 6 && lifeMonths <= 600)) throw new DomainError('life', 'Durée entre 6 et 600 mois');
  accountById(state, input.assetAccountId);
  if (!input.nonDepreciable || input.accDeprAccountId) {
    if (!input.accDeprAccountId) throw new DomainError('account', "Compte d'amortissement requis");
    accountById(state, input.accDeprAccountId);
  }
  const [s1, id] = nextId(state, 'acat');
  const cat: AssetCategory = { ...input, lifeMonths, accDeprAccountId: input.accDeprAccountId as Id, nonDepreciable: input.nonDepreciable || undefined, id, code, name: input.name.trim() };
  return [audit({ ...s1, assetCategories: [...s1.assetCategories, cat] }, 'asset_category', id, 'I', `Catégorie ${cat.name}`, input.entityId), cat];
}

export function updateAssetCategory(state: State, id: Id, patch: Partial<Pick<AssetCategory, 'name' | 'lifeMonths' | 'method' | 'assetAccountId' | 'accDeprAccountId' | 'nonDepreciable'>>): [State, AssetCategory] {
  requireRole(state, [...PARTNER_ROLES, 'accountant', 'manager'], 'de paramétrer les immobilisations');
  const c = state.assetCategories.find((x) => x.id === id);
  if (!c) throw new DomainError('not_found', 'Catégorie inconnue');
  const next = { ...c, ...patch };
  // [bumex-one] a category whose assets were already depreciated cannot stop depreciating
  if (next.nonDepreciable && !c.nonDepreciable && state.assets.some((a) => a.categoryId === id && a.accumulated > 0)) throw new DomainError('state', 'Des immobilisations de cette catégorie sont déjà amorties');
  return [audit({ ...state, assetCategories: state.assetCategories.map((x) => (x.id === id ? next : x)) }, 'asset_category', id, 'U', `Catégorie ${next.name} modifiée`, c.entityId), next];
}

export const DECLINING_COEFFICIENT = (lifeMonths: number) => (lifeMonths <= 48 ? 1.5 : lifeMonths <= 72 ? 2 : 2.5);

export interface AssetInput {
  entityId: Id;
  code?: string;
  name: string;
  serial?: string;
  categoryId: Id;
  acquisitionDate: ISODate;
  cost: number;
  residual?: number;
  lifeMonths?: number;
  method?: DepreciationMethod;
  startDate?: ISODate;
  location: string;
  supplierId?: Id;
  notes?: string;
  status?: Asset['status'];
  accumulated?: number; // depreciation already posted before the asset entered this ERP
  acquisition?: { credit: 'supplier' | 'bank'; bankAccountId?: Id; vatAmount?: number } | null; // post Dr asset / Cr supplier or bank
}

// [bumex-one] Land is not depreciated (asked on 2026-11-17): a category marked "non amortissable" (0021, Sidaty's
// corrections of 2026-11-23), or — before — coded LAND / TERRAIN(S), named "Terrain(s)…" or "… non amortissable(s)".
// Its assets have no schedule, no residual value, no service date, duration or method of their own (the form shows
// N/A): they stay on the balance sheet at cost. "Agencements de terrains" stay depreciable.
const fold = (v: string | undefined) => (v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
export function isLandCategory(c: Pick<AssetCategory, 'code' | 'name' | 'nonDepreciable'> | undefined): boolean {
  if (!c) return false;
  if (c.nonDepreciable) return true;
  const code = fold(c.code), name = fold(c.name);
  return /^(land|terrains?)$/.test(code) || /^terrains?\b/.test(name) || /\bnon[\s-]?amortissables?\b/.test(name);
}

function computeDates(start: ISODate, lifeMonths: number): ISODate {
  return addDays(addMonths(start, lifeMonths), -1);
}

export function addAsset(state: State, input: AssetInput): [State, Asset] {
  requireRole(state, [...PARTNER_ROLES, 'accountant', 'manager'], "d'enregistrer une immobilisation");
  const cat = state.assetCategories.find((c) => c.id === input.categoryId && c.entityId === input.entityId);
  if (!cat) throw new DomainError('category', 'Catégorie inconnue');
  if (!input.name.trim()) throw new DomainError('name', 'La désignation est obligatoire');
  if (!(input.cost > 0)) throw new DomainError('cost', "Valeur d'acquisition positive requise");
  const land = isLandCategory(cat); // [bumex-one] no depreciation inputs: the category's, from the acquisition
  const lifeMonths = land ? cat.lifeMonths : input.lifeMonths ?? cat.lifeMonths;
  if (!(lifeMonths >= 6 && lifeMonths <= 600)) throw new DomainError('life', 'Durée entre 6 et 600 mois');
  const residual = land ? 0 : r2(input.residual ?? 0);
  if (residual < 0 || residual >= input.cost) throw new DomainError('residual', 'Valeur résiduelle entre 0 et la valeur d\'acquisition');
  const start = land ? input.acquisitionDate : input.startDate ?? input.acquisitionDate;
  if (start < input.acquisitionDate) throw new DomainError('dates', "Le début d'amortissement ne précède pas l'acquisition");
  if (input.serial && state.assets.some((a) => a.entityId === input.entityId && a.serial && a.serial.toLowerCase() === input.serial!.trim().toLowerCase())) throw new DomainError('serial', 'Ce numéro de série est déjà enregistré');
  let s = state;
  let code = input.code?.trim();
  if (!code) {
    const [s1, n] = nextNumber(s, input.entityId, 'asset', '', input.acquisitionDate, 'IMM-{YYYY}-{SEQ3}', 'year');
    s = s1;
    code = n;
  }
  if (s.assets.some((a) => a.entityId === input.entityId && a.code === code)) throw new DomainError('exists', `Le code ${code} existe déjà`);
  const [s2, id] = nextId(s, 'ast');
  s = s2;
  let asset: Asset = {
    id,
    entityId: input.entityId,
    code,
    name: input.name.trim(),
    serial: input.serial?.trim() || undefined,
    categoryId: cat.id,
    category: cat.name,
    acquisitionDate: input.acquisitionDate,
    cost: r2(input.cost),
    residual,
    lifeMonths,
    rate: r2((100 * 12) / lifeMonths),
    method: land ? cat.method : input.method ?? cat.method,
    startDate: start,
    endDate: computeDates(start, lifeMonths),
    accumulated: r2(input.accumulated ?? 0),
    location: input.location.trim(),
    status: input.status ?? 'in_service',
    supplierId: input.supplierId,
    notes: input.notes,
  };
  if (input.acquisition) {
    requirePost(state);
    const entity = state.entities.find((e) => e.id === input.entityId)!;
    const journal = state.journals.find((j) => j.entityId === input.entityId && j.kind === 'assets')!;
    const vat = r2(input.acquisition.vatAmount ?? 0);
    const lines: DraftLineInput[] = [{ accountId: cat.assetAccountId, description: `Acquisition ${asset.code} ${asset.name}`, debitTxn: asset.cost, assetId: id }];
    if (vat) lines.push({ accountId: mapped(state, input.entityId, 'VAT_DEDUCTIBLE').id, description: `TVA sur ${asset.code}`, debitTxn: vat });
    if (input.acquisition.credit === 'bank') {
      const bank = state.bankAccounts.find((b) => b.id === input.acquisition!.bankAccountId);
      if (!bank) throw new DomainError('not_found', 'Compte bancaire inconnu');
      lines.push({ accountId: bank.glAccountId, description: `Paiement ${asset.code}`, creditTxn: r2(asset.cost + vat), bankAccountId: bank.id });
    } else {
      if (!input.supplierId) throw new DomainError('supplier', 'Fournisseur requis pour une acquisition à crédit');
      const supplier = state.suppliers.find((x) => x.id === input.supplierId);
      if (!supplier) throw new DomainError('not_found', 'Fournisseur inconnu');
      lines.push({ accountId: apAccountFor(state, input.entityId, supplier).id, description: `Fournisseur ${asset.code}`, creditTxn: r2(asset.cost + vat), supplierId: input.supplierId });
    }
    const [s3, draft] = createDraft(s, { entityId: input.entityId, journalId: journal.id, date: input.acquisitionDate, description: `Acquisition ${asset.code} ${asset.name}`, currency: entity.functionalCurrency, fxRate: 1, sourceType: 'asset', sourceId: id, postingRule: 'asset_acquisition.v1', lines });
    const [s4, posted] = postEntry(s3, draft.id);
    asset = { ...asset, acquisitionEntryId: posted.id };
    s = s4;
  }
  return [audit({ ...s, assets: [...s.assets, asset] }, 'asset', id, 'I', `Immobilisation ${asset.code} · ${asset.name} · ${asset.cost}`, input.entityId), asset];
}

export function updateAsset(state: State, id: Id, patch: Partial<Pick<Asset, 'name' | 'serial' | 'location' | 'notes' | 'status' | 'lifeMonths' | 'method' | 'startDate' | 'residual' | 'categoryId'>>): [State, Asset] {
  requireRole(state, [...PARTNER_ROLES, 'accountant', 'manager'], 'de modifier une immobilisation');
  const a = state.assets.find((x) => x.id === id);
  if (!a) throw new DomainError('not_found', 'Immobilisation inconnue');
  if (patch.name !== undefined && !patch.name.trim()) throw new DomainError('name', 'La désignation est obligatoire');
  // [bumex-one] 0023: a disposal posts its entry (disposeAsset); an asset disposed that way comes back by cancelling it
  if (patch.status === 'disposed' && a.status !== 'disposed') throw new DomainError('dispose', 'Une sortie se fait par « Céder ou mettre au rebut » : elle passe son écriture');
  if (patch.status && patch.status !== 'disposed' && a.status === 'disposed' && (state.assetDisposals ?? []).some((d) => d.assetId === id && d.status === 'posted')) throw new DomainError('dispose', 'Immobilisation cédée : annuler la cession pour la remettre en service');
  if ((patch.lifeMonths !== undefined || patch.method !== undefined || patch.startDate !== undefined || patch.residual !== undefined) && a.accumulated > 0) throw new DomainError('depreciated', 'Amortissements déjà comptabilisés : le plan ne change plus (passer par une révision de plan)');
  const lifeMonths = patch.lifeMonths ?? a.lifeMonths;
  if (!(lifeMonths >= 6 && lifeMonths <= 600)) throw new DomainError('life', 'Durée entre 6 et 600 mois');
  const start = patch.startDate ?? a.startDate;
  const cat = patch.categoryId ? state.assetCategories.find((c) => c.id === patch.categoryId) : undefined;
  if (patch.categoryId && !cat) throw new DomainError('category', 'Catégorie inconnue');
  const next: Asset = { ...a, ...patch, name: patch.name?.trim() ?? a.name, lifeMonths, startDate: start, endDate: computeDates(start, lifeMonths), rate: r2((100 * 12) / lifeMonths), category: cat?.name ?? a.category };
  return [audit({ ...state, assets: state.assets.map((x) => (x.id === id ? next : x)) }, 'asset', id, 'U', `Immobilisation ${a.code} modifiée`, a.entityId), next];
}

export interface ScheduleRow {
  year: number;
  months: number;
  opening: number;
  dotation: number;
  cumulative: number;
  closing: number;
  posted: boolean;
}

// Annual schedule, calendar years, prorata temporis in months (the start month counts in full).
// [bumex-one] none for land: its category (isLandCategory), else the category's name kept on the asset
export function depreciationSchedule(asset: Asset, category?: Pick<AssetCategory, 'code' | 'name'>): ScheduleRow[] {
  if (isLandCategory(category ?? { code: '', name: asset.category })) return [];
  const base = r2(asset.cost - asset.residual);
  const startYear = Number(asset.startDate.slice(0, 4));
  const startMonth = Number(asset.startDate.slice(5, 7));
  const totalMonths = asset.lifeMonths;
  const linearRate = 12 / totalMonths;
  const coef = DECLINING_COEFFICIENT(totalMonths);
  const rows: ScheduleRow[] = [];
  let cumulative = 0;
  let elapsed = 0; // months depreciated so far
  let year = startYear;
  let guard = 0;
  while (elapsed < totalMonths && guard++ < 100) {
    const monthsThisYear = Math.min(totalMonths - elapsed, year === startYear ? 13 - startMonth : 12);
    const opening = r2(asset.cost - cumulative);
    let dotation: number;
    if (asset.method === 'linear') dotation = r2((base * monthsThisYear) / totalMonths);
    else {
      const nbv = r2(opening - asset.residual);
      const declining = r2(nbv * linearRate * coef * (monthsThisYear / 12));
      const remaining = totalMonths - elapsed;
      const linearAlt = r2((nbv * monthsThisYear) / remaining);
      dotation = Math.max(declining, linearAlt);
    }
    if (elapsed + monthsThisYear >= totalMonths) dotation = r2(base - cumulative); // last year clears the rounding
    dotation = Math.min(dotation, r2(base - cumulative));
    cumulative = r2(cumulative + dotation);
    rows.push({ year, months: monthsThisYear, opening, dotation, cumulative, closing: r2(asset.cost - cumulative), posted: cumulative <= asset.accumulated + 0.004 });
    elapsed += monthsThisYear;
    year++;
  }
  return rows;
}

export interface YearDepreciation {
  asset: Asset;
  scheduled: number; // the dotation of the year per the schedule
  alreadyPosted: number; // posted for this fiscal year in earlier runs
  toPost: number;
  nbvAfter: number;
}

export function yearDepreciation(state: State, entityId: Id, fiscalYearId: Id): YearDepreciation[] {
  const fy = state.fiscalYears.find((f) => f.id === fiscalYearId && f.entityId === entityId);
  if (!fy) throw new DomainError('not_found', 'Exercice inconnu');
  const year = Number(fy.label);
  const runs = state.depreciationRuns.filter((r) => r.entityId === entityId && r.fiscalYearId === fiscalYearId && r.status !== 'cancelled'); // [bumex-one] 0023
  return state.assets
    .filter((a) => a.entityId === entityId && a.status === 'in_service' && a.startDate <= fy.end)
    .map((asset) => {
      const row = depreciationSchedule(asset, state.assetCategories.find((c) => c.id === asset.categoryId)).find((r) => r.year === year);
      const scheduled = row?.dotation ?? 0;
      const alreadyPosted = sum(runs.flatMap((r) => r.lines.filter((l) => l.assetId === asset.id).map((l) => l.amount)));
      const toPost = r2(Math.max(0, Math.min(scheduled - alreadyPosted, asset.cost - asset.residual - asset.accumulated)));
      return { asset, scheduled, alreadyPosted, toPost, nbvAfter: r2(asset.cost - asset.accumulated - toPost) };
    })
    .filter((r) => r.scheduled > 0 || r.alreadyPosted > 0);
}

// depreciation.v1 — one entry at the fiscal year end: Dr dotation expense / Cr accumulated depreciation per asset
export function postDepreciation(state: State, entityId: Id, fiscalYearId: Id, date?: ISODate): [State, DepreciationRun] {
  requirePost(state);
  const fy = state.fiscalYears.find((f) => f.id === fiscalYearId && f.entityId === entityId);
  if (!fy) throw new DomainError('not_found', 'Exercice inconnu');
  const rows = yearDepreciation(state, entityId, fiscalYearId).filter((r) => r.toPost > 0);
  if (!rows.length) throw new DomainError('nothing', 'Aucune dotation à comptabiliser pour cet exercice');
  const when = date ?? (fy.end < state.today ? fy.end : state.today);
  if (when < fy.start || when > fy.end) throw new DomainError('date', "La date de comptabilisation doit être dans l'exercice");
  const journal = state.journals.find((j) => j.entityId === entityId && j.kind === 'assets')!;
  const entity = state.entities.find((e) => e.id === entityId)!;
  const lines: DraftLineInput[] = [];
  for (const r of rows) {
    const cat = state.assetCategories.find((c) => c.id === r.asset.categoryId)!;
    let expense: Id;
    try { expense = mapped(state, entityId, 'DEPR_EXPENSE', cat.code).id; } catch { expense = mapped(state, entityId, 'DEPR_EXPENSE').id; }
    lines.push({ accountId: expense, description: `Dotation ${fy.label} ${r.asset.code} ${r.asset.name}`, debitTxn: r.toPost, assetId: r.asset.id });
    lines.push({ accountId: cat.accDeprAccountId, description: `Amortissement ${fy.label} ${r.asset.code}`, creditTxn: r.toPost, assetId: r.asset.id });
  }
  const [s1, draft] = createDraft(state, { entityId, journalId: journal.id, date: when, description: `Dotations aux amortissements ${fy.label}`, currency: entity.functionalCurrency, fxRate: 1, sourceType: 'depreciation', sourceId: fiscalYearId, postingRule: 'depreciation.v1', lines });
  const [s2, posted] = postEntry(s1, draft.id);
  const [s3, id] = nextId(s2, 'drun');
  const run: DepreciationRun = { id, entityId, fiscalYearId, date: when, total: sum(rows.map((r) => r.toPost)), lines: rows.map((r) => ({ assetId: r.asset.id, amount: r.toPost })), journalEntryId: posted.id, status: 'posted' };
  const assets = s3.assets.map((a) => { const l = run.lines.find((x) => x.assetId === a.id); return l ? { ...a, accumulated: r2(a.accumulated + l.amount) } : a; });
  return [audit({ ...s3, depreciationRuns: [...s3.depreciationRuns, run], assets }, 'depreciation_run', id, 'I', `Dotations ${fy.label} comptabilisées · ${run.total}`, entityId), run];
}

// [bumex-one] 0023 — a run posted by mistake (or before a change): its entry reversed at its date, its amounts given
// back to the assets (the database's trigger does the same), the year to post again. A disposal's run goes with it.
export function cancelDepreciation(state: State, runId: Id, reason: string): [State, DepreciationRun] {
  requirePost(state);
  const run = state.depreciationRuns.find((r) => r.id === runId);
  if (!run || run.status === 'cancelled') throw new DomainError('not_found', 'Écriture de dotations inconnue ou déjà annulée');
  if (!reason.trim()) throw new DomainError('reason', "Le motif de l'annulation est obligatoire");
  const fy = state.fiscalYears.find((f) => f.id === run.fiscalYearId);
  if (fy?.isClosed) throw new DomainError('closed', `Exercice ${fy.label} clôturé : ses dotations ne s'annulent plus`);
  if ((state.assetDisposals ?? []).some((d) => d.runId === run.id && d.status === 'posted')) throw new DomainError('disposal', "Dotation d'une cession : annuler la cession depuis la fiche de l'immobilisation");
  const [s1] = reverseEntry(state, run.journalEntryId, run.date, reason.trim());
  const next: DepreciationRun = { ...run, status: 'cancelled' };
  const assets = s1.assets.map((a) => { const l = run.lines.find((x) => x.assetId === a.id); return l ? { ...a, accumulated: r2(Math.max(0, a.accumulated - l.amount)) } : a; });
  return [audit({ ...s1, assets, depreciationRuns: s1.depreciationRuns.map((r) => (r.id === runId ? next : r)) }, 'depreciation_run', runId, 'U', `Dotations ${fy?.label ?? ''} annulées · ${run.total} · ${reason.trim()}`, run.entityId), next];
}

// [bumex-one] 0023 — what a disposal at a date would post: the year's depreciation up to the date (prorata in months,
// the disposal's month counted), then the net book value against the price.
export interface DisposalPreview {
  complement: number; // the year's depreciation up to the date, not yet posted
  accumulated: number; // after it
  nbv: number;
  gainLoss: number; // price − net book value
  fiscalYearId?: Id;
}

export function disposalPreview(state: State, assetId: Id, date: ISODate, proceeds: number): DisposalPreview {
  const a = state.assets.find((x) => x.id === assetId);
  if (!a) throw new DomainError('not_found', 'Immobilisation inconnue');
  const cat = state.assetCategories.find((c) => c.id === a.categoryId);
  const fy = state.fiscalYears.find((f) => f.entityId === a.entityId && f.start <= date && date <= f.end);
  let complement = 0;
  if (a.status === 'in_service' && a.startDate <= date && !isLandCategory(cat ?? { code: '', name: a.category })) {
    const year = Number(date.slice(0, 4));
    const row = depreciationSchedule(a, cat).find((r) => r.year === year);
    if (row && row.months > 0) {
      const from = Number(a.startDate.slice(0, 4)) === year ? Number(a.startDate.slice(5, 7)) : 1;
      const months = Math.min(row.months, Math.max(0, Number(date.slice(5, 7)) - from + 1));
      const due = r2((row.dotation * months) / row.months);
      const posted = fy ? sum(state.depreciationRuns.filter((r) => r.fiscalYearId === fy.id && r.status !== 'cancelled').flatMap((r) => r.lines.filter((l) => l.assetId === a.id).map((l) => l.amount))) : 0;
      complement = r2(Math.max(0, Math.min(due - posted, a.cost - a.residual - a.accumulated)));
    }
  }
  const accumulated = r2(a.accumulated + complement);
  const nbv = r2(a.cost - accumulated);
  return { complement, accumulated, nbv, gainLoss: r2((proceeds || 0) - nbv), fiscalYearId: fy?.id };
}

// asset_disposal.v1 — Dr depreciation expense / Cr accumulated depreciation (the year up to the date), Dr accumulated
// depreciation / Cr the asset at cost, Dr the bank (or the receivable on disposals) for the price; then, SYSCOHADA:
// Dr 81 net book value / Cr 82 price; the other charts: the difference to the gain (Cr) or the loss (Dr) on disposal.
export function disposeAsset(state: State, input: { assetId: Id; date: ISODate; proceeds?: number; bankAccountId?: Id; reason?: string }): [State, AssetDisposal] {
  requirePost(state);
  requireRole(state, [...PARTNER_ROLES, 'accountant', 'manager'], 'de céder une immobilisation');
  const a = state.assets.find((x) => x.id === input.assetId);
  if (!a) throw new DomainError('not_found', 'Immobilisation inconnue');
  if (a.status === 'disposed') throw new DomainError('state', 'Immobilisation déjà sortie');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new DomainError('date', 'Date de cession requise');
  if (input.date < a.acquisitionDate) throw new DomainError('date', "La cession ne précède pas l'acquisition");
  if (input.date > state.today) throw new DomainError('date', "La date de cession n'est pas dans le futur");
  const proceeds = r2(input.proceeds ?? 0);
  if (proceeds < 0) throw new DomainError('proceeds', 'Prix de cession positif ou nul');
  const cat = state.assetCategories.find((c) => c.id === a.categoryId);
  if (!cat) throw new DomainError('category', 'Catégorie inconnue');
  const p = disposalPreview(state, a.id, input.date, proceeds);
  if (!p.fiscalYearId) throw new DomainError('fiscal_year', `Aucun exercice ne couvre le ${input.date}`);
  const entity = state.entities.find((e) => e.id === a.entityId)!;
  const journal = state.journals.find((j) => j.entityId === a.entityId && j.kind === 'assets') ?? state.journals.find((j) => j.entityId === a.entityId && j.kind === 'misc');
  if (!journal) throw new DomainError('journal', 'Aucun journal des immobilisations');
  const bank = input.bankAccountId ? state.bankAccounts.find((b) => b.id === input.bankAccountId && b.entityId === a.entityId) : undefined;
  if (input.bankAccountId && !bank) throw new DomainError('not_found', 'Compte bancaire inconnu');
  if (bank && bank.currency !== entity.functionalCurrency) throw new DomainError('currency', `Le compte ${bank.name} n'est pas en ${entity.functionalCurrency}`);
  const label = `${a.code} ${a.name}`;
  const lines: DraftLineInput[] = [];
  if (p.complement > 0) {
    let expense: Id;
    try { expense = mapped(state, a.entityId, 'DEPR_EXPENSE', cat.code).id; } catch { expense = mapped(state, a.entityId, 'DEPR_EXPENSE').id; }
    lines.push({ accountId: expense, description: `Dotation jusqu'à la cession ${label}`, debitTxn: p.complement, assetId: a.id });
    lines.push({ accountId: cat.accDeprAccountId, description: `Amortissement jusqu'à la cession ${a.code}`, creditTxn: p.complement, assetId: a.id });
  }
  if (p.accumulated > 0) lines.push({ accountId: cat.accDeprAccountId, description: `Amortissements sortis ${a.code}`, debitTxn: p.accumulated, assetId: a.id });
  lines.push({ accountId: cat.assetAccountId, description: `Sortie ${label}`, creditTxn: a.cost, assetId: a.id });
  if (proceeds > 0) {
    if (bank) lines.push({ accountId: bank.glAccountId, description: `Prix de cession ${a.code}`, debitTxn: proceeds, bankAccountId: bank.id });
    else lines.push({ accountId: mapped(state, a.entityId, 'DISPOSAL_RECEIVABLE').id, description: `Prix de cession à recevoir ${a.code}`, debitTxn: proceeds });
  }
  if (entity.coaTemplate === 'SYSCOHADA') {
    if (p.nbv > 0) lines.push({ accountId: mapped(state, a.entityId, 'DISPOSAL_LOSS').id, description: `Valeur comptable ${a.code}`, debitTxn: p.nbv });
    if (proceeds > 0) lines.push({ accountId: mapped(state, a.entityId, 'DISPOSAL_GAIN').id, description: `Produit de cession ${a.code}`, creditTxn: proceeds });
  } else if (p.gainLoss > 0) lines.push({ accountId: mapped(state, a.entityId, 'DISPOSAL_GAIN').id, description: `Plus-value de cession ${a.code}`, creditTxn: p.gainLoss });
  else if (p.gainLoss < 0) lines.push({ accountId: mapped(state, a.entityId, 'DISPOSAL_LOSS').id, description: `Moins-value de cession ${a.code}`, debitTxn: -p.gainLoss });
  const [s0, id] = nextId(state, 'adsp');
  const [s1, draft] = createDraft(s0, { entityId: a.entityId, journalId: journal.id, date: input.date, description: `${proceeds > 0 ? 'Cession' : 'Mise au rebut'} ${label}`, currency: entity.functionalCurrency, fxRate: 1, sourceType: 'asset_disposal', sourceId: id, postingRule: 'asset_disposal.v1', lines });
  const [s2, posted] = postEntry(s1, draft.id);
  let s = s2;
  let runId: Id | undefined;
  if (p.complement > 0) {
    const [s3, rid] = nextId(s, 'drun');
    runId = rid;
    const run: DepreciationRun = { id: rid, entityId: a.entityId, fiscalYearId: p.fiscalYearId, date: input.date, total: p.complement, lines: [{ assetId: a.id, amount: p.complement }], journalEntryId: posted.id, status: 'posted' };
    s = { ...s3, depreciationRuns: [...s3.depreciationRuns, run] };
  }
  const disposal: AssetDisposal = { id, entityId: a.entityId, assetId: a.id, date: input.date, proceeds, bankAccountId: bank?.id, nbv: p.nbv, journalEntryId: posted.id, runId, reason: input.reason?.trim() || undefined, status: 'posted' };
  s = { ...s, assets: s.assets.map((x) => (x.id === a.id ? { ...x, status: 'disposed' as const, accumulated: p.accumulated } : x)), assetDisposals: [...(s.assetDisposals ?? []), disposal] };
  return [audit(s, 'asset_disposal', id, 'I', `${proceeds > 0 ? 'Cession' : 'Mise au rebut'} ${a.code} · prix ${proceeds} · VNC ${p.nbv}`, a.entityId), disposal];
}

// [bumex-one] 0023 — a disposal recorded by mistake: its entry reversed at its date, its year's depreciation given
// back, the asset in service again.
export function cancelDisposal(state: State, disposalId: Id, reason: string): [State, AssetDisposal] {
  requirePost(state);
  requireRole(state, [...PARTNER_ROLES, 'accountant', 'manager'], "d'annuler une cession");
  const d = (state.assetDisposals ?? []).find((x) => x.id === disposalId);
  if (!d || d.status !== 'posted') throw new DomainError('not_found', 'Cession inconnue ou déjà annulée');
  if (!reason.trim()) throw new DomainError('reason', "Le motif de l'annulation est obligatoire");
  const [s1] = reverseEntry(state, d.journalEntryId, d.date, reason.trim());
  const run = d.runId ? s1.depreciationRuns.find((r) => r.id === d.runId) : undefined;
  const next: AssetDisposal = { ...d, status: 'cancelled' };
  const s: State = {
    ...s1,
    depreciationRuns: s1.depreciationRuns.map((r) => (run && r.id === run.id ? { ...r, status: 'cancelled' as const } : r)),
    assets: s1.assets.map((x) => (x.id === d.assetId ? { ...x, status: 'in_service' as const, accumulated: r2(Math.max(0, x.accumulated - (run?.total ?? 0))) } : x)),
    assetDisposals: (s1.assetDisposals ?? []).map((x) => (x.id === d.id ? next : x)),
  };
  const a = state.assets.find((x) => x.id === d.assetId);
  return [audit(s, 'asset_disposal', d.id, 'U', `Cession ${a?.code ?? ''} annulée · ${reason.trim()}`, d.entityId), next];
}

export interface RegisterRow {
  asset: Asset;
  category?: AssetCategory;
  nbv: number;
  yearDotation: number; // the current fiscal year's scheduled dotation
  progress: number; // 0..1 depreciated
}

export function assetRegister(state: State, entityId: Id, year = Number(state.today.slice(0, 4))): RegisterRow[] {
  return state.assets
    .filter((a) => a.entityId === entityId)
    .map((asset) => ({ asset, category: state.assetCategories.find((c) => c.id === asset.categoryId), nbv: r2(asset.cost - asset.accumulated), yearDotation: asset.status === 'in_service' ? depreciationSchedule(asset, state.assetCategories.find((c) => c.id === asset.categoryId)).find((r) => r.year === year)?.dotation ?? 0 : 0, progress: asset.cost - asset.residual > 0 ? Math.min(1, asset.accumulated / (asset.cost - asset.residual)) : 0 }))
    .sort((a, b) => (a.asset.code < b.asset.code ? -1 : 1));
}
