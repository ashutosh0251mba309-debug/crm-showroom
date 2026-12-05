import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ExternalLink,
  FileSpreadsheet,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { parseLeadWithAI } from '../services/aiClient';
import type {
  Customer,
  CustomerFollowUp,
  Deal,
  DealStage,
  FollowUpChannel,
  FollowUpPriority,
  FollowUpType,
  FuelPreference,
  Lead,
  LeadSource,
  LeadStatus,
  PurchaseTimeline,
  ServiceStatus,
  ServiceType,
  ServiceVisit,
  ShowroomUser,
  TestDrive,
  TestDriveStatus,
  Vehicle,
} from '../types/crm';
import {
  formatINR,
  isValidEmail,
  isValidIndianPhone,
  normalizePhone,
  parseCSV,
} from '../utils/formatters';

const LEAD_SOURCES: LeadSource[] = [
  'Walk-in',
  'Website',
  'Phone',
  'Referral',
  'Social Media',
  'Auto Expo',
];
const LEAD_STATUSES: LeadStatus[] = [
  'New',
  'Contacted',
  'Test Drive Booked',
  'Qualified',
  'Lost',
];
const DEAL_STAGES: DealStage[] = [
  'Quotation',
  'Negotiation',
  'Finance',
  'Booking',
  'Closed Won',
  'Closed Lost',
];
const BUDGETS = ['Rs. 6L - 8L', 'Rs. 8L - 12L', 'Rs. 12L - 16L', 'Rs. 16L - 20L'];

interface ModalShellProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}

export const ModalShell: React.FC<ModalShellProps> = ({
  title,
  subtitle,
  onClose,
  children,
  maxWidth = 'max-w-2xl',
}) => {
  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A2540]/50 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div className={`bg-white rounded-2xl border border-blue-100 shadow-xl w-full ${maxWidth} overflow-hidden my-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-[#F4F8FF]/60">
          <div>
            <h3 className="text-base font-semibold text-[#0A2540]">{title}</h3>
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-[#0A2540] hover:bg-blue-50 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 max-h-[82vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

// 1. Lead Create/Edit Modal with real-time Phone Normalization & Duplicate Check
export const LeadFormModal: React.FC<{
  initialLead?: Lead;
  onClose: () => void;
}> = ({ initialLead, onClose }) => {
  const {
    users,
    vehicles,
    currentUser,
    canViewAllRecords,
    addLead,
    updateLead,
    findDuplicateByPhone,
    openRecord,
  } = useCRM();

  const executives = users.filter((u) => u.role === 'Sales Executive' || u.role === 'Showroom Manager');
  const [firstName, setFirstName] = useState(initialLead?.firstName ?? '');
  const [lastName, setLastName] = useState(initialLead?.lastName ?? '');
  const [phone, setPhone] = useState(initialLead?.phone ?? '');
  const [email, setEmail] = useState(initialLead?.email ?? '');
  const [city, setCity] = useState(initialLead?.city ?? 'Pune');
  const [source, setSource] = useState<LeadSource>(initialLead?.source ?? 'Walk-in');
  const [interestedModelId, setInterestedModelId] = useState(
    initialLead?.interestedModelId ?? vehicles[0]?.id ?? 'veh_1'
  );
  const [budgetRange, setBudgetRange] = useState(initialLead?.budgetRange ?? BUDGETS[1]);
  const [fuelPreference, setFuelPreference] = useState<FuelPreference>(
    initialLead?.fuelPreference ?? 'Petrol'
  );
  const [purchaseTimeline, setPurchaseTimeline] = useState<PurchaseTimeline>(
    initialLead?.purchaseTimeline ?? 'within 30 days'
  );
  const [exchangeVehicle, setExchangeVehicle] = useState(initialLead?.exchangeVehicle ?? false);
  const [financeNeeded, setFinanceNeeded] = useState(initialLead?.financeNeeded ?? true);
  const [ownerId, setOwnerId] = useState(
    initialLead?.ownerId ?? (currentUser.role === 'Sales Executive' ? currentUser.id : executives[0]?.id ?? 'exec_1')
  );
  const [status, setStatus] = useState<LeadStatus>(initialLead?.status ?? 'New');
  const [lostReason, setLostReason] = useState(initialLead?.lostReason ?? '');
  const [notes, setNotes] = useState(initialLead?.notes ?? '');
  const [errors, setErrors] = useState<string[]>([]);
  const [aiRawText, setAiRawText] = useState('');
  const [aiParsing, setAiParsing] = useState(false);
  const [aiParseError, setAiParseError] = useState('');

  const handleAIExtract = async () => {
    if (!aiRawText.trim()) return;
    setAiParsing(true);
    setAiParseError('');
    try {
      const extracted = await parseLeadWithAI(
        aiRawText,
        vehicles.map((v) => ({
          id: v.id,
          name: v.name,
          fuelType: v.fuelType,
          exShowroomPrice: v.exShowroomPrice,
        }))
      );
      if (extracted.firstName) setFirstName(extracted.firstName);
      if (extracted.lastName) setLastName(extracted.lastName);
      if (extracted.phone) setPhone(extracted.phone);
      if (extracted.email) setEmail(extracted.email);
      if (extracted.city) setCity(extracted.city);
      if (extracted.source && LEAD_SOURCES.includes(extracted.source as LeadSource)) {
        setSource(extracted.source as LeadSource);
      }
      if (extracted.interestedModelId && vehicles.some((v) => v.id === extracted.interestedModelId)) {
        setInterestedModelId(extracted.interestedModelId);
      }
      if (extracted.budgetRange && BUDGETS.includes(extracted.budgetRange)) {
        setBudgetRange(extracted.budgetRange);
      }
      if (
        extracted.fuelPreference &&
        (['Petrol', 'CNG', 'Diesel', 'EV'] as FuelPreference[]).includes(
          extracted.fuelPreference as FuelPreference
        )
      ) {
        setFuelPreference(extracted.fuelPreference as FuelPreference);
      }
      if (
        extracted.purchaseTimeline &&
        (['within 30 days', '1-3 months', 'later'] as PurchaseTimeline[]).includes(
          extracted.purchaseTimeline as PurchaseTimeline
        )
      ) {
        setPurchaseTimeline(extracted.purchaseTimeline as PurchaseTimeline);
      }
      if (typeof extracted.exchangeVehicle === 'boolean') {
        setExchangeVehicle(extracted.exchangeVehicle);
      }
      if (typeof extracted.financeNeeded === 'boolean') {
        setFinanceNeeded(extracted.financeNeeded);
      }
      if (extracted.notes) setNotes(extracted.notes);
    } catch (err) {
      setAiParseError(err instanceof Error ? err.message : 'Unable to parse enquiry text.');
    } finally {
      setAiParsing(false);
    }
  };

  const normalized = normalizePhone(phone);
  const duplicateMatch = useMemo(
    () => findDuplicateByPhone(phone, initialLead?.id),
    [findDuplicateByPhone, initialLead?.id, phone]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: string[] = [];
    if (!firstName.trim()) errs.push('First name is required.');
    if (!lastName.trim()) errs.push('Last name is required.');
    if (!isValidIndianPhone(phone)) {
      errs.push('Phone number must normalize to exactly 10 digits (e.g. +91 98230 10101).');
    }
    if (!isValidEmail(email)) errs.push('Valid email address is required.');
    if (status === 'Lost' && !lostReason.trim()) {
      errs.push('A Lost Reason is required when Lead status is Lost.');
    }
    if (errs.length > 0) {
      setErrors(errs);
      return;
    }

    if (initialLead) {
      updateLead(initialLead.id, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone,
        email: email.trim(),
        city: city.trim(),
        source,
        interestedModelId,
        budgetRange,
        fuelPreference,
        purchaseTimeline,
        exchangeVehicle,
        financeNeeded,
        ownerId,
        status,
        lostReason: status === 'Lost' ? lostReason.trim() : undefined,
        notes: notes.trim(),
      });
    } else {
      addLead({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone,
        email: email.trim(),
        city: city.trim(),
        source,
        interestedModelId,
        budgetRange,
        fuelPreference,
        purchaseTimeline,
        exchangeVehicle,
        financeNeeded,
        ownerId,
        status,
        lostReason: status === 'Lost' ? lostReason.trim() : undefined,
        notes: notes.trim(),
      });
    }
    onClose();
  };

  return (
    <ModalShell
      title={initialLead ? `Edit Lead · ${initialLead.firstName} ${initialLead.lastName}` : 'New Showroom Lead'}
      subtitle="Automatic 10-digit Indian phone normalization and live duplicate detection"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {!initialLead && (
          <div className="p-3.5 rounded-xl bg-[#E8F1FF]/60 border border-blue-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0A2540]">
                <Sparkles className="w-3.5 h-3.5 text-[#0B5FFF]" />
                AI Quick-Fill from WhatsApp / Call Note
              </div>
              <span className="text-[11px] text-slate-500">
                Extracts name, phone, model &amp; timeline
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={aiRawText}
                onChange={(e) => setAiRawText(e.target.value)}
                placeholder="Paste raw customer enquiry text here..."
                className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-blue-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
              />
              <button
                type="button"
                disabled={aiParsing || !aiRawText.trim()}
                onClick={() => void handleAIExtract()}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiParsing ? 'Extracting...' : 'Extract with AI'}
              </button>
            </div>
            {aiParseError && <div className="text-[11px] text-red-600">{aiParseError}</div>}
          </div>
        )}
        {errors.length > 0 && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 space-y-1">
            {errors.map((err) => (
              <div key={err}>• {err}</div>
            ))}
          </div>
        )}

        {duplicateMatch && (
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs text-amber-900">
                <div className="font-semibold">
                  Duplicate Phone Detected ({normalized})
                </div>
                <div className="mt-0.5">
                  Matches existing {duplicateMatch.type === 'lead' ? 'Lead' : 'Customer'}:{' '}
                  <span className="font-semibold">{duplicateMatch.name}</span> · Owner:{' '}
                  {duplicateMatch.ownerName}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                openRecord(duplicateMatch.type, duplicateMatch.id);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-900 hover:bg-amber-100 shrink-0 cursor-pointer"
            >
              Open Record
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">First Name *</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              placeholder="e.g. Rohan"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Last Name *</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="e.g. Deshmukh"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Phone (10 digits, +91 stripped) *
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98230-10101"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF] font-mono-num"
            />
            {phone.trim().length > 0 && (
              <div className="text-[11px] text-slate-500 mt-1">
                Normalized: <span className="font-mono-num font-semibold">{normalized || '—'}</span>{' '}
                ({normalized.length}/10 digits)
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Email *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rohan.deshmukh@example.com"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Lead Source</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value as LeadSource)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {LEAD_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Interested Model</label>
            <select
              value={interestedModelId}
              onChange={(e) => setInterestedModelId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({formatINR(v.exShowroomPrice)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Budget Range</label>
            <select
              value={budgetRange}
              onChange={(e) => setBudgetRange(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {BUDGETS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Fuel Preference</label>
            <select
              value={fuelPreference}
              onChange={(e) => setFuelPreference(e.target.value as FuelPreference)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {(['Petrol', 'CNG', 'Diesel', 'EV'] as FuelPreference[]).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Purchase Timeline</label>
            <select
              value={purchaseTimeline}
              onChange={(e) => setPurchaseTimeline(e.target.value as PurchaseTimeline)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              <option value="within 30 days">within 30 days</option>
              <option value="1-3 months">1-3 months</option>
              <option value="later">later</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Owner</label>
            <select
              value={ownerId}
              disabled={!canViewAllRecords}
              onChange={(e) => setOwnerId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white disabled:bg-slate-50 focus:outline-none focus:border-[#0B5FFF]"
            >
              {executives.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as LeadStatus)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {LEAD_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-1">
          <label className="inline-flex items-center gap-2 text-sm text-[#0A2540] cursor-pointer">
            <input
              type="checkbox"
              checked={exchangeVehicle}
              onChange={(e) => setExchangeVehicle(e.target.checked)}
              className="rounded border-slate-300 text-[#0B5FFF] focus:ring-[#0B5FFF]"
            />
            Exchange Vehicle (Trade-in)
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-[#0A2540] cursor-pointer">
            <input
              type="checkbox"
              checked={financeNeeded}
              onChange={(e) => setFinanceNeeded(e.target.checked)}
              className="rounded border-slate-300 text-[#0B5FFF] focus:ring-[#0B5FFF]"
            />
            Finance / Auto Loan Needed
          </label>
        </div>

        {status === 'Lost' && (
          <div>
            <label className="block text-xs font-semibold text-red-700 mb-1">
              Lost Reason (Required) *
            </label>
            <input
              type="text"
              value={lostReason}
              onChange={(e) => setLostReason(e.target.value)}
              placeholder="e.g. Budget constraint or chose competitor SUV"
              className="w-full px-3 py-2 text-sm rounded-lg border border-red-300 focus:outline-none focus:border-red-500"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#0A2540] mb-1">Showroom Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
            placeholder="Variant color preference, exchange car details, follow-up plan..."
          />
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-[#0A2540] rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0B5FFF] hover:bg-[#094ACC] rounded-lg cursor-pointer"
          >
            {initialLead ? 'Save Changes' : 'Create Lead'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// 2. Test Drive Modal
export const TestDriveFormModal: React.FC<{
  initialTestDrive?: TestDrive;
  preselectedLeadId?: string;
  onClose: () => void;
}> = ({ initialTestDrive, preselectedLeadId, onClose }) => {
  const { leads, vehicles, users, currentUser, canViewAllRecords, addTestDrive, updateTestDrive } = useCRM();
  const executives = users.filter((u) => u.role === 'Sales Executive' || u.role === 'Showroom Manager');
  const preLead = leads.find((l) => l.id === preselectedLeadId);

  const defaultTime = () => {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
  };

  const [leadId, setLeadId] = useState(initialTestDrive?.leadId ?? preLead?.id ?? '');
  const [prospectName, setProspectName] = useState(
    initialTestDrive?.prospectName ?? (preLead ? `${preLead.firstName} ${preLead.lastName}` : '')
  );
  const [phone, setPhone] = useState(initialTestDrive?.phone ?? preLead?.phone ?? '');
  const [vehicleId, setVehicleId] = useState(
    initialTestDrive?.vehicleId ?? preLead?.interestedModelId ?? vehicles[0]?.id ?? 'veh_1'
  );
  const [ownerId, setOwnerId] = useState(
    initialTestDrive?.ownerId ?? preLead?.ownerId ?? (currentUser.role === 'Sales Executive' ? currentUser.id : executives[0]?.id ?? 'exec_1')
  );
  const [scheduledAt, setScheduledAt] = useState(
    initialTestDrive ? initialTestDrive.scheduledAt.slice(0, 16) : defaultTime()
  );
  const [durationMins, setDurationMins] = useState(initialTestDrive?.durationMins ?? 30);
  const [status, setStatus] = useState<TestDriveStatus>(initialTestDrive?.status ?? 'Scheduled');
  const [dlVerified, setDlVerified] = useState(initialTestDrive?.dlVerified ?? true);
  const [route, setRoute] = useState(initialTestDrive?.route ?? 'Showroom Express Ring Road (8 km)');
  const [rating, setRating] = useState<number>(initialTestDrive?.rating ?? 5);
  const [feedbackNotes, setFeedbackNotes] = useState(initialTestDrive?.feedbackNotes ?? '');
  const [error, setError] = useState('');

  const handleLeadSelect = (id: string) => {
    setLeadId(id);
    const l = leads.find((x) => x.id === id);
    if (l) {
      setProspectName(`${l.firstName} ${l.lastName}`);
      setPhone(l.phone);
      setVehicleId(l.interestedModelId);
      setOwnerId(l.ownerId);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prospectName.trim() || !isValidIndianPhone(phone)) {
      setError('Prospect name and a valid 10-digit phone number are required.');
      return;
    }
    const isoDate = new Date(scheduledAt).toISOString();
    if (initialTestDrive) {
      updateTestDrive(initialTestDrive.id, {
        leadId: leadId || undefined,
        prospectName: prospectName.trim(),
        phone: normalizePhone(phone),
        vehicleId,
        ownerId,
        scheduledAt: isoDate,
        durationMins,
        status,
        dlVerified,
        route,
        rating: status === 'Completed' ? rating : undefined,
        feedbackNotes: feedbackNotes.trim() || undefined,
      });
    } else {
      addTestDrive({
        leadId: leadId || undefined,
        prospectName: prospectName.trim(),
        phone: normalizePhone(phone),
        vehicleId,
        ownerId,
        scheduledAt: isoDate,
        durationMins,
        status,
        dlVerified,
        route,
        rating: status === 'Completed' ? rating : undefined,
        feedbackNotes: feedbackNotes.trim() || undefined,
      });
    }
    onClose();
  };

  return (
    <ModalShell
      title={initialTestDrive ? 'Update Test Drive' : 'Schedule Test Drive'}
      subtitle="Link a prospect, assign vehicle & executive, and verify driving license"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}
        <div>
          <label className="block text-xs font-semibold text-[#0A2540] mb-1">Link Existing Lead (Optional)</label>
          <select
            value={leadId}
            onChange={(e) => handleLeadSelect(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
          >
            <option value="">— Walk-in / Custom Prospect —</option>
            {leads.map((l) => (
              <option key={l.id} value={l.id}>
                {l.firstName} {l.lastName} ({l.phone})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Prospect Name *</label>
            <input
              type="text"
              value={prospectName}
              onChange={(e) => setProspectName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Phone (10 digits) *</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Vehicle Model</label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Assigned Executive</label>
            <select
              value={ownerId}
              disabled={!canViewAllRecords}
              onChange={(e) => setOwnerId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white disabled:bg-slate-50 focus:outline-none focus:border-[#0B5FFF]"
            >
              {executives.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Date &amp; Time</label>
            <input
              type="datetime-local"
              value={scheduledAt}
              onChange={(e) => setScheduledAt(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TestDriveStatus)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {(['Scheduled', 'Completed', 'No Show', 'Cancelled'] as TestDriveStatus[]).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Test Route</label>
            <select
              value={route}
              onChange={(e) => setRoute(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              <option>Showroom Express Ring Road (8 km)</option>
              <option>Coastal Highway Loop (12 km)</option>
              <option>City Traffic &amp; Flyover Circuit (6 km)</option>
              <option>EV Regen &amp; Highway Sprint (14 km)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Duration (mins)</label>
            <select
              value={durationMins}
              onChange={(e) => setDurationMins(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              <option value={30}>30 mins</option>
              <option value={45}>45 mins</option>
              <option value={60}>60 mins</option>
            </select>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-[#0A2540] cursor-pointer">
          <input
            type="checkbox"
            checked={dlVerified}
            onChange={(e) => setDlVerified(e.target.checked)}
            className="rounded border-slate-300 text-[#0B5FFF]"
          />
          Driving License Verified at Reception
        </label>

        {status === 'Completed' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <label className="block text-xs font-semibold text-[#0A2540] mb-1">Experience Rating (1–5)</label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5 Stars
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0A2540] mb-1">Feedback Notes</label>
              <input
                type="text"
                value={feedbackNotes}
                onChange={(e) => setFeedbackNotes(e.target.value)}
                placeholder="Customer impressions..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
              />
            </div>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0B5FFF] hover:bg-[#094ACC] rounded-lg cursor-pointer"
          >
            {initialTestDrive ? 'Save Test Drive' : 'Schedule Test Drive'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// 3. Deal Form Modal
export const DealFormModal: React.FC<{
  initialDeal?: Deal;
  onClose: () => void;
}> = ({ initialDeal, onClose }) => {
  const { vehicles, customers, leads, users, currentUser, canViewAllRecords, addDeal, updateDeal } = useCRM();
  const executives = users.filter((u) => u.role === 'Sales Executive' || u.role === 'Showroom Manager');

  const [customerName, setCustomerName] = useState(initialDeal?.customerName ?? '');
  const [vehicleId, setVehicleId] = useState(initialDeal?.vehicleId ?? vehicles[0]?.id ?? 'veh_1');
  const [discountRequested, setDiscountRequested] = useState(initialDeal?.discountRequested ?? 0);
  const [exchangeBonus, setExchangeBonus] = useState(initialDeal?.exchangeBonus ?? 0);
  const [financeRequired, setFinanceRequired] = useState(initialDeal?.financeRequired ?? true);
  const [financierName, setFinancierName] = useState(initialDeal?.financierName ?? 'HDFC Auto Loan');
  const [ownerId, setOwnerId] = useState(
    initialDeal?.ownerId ?? (currentUser.role === 'Sales Executive' ? currentUser.id : executives[0]?.id ?? 'exec_1')
  );
  const [stage, setStage] = useState<DealStage>(initialDeal?.stage ?? 'Quotation');
  const [lostReason, setLostReason] = useState(initialDeal?.lostReason ?? '');
  const [expectedCloseDate, setExpectedCloseDate] = useState(
    initialDeal?.expectedCloseDate ?? new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );
  const [error, setError] = useState('');

  const selectedVehicle = vehicles.find((v) => v.id === vehicleId) ?? vehicles[0];
  const exShowroom = selectedVehicle?.exShowroomPrice ?? 0;
  const computedFinal = Math.max(0, exShowroom - discountRequested - exchangeBonus);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setError('Customer / Prospect name is required.');
      return;
    }
    if (stage === 'Closed Lost' && !lostReason.trim()) {
      setError('Lost reason is required for Closed Lost deals.');
      return;
    }

    const dealName = `${customerName.trim()} — ${selectedVehicle?.name ?? 'Nova Vehicle'}`;
    const needsApproval = discountRequested > 0;
    const discountStatus = initialDeal
      ? discountRequested !== initialDeal.discountRequested && needsApproval
        ? 'Pending Approval'
        : initialDeal.discountStatus
      : needsApproval
        ? currentUser.role === 'Showroom Manager' || currentUser.role === 'Admin'
          ? 'Approved'
          : 'Pending Approval'
        : 'None';

    if (initialDeal) {
      updateDeal(initialDeal.id, {
        dealName,
        customerName: customerName.trim(),
        vehicleId,
        exShowroomPrice: exShowroom,
        discountRequested,
        discountStatus,
        exchangeBonus,
        finalValue: computedFinal,
        financeRequired,
        financierName: financeRequired ? financierName : undefined,
        ownerId,
        stage,
        lostReason: stage === 'Closed Lost' ? lostReason.trim() : undefined,
        expectedCloseDate,
      });
    } else {
      addDeal({
        dealName,
        customerName: customerName.trim(),
        vehicleId,
        exShowroomPrice: exShowroom,
        discountRequested,
        discountStatus,
        discountApprovedBy: discountStatus === 'Approved' ? currentUser.name : undefined,
        exchangeBonus,
        finalValue: computedFinal,
        financeRequired,
        financierName: financeRequired ? financierName : undefined,
        ownerId,
        stage,
        lostReason: stage === 'Closed Lost' ? lostReason.trim() : undefined,
        expectedCloseDate,
      });
    }
    onClose();
  };

  return (
    <ModalShell
      title={initialDeal ? `Edit Deal · ${initialDeal.dealName}` : 'Create New Deal'}
      subtitle="Discounts requested by executives route to Showroom Manager for approval"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Customer / Prospect Name *
            </label>
            <input
              type="text"
              list="driveiq-prospect-suggestions"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Select or type customer name"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
            />
            <datalist id="driveiq-prospect-suggestions">
              {customers.map((c) => (
                <option key={c.id} value={`${c.firstName} ${c.lastName}`} />
              ))}
              {leads.map((l) => (
                <option key={l.id} value={`${l.firstName} ${l.lastName}`} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Vehicle Model</label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({formatINR(v.exShowroomPrice)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Discount Requested (Rs.)</label>
            <input
              type="number"
              min={0}
              max={exShowroom}
              step={1000}
              value={discountRequested}
              onChange={(e) => setDiscountRequested(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Exchange Bonus (Rs.)</label>
            <input
              type="number"
              min={0}
              max={exShowroom}
              step={1000}
              value={exchangeBonus}
              onChange={(e) => setExchangeBonus(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Pipeline Stage</label>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as DealStage)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {DEAL_STAGES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Expected Close Date</label>
            <input
              type="date"
              value={expectedCloseDate}
              onChange={(e) => setExpectedCloseDate(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Deal Owner</label>
            <select
              value={ownerId}
              disabled={!canViewAllRecords}
              onChange={(e) => setOwnerId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white disabled:bg-slate-50 focus:outline-none focus:border-[#0B5FFF]"
            >
              {executives.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Financier</label>
            <select
              value={financierName}
              disabled={!financeRequired}
              onChange={(e) => setFinancierName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white disabled:bg-slate-50 focus:outline-none focus:border-[#0B5FFF]"
            >
              <option>HDFC Auto Loan</option>
              <option>ICICI Car Finance</option>
              <option>SBI Drive</option>
              <option>Axis Bank Auto</option>
            </select>
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-[#0A2540] cursor-pointer">
          <input
            type="checkbox"
            checked={financeRequired}
            onChange={(e) => setFinanceRequired(e.target.checked)}
            className="rounded border-slate-300 text-[#0B5FFF]"
          />
          Auto Finance Required
        </label>

        {stage === 'Closed Lost' && (
          <div>
            <label className="block text-xs font-semibold text-red-700 mb-1">Lost Reason *</label>
            <input
              type="text"
              value={lostReason}
              onChange={(e) => setLostReason(e.target.value)}
              placeholder="e.g. Loan underwriting declined"
              className="w-full px-3 py-2 text-sm rounded-lg border border-red-300"
            />
          </div>
        )}

        <div className="p-4 rounded-xl bg-[#F4F8FF] border border-blue-100 flex items-center justify-between">
          <div className="text-xs text-slate-600">
            Ex-Showroom: <span className="font-mono-num font-semibold">{formatINR(exShowroom)}</span>
          </div>
          <div className="text-sm font-bold text-[#0A2540]">
            Final Deal Value: <span className="font-mono-num text-[#0B5FFF]">{formatINR(computedFinal)}</span>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0B5FFF] hover:bg-[#094ACC] rounded-lg cursor-pointer"
          >
            {initialDeal ? 'Save Deal' : 'Create Deal'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// 4. Customer Form Modal
export const CustomerFormModal: React.FC<{
  initialCustomer?: Customer;
  onClose: () => void;
}> = ({ initialCustomer, onClose }) => {
  const { users, vehicles, currentUser, addCustomer, updateCustomer, findDuplicateByPhone, openRecord } = useCRM();
  const executives = users.filter((u) => u.role === 'Sales Executive' || u.role === 'Showroom Manager');

  const [firstName, setFirstName] = useState(initialCustomer?.firstName ?? '');
  const [lastName, setLastName] = useState(initialCustomer?.lastName ?? '');
  const [phone, setPhone] = useState(initialCustomer?.phone ?? '');
  const [email, setEmail] = useState(initialCustomer?.email ?? '');
  const [city, setCity] = useState(initialCustomer?.city ?? 'Mumbai');
  const [address, setAddress] = useState(initialCustomer?.address ?? '');
  const [ownedVehicleId, setOwnedVehicleId] = useState(
    initialCustomer?.ownedVehicleIds[0] ?? vehicles[0]?.id ?? 'veh_1'
  );
  const [preferredFuel, setPreferredFuel] = useState<FuelPreference>(
    initialCustomer?.preferredFuel ?? 'Petrol'
  );
  const [ownerId, setOwnerId] = useState(initialCustomer?.ownerId ?? currentUser.id);
  const [kycVerified, setKycVerified] = useState(initialCustomer?.kycVerified ?? true);
  const [error, setError] = useState('');

  const dup = useMemo(
    () => findDuplicateByPhone(phone, undefined, initialCustomer?.id),
    [findDuplicateByPhone, initialCustomer?.id, phone]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !isValidIndianPhone(phone) || !isValidEmail(email)) {
      setError('First name, last name, valid 10-digit phone, and valid email are required.');
      return;
    }
    if (initialCustomer) {
      updateCustomer(initialCustomer.id, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone,
        email: email.trim(),
        city: city.trim(),
        address: address.trim() || `${city.trim()}, India`,
        ownedVehicleIds: [ownedVehicleId],
        preferredFuel,
        ownerId,
        kycVerified,
      });
    } else {
      addCustomer({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone,
        email: email.trim(),
        city: city.trim(),
        address: address.trim() || `${city.trim()}, India`,
        ownedVehicleIds: [ownedVehicleId],
        ownerId,
        customerSince: new Date().toISOString(),
        preferredFuel,
        kycVerified,
      });
    }
    onClose();
  };

  return (
    <ModalShell
      title={initialCustomer ? 'Edit Customer' : 'Add Showroom Customer'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
        )}
        {dup && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs text-amber-900">
            <span>
              Phone matches existing {dup.type}: <strong>{dup.name}</strong>
            </span>
            <button
              type="button"
              onClick={() => {
                onClose();
                openRecord(dup.type, dup.id);
              }}
              className="underline font-semibold cursor-pointer"
            >
              Open
            </button>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">First Name *</label>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Last Name *</label>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Phone (10 digits) *</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Email *</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">City</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Primary Vehicle</label>
            <select
              value={ownedVehicleId}
              onChange={(e) => setOwnedVehicleId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Preferred Fuel</label>
            <select
              value={preferredFuel}
              onChange={(e) => setPreferredFuel(e.target.value as FuelPreference)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {(['Petrol', 'CNG', 'Diesel', 'EV'] as FuelPreference[]).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Account Owner</label>
            <select
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {executives.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0A2540] mb-1">Address</label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, locality, city"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
          />
        </div>
        <label className="inline-flex items-center gap-2 text-sm text-[#0A2540] cursor-pointer">
          <input
            type="checkbox"
            checked={kycVerified}
            onChange={(e) => setKycVerified(e.target.checked)}
            className="rounded border-slate-300 text-[#0B5FFF]"
          />
          KYC &amp; PAN Verified
        </label>
        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0B5FFF] hover:bg-[#094ACC] rounded-lg cursor-pointer"
          >
            {initialCustomer ? 'Save Customer' : 'Add Customer'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// 5. Service Visit Modal
export const ServiceVisitFormModal: React.FC<{
  initialVisit?: ServiceVisit;
  preselectedCustomerId?: string;
  onClose: () => void;
}> = ({ initialVisit, preselectedCustomerId, onClose }) => {
  const { customers, vehicles, users, addServiceVisit, updateServiceVisit } = useCRM();
  const defaultAdvisor =
    users.find((u) => u.role === 'Customer Relations')?.name ?? 'Ritu Verma';
  const [customerId, setCustomerId] = useState(
    initialVisit?.customerId ?? preselectedCustomerId ?? customers[0]?.id ?? ''
  );
  const selectedCustomer = customers.find((c) => c.id === customerId) ?? customers[0];
  const [vehicleId, setVehicleId] = useState(
    initialVisit?.vehicleId ?? selectedCustomer?.ownedVehicleIds[0] ?? vehicles[0]?.id ?? 'veh_1'
  );
  const [registrationNumber, setRegistrationNumber] = useState(
    initialVisit?.registrationNumber ?? ''
  );
  const [serviceType, setServiceType] = useState<ServiceType>(
    initialVisit?.serviceType ?? 'Periodic Maintenance'
  );
  const [visitDate, setVisitDate] = useState(
    initialVisit ? initialVisit.visitDate.slice(0, 10) : new Date().toISOString().slice(0, 10)
  );
  const [advisorName, setAdvisorName] = useState(initialVisit?.advisorName ?? defaultAdvisor);
  const [cost, setCost] = useState(initialVisit?.cost ?? 6800);
  const [status, setStatus] = useState<ServiceStatus>(initialVisit?.status ?? 'Scheduled');
  const [csatRating, setCsatRating] = useState(initialVisit?.csatRating ?? 5);
  const [notes, setNotes] = useState(initialVisit?.notes ?? '');
  const [formError, setFormError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === customerId);
    if (!cust) {
      setFormError('Please add a customer first before logging a service visit.');
      return;
    }
    const payload = {
      customerId: cust.id,
      customerName: `${cust.firstName} ${cust.lastName}`,
      vehicleId,
      registrationNumber: registrationNumber.trim().toUpperCase() || 'PENDING-REG',
      serviceType,
      visitDate: new Date(visitDate).toISOString(),
      advisorName: advisorName.trim(),
      cost,
      status,
      csatRating: status === 'Completed' ? csatRating : undefined,
      notes: notes.trim() || `${serviceType} logged.`,
    };
    if (initialVisit) {
      updateServiceVisit(initialVisit.id, payload);
    } else {
      addServiceVisit(payload);
    }
    onClose();
  };

  return (
    <ModalShell
      title={initialVisit ? 'Update Service Visit' : 'Log Service Visit'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {formError}
          </div>
        )}
        {customers.length === 0 && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
            No customers in directory yet. Create a customer record first to log a service visit.
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Customer</label>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.firstName} {c.lastName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Vehicle</label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Registration No.</label>
            <input
              type="text"
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Service Type</label>
            <select
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value as ServiceType)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {(
                [
                  'Periodic Maintenance',
                  'Warranty Repair',
                  'EV Diagnostics',
                  'Body Shop',
                  'Accessories Fitment',
                ] as ServiceType[]
              ).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Visit Date</label>
            <input
              type="date"
              value={visitDate}
              onChange={(e) => setVisitDate(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Estimated / Invoice Cost (Rs.)</label>
            <input
              type="number"
              min={0}
              value={cost}
              onChange={(e) => setCost(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Service Advisor</label>
            <input
              type="text"
              value={advisorName}
              onChange={(e) => setAdvisorName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ServiceStatus)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {(['Scheduled', 'In Service', 'Completed'] as ServiceStatus[]).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
        {status === 'Completed' && (
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">CSAT Rating (1–5)</label>
            <select
              value={csatRating}
              onChange={(e) => setCsatRating(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className="block text-xs font-semibold text-[#0A2540] mb-1">Job Card Notes</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
          />
        </div>
        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0B5FFF] hover:bg-[#094ACC] rounded-lg cursor-pointer"
          >
            Save Service Visit
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// 6. Vehicle Create/Edit Modal (Admin)
export const VehicleFormModal: React.FC<{
  initialVehicle?: Vehicle;
  onClose: () => void;
}> = ({ initialVehicle, onClose }) => {
  const { addVehicle, updateVehicle } = useCRM();
  const [name, setName] = useState(initialVehicle?.name ?? '');
  const [variant, setVariant] = useState(initialVehicle?.variant ?? '');
  const [bodyType, setBodyType] = useState<Vehicle['bodyType']>(initialVehicle?.bodyType ?? 'SUV');
  const [fuelType, setFuelType] = useState<FuelPreference>(initialVehicle?.fuelType ?? 'Petrol');
  const [transmission, setTransmission] = useState<Vehicle['transmission']>(
    initialVehicle?.transmission ?? 'Automatic'
  );
  const [exShowroomPrice, setExShowroomPrice] = useState(initialVehicle?.exShowroomPrice ?? 1200000);
  const [stock, setStock] = useState(initialVehicle?.stock ?? 4);
  const [mileageOrRange, setMileageOrRange] = useState(initialVehicle?.mileageOrRange ?? '18.5 km/l');
  const [engineOrBattery, setEngineOrBattery] = useState(
    initialVehicle?.engineOrBattery ?? '1498 cc Petrol'
  );
  const [waitingWeeks, setWaitingWeeks] = useState(initialVehicle?.waitingWeeks ?? 2);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (initialVehicle) {
      updateVehicle(initialVehicle.id, {
        name: name.trim(),
        variant: variant.trim(),
        bodyType,
        fuelType,
        transmission,
        exShowroomPrice,
        stock,
        mileageOrRange,
        engineOrBattery,
        waitingWeeks,
      });
    } else {
      addVehicle({
        name: name.trim(),
        variant: variant.trim() || 'Standard Edition',
        bodyType,
        fuelType,
        transmission,
        exShowroomPrice,
        stock,
        imageUrl: '/src/assets/images/nova_terra_petrol_1796470750846.jpg',
        mileageOrRange,
        engineOrBattery,
        waitingWeeks,
      });
    }
    onClose();
  };

  return (
    <ModalShell title={initialVehicle ? `Edit ${initialVehicle.name}` : 'Add Showroom Vehicle'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Model Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Variant / Trim</label>
            <input
              type="text"
              value={variant}
              onChange={(e) => setVariant(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Body Type</label>
            <select
              value={bodyType}
              onChange={(e) => setBodyType(e.target.value as Vehicle['bodyType'])}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              <option>Hatchback</option>
              <option>Sedan</option>
              <option>SUV</option>
              <option>EV Crossover</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Fuel Type</label>
            <select
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value as FuelPreference)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
            >
              <option>Petrol</option>
              <option>CNG</option>
              <option>Diesel</option>
              <option>EV</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Ex-Showroom Price (Rs.)</label>
            <input
              type="number"
              min={100000}
              step={10000}
              value={exShowroomPrice}
              onChange={(e) => setExShowroomPrice(Number(e.target.value) || 0)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Showroom Stock</label>
            <input
              type="number"
              min={0}
              value={stock}
              onChange={(e) => setStock(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Mileage / Range</label>
            <input
              type="text"
              value={mileageOrRange}
              onChange={(e) => setMileageOrRange(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">Waiting Period (weeks)</label>
            <input
              type="number"
              min={0}
              value={waitingWeeks}
              onChange={(e) => setWaitingWeeks(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num"
            />
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0B5FFF] hover:bg-[#094ACC] rounded-lg cursor-pointer"
          >
            Save Vehicle
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// 7. Lost Reason Modal
export const LostReasonModal: React.FC<{
  title: string;
  onConfirm: (reason: string) => void;
  onClose: () => void;
}> = ({ title, onConfirm, onClose }) => {
  const [reason, setReason] = useState('Chose competitor model');
  const [customReason, setCustomReason] = useState('');

  const finalReason = reason === 'Other' ? customReason.trim() : reason;

  return (
    <ModalShell title={title} subtitle="Please specify a reason before closing as Lost" onClose={onClose} maxWidth="max-w-md">
      <div className="space-y-4">
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
        >
          <option>Chose competitor model</option>
          <option>Budget constraint</option>
          <option>Waiting period too long</option>
          <option>Loan underwriting declined</option>
          <option>Postponed purchase</option>
          <option>Other</option>
        </select>
        {reason === 'Other' && (
          <input
            type="text"
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            placeholder="Enter lost reason..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200"
          />
        )}
        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!finalReason}
            onClick={() => {
              if (finalReason) {
                onConfirm(finalReason);
                onClose();
              }
            }}
            className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-50 cursor-pointer"
          >
            Confirm Lost Status
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

// 8. Bulk Change Owner Modal
export const BulkOwnerModal: React.FC<{
  count: number;
  entityLabel: string;
  onConfirm: (newOwnerId: string) => void;
  onClose: () => void;
}> = ({ count, entityLabel, onConfirm, onClose }) => {
  const { users } = useCRM();
  const eligible = users.filter((u) => u.role === 'Sales Executive' || u.role === 'Showroom Manager');
  const [ownerId, setOwnerId] = useState(eligible[0]?.id ?? 'exec_1');

  return (
    <ModalShell
      title={`Change Owner (${count} ${entityLabel})`}
      subtitle="Reassign selected records to another showroom executive"
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <select
          value={ownerId}
          onChange={(e) => setOwnerId(e.target.value)}
          className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white"
        >
          {eligible.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} ({u.role})
            </option>
          ))}
        </select>
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(ownerId);
              onClose();
            }}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#0B5FFF] hover:bg-[#094ACC] rounded-lg cursor-pointer"
          >
            Reassign Owner
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

// 9. CSV Import Modal (Leads / Customers)
export const CSVImportModal: React.FC<{
  entityType?: 'leads' | 'customers';
  onClose: () => void;
}> = ({ entityType = 'leads', onClose }) => {
  const { users, vehicles, currentUser, findDuplicateByPhone, importLeadsBatch, addCustomer } = useCRM();
  const defaultExecOwner =
    currentUser.role === 'Sales Executive'
      ? currentUser.id
      : users.find((u) => u.role === 'Sales Executive')?.id ?? currentUser.id;
  const [csvText, setCsvText] = useState('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);

  const parsed = useMemo(() => parseCSV(csvText), [csvText]);

  const previewRows = useMemo(() => {
    return parsed.rows.map((r) => {
      const firstName = r.firstName || r.first_name || r['First Name'] || '';
      const lastName = r.lastName || r.last_name || r['Last Name'] || '';
      const rawPhone = r.phone || r.Phone || r.mobile || '';
      const normPhone = normalizePhone(rawPhone);
      const email = r.email || r.Email || `${firstName.toLowerCase() || 'lead'}@example.com`;
      const sourceRaw = (r.source || r.Source || 'Website') as LeadSource;
      const modelQuery = (r.interestedModel || r.model || '').toLowerCase();
      const matchedVehicle =
        vehicles.find((v) => v.name.toLowerCase().includes(modelQuery)) ?? vehicles[0];
      const dup = normPhone.length === 10 ? findDuplicateByPhone(normPhone) : null;
      const valid = Boolean(firstName && lastName && normPhone.length === 10 && isValidEmail(email));
      return {
        firstName,
        lastName,
        phone: normPhone,
        email,
        source: LEAD_SOURCES.includes(sourceRaw) ? sourceRaw : ('Website' as LeadSource),
        vehicle: matchedVehicle,
        city: r.city || r.City || 'Mumbai',
        dup,
        valid,
      };
    });
  }, [findDuplicateByPhone, parsed.rows, vehicles]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setCsvText(reader.result);
    };
    reader.readAsText(file);
  };

  const handleImport = () => {
    const ready = previewRows.filter((r) => r.valid && (!skipDuplicates || !r.dup));
    if (ready.length === 0) return;
    if (entityType === 'leads') {
      importLeadsBatch(
        ready.map((r) => ({
          firstName: r.firstName,
          lastName: r.lastName,
          phone: r.phone,
          email: r.email,
          source: r.source,
          interestedModelId: r.vehicle.id,
          budgetRange: 'Rs. 12L - 16L',
          fuelPreference: r.vehicle.fuelType,
          purchaseTimeline: 'within 30 days',
          exchangeVehicle: false,
          financeNeeded: true,
          ownerId: defaultExecOwner,
          status: 'New',
          city: r.city,
          notes: 'Imported via CSV uploader',
        }))
      );
    } else {
      ready.forEach((r) => {
        addCustomer({
          firstName: r.firstName,
          lastName: r.lastName,
          phone: r.phone,
          email: r.email,
          city: r.city,
          address: `${r.city}, India`,
          ownedVehicleIds: [r.vehicle.id],
          ownerId: defaultExecOwner,
          customerSince: new Date().toISOString(),
          preferredFuel: r.vehicle.fuelType,
          kycVerified: false,
        });
      });
    }
    onClose();
  };

  const importableCount = previewRows.filter((r) => r.valid && (!skipDuplicates || !r.dup)).length;

  return (
    <ModalShell
      title={`Import ${entityType === 'leads' ? 'Leads' : 'Customers'} from CSV`}
      subtitle="Upload a .csv file or paste CSV rows below. Phone numbers are normalized & checked for duplicates."
      onClose={onClose}
      maxWidth="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-blue-200 bg-[#E8F1FF]/60 text-xs font-semibold text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer">
            <Upload className="w-4 h-4" />
            Choose CSV File
            <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-[#0A2540] cursor-pointer">
            <input
              type="checkbox"
              checked={skipDuplicates}
              onChange={(e) => setSkipDuplicates(e.target.checked)}
              className="rounded border-slate-300 text-[#0B5FFF]"
            />
            Skip duplicate phone matches automatically
          </label>
        </div>

        <textarea
          rows={5}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder={`firstName,lastName,phone,email,source,interestedModel,city\nPaste CSV rows here or choose a .csv file above...`}
          className="w-full px-3 py-2 text-xs font-mono-num rounded-xl border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
        />

        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-[#F4F8FF] px-3 py-2 text-xs font-semibold text-[#0A2540] flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#0B5FFF]" />
            Parsed Preview ({previewRows.length} rows · {importableCount} ready to import)
          </div>
          <div className="max-h-44 overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="text-left px-3 py-2 font-medium">Name</th>
                  <th className="text-left px-3 py-2 font-medium">Normalized Phone</th>
                  <th className="text-left px-3 py-2 font-medium">Model</th>
                  <th className="text-left px-3 py-2 font-medium">Check</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {previewRows.map((row, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2 font-medium text-[#0A2540]">
                      {row.firstName} {row.lastName}
                    </td>
                    <td className="px-3 py-2 font-mono-num text-slate-600">{row.phone || 'Invalid'}</td>
                    <td className="px-3 py-2 text-slate-600">{row.vehicle.name}</td>
                    <td className="px-3 py-2">
                      {!row.valid ? (
                        <span className="text-red-600 font-medium">Invalid fields</span>
                      ) : row.dup ? (
                        <span className="text-amber-700 font-medium">Duplicate ({row.dup.name})</span>
                      ) : (
                        <span className="text-emerald-700 font-medium">Ready</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={importableCount === 0}
            onClick={handleImport}
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0B5FFF] hover:bg-[#094ACC] rounded-lg disabled:opacity-50 cursor-pointer"
          >
            Import {importableCount} Record(s)
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

// 10. Add Sales Executive Modal (Beginner-friendly)
export const SalesExecutiveFormModal: React.FC<{
  onCreated?: (user: ShowroomUser) => void;
  onClose: () => void;
}> = ({ onCreated, onClose }) => {
  const { addSalesExecutive } = useCRM();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [monthlyTarget, setMonthlyTarget] = useState(8);
  const [error, setError] = useState('');

  const cleanName = name.trim().replace(/\s+/g, ' ');
  const parts = cleanName.split(' ').filter(Boolean);
  const previewInitials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : cleanName.slice(0, 2).toUpperCase() || 'SE';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cleanName.length < 2) {
      setError('Please enter the sales executive’s name (at least 2 characters).');
      return;
    }
    if (phone.trim() && !isValidIndianPhone(phone)) {
      setError('Phone is optional, or must be a valid 10-digit Indian mobile number.');
      return;
    }
    if (email.trim() && !isValidEmail(email.trim())) {
      setError('Email is optional, or must be a valid email address.');
      return;
    }
    const created = addSalesExecutive({
      name: cleanName,
      phone: phone.trim() || undefined,
      email: email.trim() || undefined,
      monthlyTarget,
    });
    onCreated?.(created);
    onClose();
  };

  return (
    <ModalShell
      title="Add Sales Executive Profile"
      subtitle="Just enter a name to get started—all other details are optional"
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F4F8FF] border border-blue-100">
          <div className="w-11 h-11 rounded-full bg-[#0B5FFF] text-white font-bold text-sm flex items-center justify-center shrink-0">
            {previewInitials}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#0A2540] truncate">
              {cleanName || 'New Executive'}
            </div>
            <div className="text-xs text-slate-500">
              Sales Executive · Target {monthlyTarget} car(s)/month
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0A2540] mb-1">
            Full Name *
          </label>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g. Priya Sharma"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Mobile Number (Optional)
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit number"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Monthly Car Target
            </label>
            <input
              type="number"
              min={0}
              max={100}
              value={monthlyTarget}
              onChange={(e) => setMonthlyTarget(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0A2540] mb-1">
            Work Email (Optional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Auto-created if left blank"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
          />
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0B5FFF] hover:bg-[#094ACC] rounded-lg cursor-pointer"
          >
            Add Executive
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// 11. Delete Sales Executive Modal (with safe ownership transfer)
export const DeleteExecutiveModal: React.FC<{
  executive: ShowroomUser;
  onDeleted?: () => void;
  onClose: () => void;
}> = ({ executive, onDeleted, onClose }) => {
  const { users, leads, deals, testDrives, customers, deleteSalesExecutive } = useCRM();

  const ownedLeads = leads.filter((l) => l.ownerId === executive.id).length;
  const ownedDeals = deals.filter((d) => d.ownerId === executive.id).length;
  const ownedTDs = testDrives.filter((td) => td.ownerId === executive.id).length;
  const ownedCustomers = customers.filter((c) => c.ownerId === executive.id).length;
  const totalOwned = ownedLeads + ownedDeals + ownedTDs + ownedCustomers;

  const replacementChoices = users.filter(
    (u) => u.id !== executive.id && (u.role === 'Sales Executive' || u.role === 'Showroom Manager')
  );
  const [reassignTo, setReassignTo] = useState(
    replacementChoices.find((u) => u.role === 'Showroom Manager')?.id ??
      replacementChoices[0]?.id ??
      ''
  );

  return (
    <ModalShell
      title={`Remove "${executive.name}"?`}
      subtitle="You can undo this right away from the notification bar if needed"
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <div className="space-y-4">
        <p className="text-xs text-slate-600 leading-relaxed">
          This removes <strong>{executive.name}</strong> from your Sales Executive list so they no longer appear in profile pickers or assignment dropdowns.
        </p>

        {totalOwned > 0 && (
          <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100 space-y-2">
            <div className="text-xs font-semibold text-[#0A2540]">
              Reassign {totalOwned} existing record(s)
            </div>
            <div className="text-[11px] text-slate-600">
              {ownedLeads} lead(s) · {ownedDeals} deal(s) · {ownedTDs} test drive(s) · {ownedCustomers} customer(s)
            </div>
            <select
              value={reassignTo}
              onChange={(e) => setReassignTo(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-blue-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {replacementChoices.map((u) => (
                <option key={u.id} value={u.id}>
                  Move records to {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Keep Profile
          </button>
          <button
            type="button"
            onClick={() => {
              deleteSalesExecutive(executive.id, reassignTo || undefined);
              onDeleted?.();
              onClose();
            }}
            className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
          >
            Delete Profile
          </button>
        </div>
      </div>
    </ModalShell>
  );
};

// 12. Edit Staff Profile Name & Contact Modal (Showroom Manager, Customer Relations, Admin, Sales Executive)
export const EditStaffProfileModal: React.FC<{
  staff: ShowroomUser;
  onClose: () => void;
}> = ({ staff, onClose }) => {
  const { updateUserProfile } = useCRM();
  const [name, setName] = useState(staff.name);
  const [phone, setPhone] = useState(staff.phone === '—' ? '' : staff.phone);
  const [email, setEmail] = useState(staff.email);
  const [error, setError] = useState('');

  const cleanName = name.trim().replace(/\s+/g, ' ');
  const parts = cleanName.split(' ').filter(Boolean);
  const previewInitials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : cleanName.slice(0, 2).toUpperCase() || staff.avatarInitials;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (cleanName.length < 2) {
      setError(`Please enter a name for ${staff.role} (at least 2 characters).`);
      return;
    }
    if (phone.trim() && !isValidIndianPhone(phone)) {
      setError('Phone is optional, or must be a valid 10-digit Indian mobile number.');
      return;
    }
    if (email.trim() && !isValidEmail(email.trim())) {
      setError('Email is optional, or must be a valid email address.');
      return;
    }
    updateUserProfile(staff.id, {
      name: cleanName,
      phone: phone.trim() || '—',
      email: email.trim() || staff.email,
    });
    onClose();
  };

  return (
    <ModalShell
      title={`Rename ${staff.role}`}
      subtitle={`Update the display name and contact info for your ${staff.role} profile`}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F4F8FF] border border-blue-100">
          <div className="w-11 h-11 rounded-full bg-[#0A2540] text-white font-bold text-sm flex items-center justify-center shrink-0">
            {previewInitials}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#0A2540] truncate">
              {cleanName || staff.name}
            </div>
            <div className="text-xs text-slate-500">{staff.role}</div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0A2540] mb-1">
            Full Name *
          </label>
          <input
            type="text"
            autoFocus
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder={`Enter ${staff.role} name`}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Mobile Number (Optional)
            </label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit number"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Work Email (Optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@driveiq.local"
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0B5FFF] hover:bg-[#094ACC] rounded-lg cursor-pointer"
          >
            Save Name
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

const DEFAULT_FOLLOW_UP_SUBJECTS: Record<FollowUpType, string> = {
  'Post-Delivery Check-in': '7-day post-delivery satisfaction check-in',
  'Service Reminder': 'Periodic maintenance & service slot reminder',
  'Insurance / Warranty Renewal': 'Annual insurance & extended warranty renewal check',
  'Exchange / Upgrade Pitch': 'Loyalty exchange & model upgrade consultation',
  'Feedback & CSAT': 'Customer satisfaction & service feedback call',
  'Payment / Document Follow-Up': 'KYC / RC & pending document follow-up',
  General: 'Customer relationship check-in',
};

// 13. Schedule / Edit Customer Follow-Up Modal
export const FollowUpFormModal: React.FC<{
  initialFollowUp?: CustomerFollowUp;
  preselectedCustomerId?: string;
  defaultType?: FollowUpType;
  onClose: () => void;
}> = ({ initialFollowUp, preselectedCustomerId, defaultType, onClose }) => {
  const { customers, users, currentUser, addFollowUp, updateFollowUp } = useCRM();

  const initialType: FollowUpType =
    initialFollowUp?.type ?? defaultType ?? 'Post-Delivery Check-in';

  const [customerId, setCustomerId] = useState(
    initialFollowUp?.customerId ?? preselectedCustomerId ?? customers[0]?.id ?? ''
  );
  const selectedCustomer = customers.find((c) => c.id === customerId) ?? customers[0];

  const [type, setType] = useState<FollowUpType>(initialType);
  const [channel, setChannel] = useState<FollowUpChannel>(
    initialFollowUp?.channel ?? 'Call'
  );
  const [priority, setPriority] = useState<FollowUpPriority>(
    initialFollowUp?.priority ?? 'Medium'
  );
  const [dueDate, setDueDate] = useState(
    initialFollowUp
      ? initialFollowUp.dueDate.slice(0, 10)
      : new Date().toISOString().slice(0, 10)
  );
  const [ownerId, setOwnerId] = useState(
    initialFollowUp?.ownerId ?? selectedCustomer?.ownerId ?? currentUser.id
  );
  const [subject, setSubject] = useState(
    initialFollowUp?.subject ?? DEFAULT_FOLLOW_UP_SUBJECTS[initialType]
  );
  const [notes, setNotes] = useState(initialFollowUp?.notes ?? '');
  const [formError, setFormError] = useState('');

  const setPresetDateOffset = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setDueDate(d.toISOString().slice(0, 10));
  };

  const handleTypeChange = (nextType: FollowUpType) => {
    const wasAutoSubject = Object.values(DEFAULT_FOLLOW_UP_SUBJECTS).includes(subject.trim());
    setType(nextType);
    if (!subject.trim() || wasAutoSubject) {
      setSubject(DEFAULT_FOLLOW_UP_SUBJECTS[nextType]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.id === customerId);
    if (!cust) {
      setFormError('Please add a customer first before scheduling a follow-up.');
      return;
    }
    if (!subject.trim()) {
      setFormError('Please enter a follow-up subject.');
      return;
    }
    if (!dueDate) {
      setFormError('Please choose a due date.');
      return;
    }

    const payload = {
      customerId: cust.id,
      customerName: `${cust.firstName} ${cust.lastName}`,
      phone: cust.phone,
      vehicleId: cust.ownedVehicleIds[0],
      ownerId,
      type,
      channel,
      priority,
      dueDate,
      subject: subject.trim(),
      notes: notes.trim() || undefined,
    };

    if (initialFollowUp) {
      updateFollowUp(initialFollowUp.id, payload);
    } else {
      addFollowUp(payload);
    }
    onClose();
  };

  return (
    <ModalShell
      title={initialFollowUp ? 'Edit Customer Follow-Up' : 'Schedule Customer Follow-Up'}
      subtitle="Plan a call, WhatsApp, email, or in-person touchpoint for an existing customer"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {formError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {formError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Customer *
            </label>
            <select
              value={customerId}
              onChange={(e) => {
                const nextId = e.target.value;
                setCustomerId(nextId);
                const nextCust = customers.find((c) => c.id === nextId);
                if (nextCust && !initialFollowUp) {
                  setOwnerId(nextCust.ownerId);
                }
              }}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {customers.length === 0 ? (
                <option value="">No customers available yet</option>
              ) : (
                customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.firstName} {c.lastName} ({c.city})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Follow-Up Type
            </label>
            <select
              value={type}
              onChange={(e) => handleTypeChange(e.target.value as FollowUpType)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {(Object.keys(DEFAULT_FOLLOW_UP_SUBJECTS) as FollowUpType[]).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Outreach Channel
            </label>
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as FollowUpChannel)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              <option value="Call">Call</option>
              <option value="WhatsApp">WhatsApp</option>
              <option value="Email">Email</option>
              <option value="SMS">SMS</option>
              <option value="In-Person">In-Person</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as FollowUpPriority)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Due Date *
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 font-mono-num focus:outline-none focus:border-[#0B5FFF]"
            />
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {[
                ['Today', 0],
                ['Tomorrow', 1],
                ['+3 Days', 3],
                ['+7 Days', 7],
                ['+30 Days', 30],
              ].map(([lbl, offset]) => (
                <button
                  key={String(lbl)}
                  type="button"
                  onClick={() => setPresetDateOffset(Number(offset))}
                  className="px-2 py-0.5 rounded bg-[#E8F1FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white text-[10px] font-semibold cursor-pointer"
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#0A2540] mb-1">
              Assigned Owner
            </label>
            <select
              value={ownerId}
              onChange={(e) => setOwnerId(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 bg-white focus:outline-none focus:border-[#0B5FFF]"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0A2540] mb-1">
            Follow-Up Subject *
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              if (formError) setFormError('');
            }}
            placeholder="e.g. Service reminder for 10,000 km inspection"
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0A2540] mb-1">
            Notes &amp; Talking Points (Optional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Key questions, accessories to pitch, or renewal date..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
          />
        </div>

        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-[#0B5FFF] hover:bg-[#094ACC] rounded-lg cursor-pointer"
          >
            {initialFollowUp ? 'Save Changes' : 'Schedule Follow-Up'}
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

// 14. Complete Customer Follow-Up Modal (logs outcome + optional next reminder)
export const CompleteFollowUpModal: React.FC<{
  followUp: CustomerFollowUp;
  onClose: () => void;
}> = ({ followUp, onClose }) => {
  const { completeFollowUp, addFollowUp } = useCRM();
  const [outcomeNotes, setOutcomeNotes] = useState('');
  const [scheduleNext, setScheduleNext] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    completeFollowUp(
      followUp.id,
      outcomeNotes.trim() || `${followUp.channel} follow-up completed.`
    );
    if (scheduleNext) {
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + 30);
      addFollowUp({
        customerId: followUp.customerId,
        customerName: followUp.customerName,
        phone: followUp.phone,
        vehicleId: followUp.vehicleId,
        ownerId: followUp.ownerId,
        type: followUp.type,
        channel: followUp.channel,
        priority: followUp.priority,
        dueDate: nextDate.toISOString().slice(0, 10),
        subject: `Next check-in: ${followUp.subject}`,
      });
    }
    onClose();
  };

  return (
    <ModalShell
      title={`Complete Follow-Up · ${followUp.customerName}`}
      subtitle={followUp.subject}
      onClose={onClose}
      maxWidth="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#0A2540] mb-1">
            Call / Outreach Outcome Notes
          </label>
          <textarea
            rows={3}
            autoFocus
            value={outcomeNotes}
            onChange={(e) => setOutcomeNotes(e.target.value)}
            placeholder="e.g. Customer happy with vehicle; booked periodic service for Saturday..."
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-[#0B5FFF]"
          />
        </div>

        <label className="flex items-center gap-2 text-xs text-[#0A2540] cursor-pointer">
          <input
            type="checkbox"
            checked={scheduleNext}
            onChange={(e) => setScheduleNext(e.target.checked)}
            className="rounded border-slate-300 text-[#0B5FFF]"
          />
          Also schedule a next check-in 30 days from today
        </label>

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
          >
            Mark Completed
          </button>
        </div>
      </form>
    </ModalShell>
  );
};

