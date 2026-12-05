import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Copy,
  Edit3,
  MessageSquarePlus,
  Plus,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCRM } from '../context/CRMContext';
import { analyzeRecordWithAI, type RecordAIAnalysis } from '../services/aiClient';
import type { CustomerFollowUp, DealStage, FeedbackEntry, LeadStatus } from '../types/crm';
import { computeCustomerAnalytics } from '../utils/customerAnalytics';
import { formatCompactINR, formatDate, formatDateTime, formatDisplayPhone, formatINR } from '../utils/formatters';
import {
  CompleteFollowUpModal,
  CustomerFormModal,
  DealFormModal,
  FollowUpFormModal,
  LeadFormModal,
  LostReasonModal,
  ServiceVisitFormModal,
  TestDriveFormModal,
  VehicleFormModal,
} from './Modals';
import { StatusPath } from './StatusPath';

const LEAD_STAGES: LeadStatus[] = [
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

export const RecordDetailView: React.FC = () => {
  const {
    selectedRecord,
    closeRecord,
    openRecord,
    leads,
    deals,
    customers,
    testDrives,
    vehicles,
    serviceVisits,
    customerFollowUps,
    activities,
    feedbacks,
    currentUser,
    canApproveDiscounts,
    canManageVehiclesAndUsers,
    canManageSales,
    getUserName,
    getVehicleName,
    updateLeadStatus,
    updateDealStage,
    approveDealDiscount,
    convertLeadToDeal,
    deleteLead,
    deleteDeal,
    deleteCustomer,
    deleteTestDrive,
    snoozeFollowUp,
    addActivity,
    addFeedback,
    showToast,
  } = useCRM();

  const [activeTab, setActiveTab] = useState<'details' | 'related' | 'activity' | 'feedback'>(
    'details'
  );
  const [editOpen, setEditOpen] = useState(false);
  const [bookTdOpen, setBookTdOpen] = useState(false);
  const [logServiceOpen, setLogServiceOpen] = useState(false);
  const [scheduleFollowUpOpen, setScheduleFollowUpOpen] = useState(false);
  const [completeFollowUpTarget, setCompleteFollowUpTarget] = useState<CustomerFollowUp | null>(null);
  const [lostPrompt, setLostPrompt] = useState<'lead' | 'deal' | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<RecordAIAnalysis | null>(null);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiAnalyzeErr, setAiAnalyzeErr] = useState('');
  const [lastAnalyzedKey, setLastAnalyzedKey] = useState('');

  // Activity form state
  const [actType, setActType] = useState<'Call' | 'Email' | 'Meeting' | 'Note'>('Call');
  const [actSubject, setActSubject] = useState('');
  const [actDesc, setActDesc] = useState('');

  // Feedback form state
  const [fbRating, setFbRating] = useState(5);
  const [fbCategory, setFbCategory] =
    useState<FeedbackEntry['category']>('Sales Consultation');
  const [fbComment, setFbComment] = useState('');

  const recordActivities = useMemo(() => {
    if (!selectedRecord) return [];
    return activities.filter(
      (a) => a.recordType === selectedRecord.type && a.recordId === selectedRecord.id
    );
  }, [activities, selectedRecord]);

  const recordFeedbacks = useMemo(() => {
    if (!selectedRecord) return [];
    return feedbacks.filter(
      (f) => f.recordType === selectedRecord.type && f.recordId === selectedRecord.id
    );
  }, [feedbacks, selectedRecord]);

  if (!selectedRecord) return null;

  const { type, id } = selectedRecord;

  const lead = type === 'lead' ? leads.find((l) => l.id === id) : undefined;
  const deal = type === 'deal' ? deals.find((d) => d.id === id) : undefined;
  const customer = type === 'customer' ? customers.find((c) => c.id === id) : undefined;
  const testDrive = type === 'testDrive' ? testDrives.find((t) => t.id === id) : undefined;
  const vehicle = type === 'vehicle' ? vehicles.find((v) => v.id === id) : undefined;

  const customerProfile = customer
    ? computeCustomerAnalytics(customer, deals, serviceVisits, testDrives, feedbacks, vehicles)
    : null;

  if (!lead && !deal && !customer && !testDrive && !vehicle) {
    return (
      <div className="bg-white rounded-2xl border border-blue-100 p-8 text-center">
        <p className="text-sm text-slate-600 mb-4">This record is no longer available.</p>
        <button
          type="button"
          onClick={closeRecord}
          className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold cursor-pointer"
        >
          Back to List
        </button>
      </div>
    );
  }

  const title = lead
    ? `${lead.firstName} ${lead.lastName}`
    : deal
      ? deal.dealName
      : customer
        ? `${customer.firstName} ${customer.lastName}`
        : testDrive
          ? `Test Drive · ${testDrive.prospectName}`
          : vehicle!.name;

  const subtitle = lead
    ? `Lead · ${lead.source} · ${lead.city}`
    : deal
      ? `Deal · ${getVehicleName(deal.vehicleId)}`
      : customer
        ? `Customer · ${customer.city}`
        : testDrive
          ? `Test Drive · ${getVehicleName(testDrive.vehicleId)}`
          : `${vehicle!.bodyType} · ${vehicle!.variant}`;

  const handleLogActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actSubject.trim()) return;
    addActivity({
      recordType: type,
      recordId: id,
      type: actType,
      subject: actSubject.trim(),
      description: actDesc.trim() || `${actType} logged on record.`,
      createdBy: currentUser.name,
    });
    setActSubject('');
    setActDesc('');
  };

  const handleLogFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fbComment.trim()) return;
    addFeedback({
      recordType: type,
      recordId: id,
      rating: fbRating,
      category: fbCategory,
      comment: fbComment.trim(),
      submittedBy: currentUser.name,
    });
    setFbComment('');
  };

  // Related items
  const relatedTestDrives = testDrives.filter(
    (td) =>
      (lead && td.leadId === lead.id) ||
      (customer && td.customerId === customer.id) ||
      (vehicle && td.vehicleId === vehicle.id) ||
      (deal && deal.leadId && td.leadId === deal.leadId)
  );
  const relatedDeals = deals.filter(
    (d) =>
      (lead && d.leadId === lead.id) ||
      (customer && d.customerId === customer.id) ||
      (vehicle && d.vehicleId === vehicle.id) ||
      (testDrive && testDrive.leadId && d.leadId === testDrive.leadId)
  );
  const relatedServices = serviceVisits.filter(
    (s) => (customer && s.customerId === customer.id) || (vehicle && s.vehicleId === vehicle.id)
  );

  const currentRecordKey = `${type}:${id}`;
  const activeAnalysis = lastAnalyzedKey === currentRecordKey ? aiAnalysis : null;

  const handleRunAIAnalysis = async () => {
    if (!lead && !deal) return;
    setAiAnalyzing(true);
    setAiAnalyzeErr('');
    try {
      const res = await analyzeRecordWithAI(
        lead ? 'lead' : 'deal',
        (lead ?? deal) as unknown as Record<string, unknown>,
        {
          vehicleName: getVehicleName((lead?.interestedModelId ?? deal?.vehicleId) || ''),
          ownerName: getUserName((lead?.ownerId ?? deal?.ownerId) || ''),
          relatedTestDrivesCount: relatedTestDrives.length,
          recentActivities: recordActivities.slice(0, 4).map((a) => `${a.type}: ${a.subject}`),
        }
      );
      setAiAnalysis(res);
      setLastAnalyzedKey(currentRecordKey);
    } catch (err) {
      setAiAnalyzeErr(err instanceof Error ? err.message : 'Unable to analyze record.');
    } finally {
      setAiAnalyzing(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Breadcrumb Back */}
      <button
        type="button"
        onClick={closeRecord}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B5FFF] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Workspace
      </button>

      {/* Salesforce Lightning-Style Highlights Panel */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#0B5FFF]">
              {type === 'testDrive' ? 'Test Drive Record' : `${type} Record`}
            </div>
            <h1 className="text-xl font-bold text-[#0A2540] mt-0.5">{title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {lead && (
              <>
                <button
                  type="button"
                  onClick={() => setBookTdOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-blue-200/70 cursor-pointer"
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  Book Test Drive
                </button>
                {canManageSales && (
                  <button
                    type="button"
                    onClick={() => {
                      const created = convertLeadToDeal(lead.id);
                      if (created) openRecord('deal', created.id);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    Convert to Deal
                  </button>
                )}
              </>
            )}

            {deal && deal.discountStatus === 'Pending Approval' && canApproveDiscounts && (
              <>
                <button
                  type="button"
                  onClick={() => approveDealDiscount(deal.id, true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve Discount ({formatINR(deal.discountRequested)})
                </button>
                <button
                  type="button"
                  onClick={() => approveDealDiscount(deal.id, false)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 text-red-700 border border-red-200 text-xs font-semibold hover:bg-red-100 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Reject Discount
                </button>
              </>
            )}

            {customer && (
              <>
                <button
                  type="button"
                  onClick={() => setScheduleFollowUpOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  Schedule Follow-Up
                </button>
                <button
                  type="button"
                  onClick={() => setLogServiceOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-blue-200/70 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Log Service Visit
                </button>
              </>
            )}

            {(!vehicle || canManageVehiclesAndUsers) && (
              <button
                type="button"
                onClick={() => setEditOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-[#0A2540] hover:bg-[#F4F8FF] cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </button>
            )}

            {(lead || deal || customer || testDrive) && (
              <button
                type="button"
                onClick={() => {
                  if (lead) deleteLead(lead.id);
                  else if (deal) deleteDeal(deal.id);
                  else if (customer) deleteCustomer(customer.id);
                  else if (testDrive) deleteTestDrive(testDrive.id);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            )}
          </div>
        </div>

        {/* Highlights Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-slate-100 text-xs">
          {lead && (
            <>
              <div>
                <div className="text-slate-500">Phone</div>
                <div className="font-semibold text-[#0A2540] font-mono-num mt-0.5">
                  {formatDisplayPhone(lead.phone)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Interested Model</div>
                <div className="font-semibold text-[#0A2540] mt-0.5">
                  {getVehicleName(lead.interestedModelId)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Purchase Timeline</div>
                <div className="font-semibold text-[#0A2540] mt-0.5">{lead.purchaseTimeline}</div>
              </div>
              <div>
                <div className="text-slate-500">Owner</div>
                <div className="font-semibold text-[#0A2540] mt-0.5">{getUserName(lead.ownerId)}</div>
              </div>
            </>
          )}
          {deal && (
            <>
              <div>
                <div className="text-slate-500">Final Deal Value</div>
                <div className="font-bold text-[#0B5FFF] font-mono-num mt-0.5">
                  {formatINR(deal.finalValue)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Discount Status</div>
                <div className="font-semibold text-[#0A2540] mt-0.5">
                  {formatINR(deal.discountRequested)} · {deal.discountStatus}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Expected Close</div>
                <div className="font-semibold text-[#0A2540] font-mono-num mt-0.5">
                  {formatDate(deal.expectedCloseDate)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Owner</div>
                <div className="font-semibold text-[#0A2540] mt-0.5">{getUserName(deal.ownerId)}</div>
              </div>
            </>
          )}
          {customer && (
            <>
              <div>
                <div className="text-slate-500">Phone</div>
                <div className="font-semibold text-[#0A2540] font-mono-num mt-0.5">
                  {formatDisplayPhone(customer.phone)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Owned Vehicle</div>
                <div className="font-semibold text-[#0A2540] mt-0.5">
                  {customer.ownedVehicleIds.map(getVehicleName).join(', ') || '—'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">KYC Status</div>
                <div className="font-semibold text-[#0A2540] mt-0.5">
                  {customer.kycVerified ? 'Verified' : 'Pending KYC'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Relationship Owner</div>
                <div className="font-semibold text-[#0A2540] mt-0.5">
                  {getUserName(customer.ownerId)}
                </div>
              </div>
            </>
          )}
          {testDrive && (
            <>
              <div>
                <div className="text-slate-500">Scheduled Slot</div>
                <div className="font-semibold text-[#0A2540] font-mono-num mt-0.5">
                  {formatDateTime(testDrive.scheduledAt)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Status</div>
                <div className="font-semibold text-[#0B5FFF] mt-0.5">{testDrive.status}</div>
              </div>
              <div>
                <div className="text-slate-500">DL Verified</div>
                <div className="font-semibold text-[#0A2540] mt-0.5">
                  {testDrive.dlVerified ? 'Yes' : 'Pending'}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Executive</div>
                <div className="font-semibold text-[#0A2540] mt-0.5">
                  {getUserName(testDrive.ownerId)}
                </div>
              </div>
            </>
          )}
          {vehicle && (
            <>
              <div>
                <div className="text-slate-500">Ex-Showroom Price</div>
                <div className="font-bold text-[#0B5FFF] font-mono-num mt-0.5">
                  {formatINR(vehicle.exShowroomPrice)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Showroom Stock</div>
                <div className="font-semibold text-[#0A2540] font-mono-num mt-0.5">
                  {vehicle.stock} units
                </div>
              </div>
              <div>
                <div className="text-slate-500">Powertrain</div>
                <div className="font-semibold text-[#0A2540] mt-0.5">
                  {vehicle.fuelType} · {vehicle.transmission}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Efficiency / Range</div>
                <div className="font-semibold text-[#0A2540] mt-0.5">{vehicle.mileageOrRange}</div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Clickable Chevron Status Path on Leads and Deals */}
      {lead && (
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-4">
          <div className="text-xs font-semibold text-slate-500 mb-2.5">
            Lead Progression Path (click any stage to update)
          </div>
          <StatusPath
            stages={LEAD_STAGES}
            currentStage={lead.status}
            lostStage="Lost"
            wonStage="Qualified"
            onSelectStage={(next) => {
              if (next === 'Lost') {
                setLostPrompt('lead');
              } else {
                updateLeadStatus(lead.id, next);
              }
            }}
          />
          {lead.status === 'Lost' && lead.lostReason && (
            <div className="mt-2 text-xs text-red-700">
              Lost Reason: <span className="font-semibold">{lead.lostReason}</span>
            </div>
          )}
        </div>
      )}

      {deal && (
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-4">
          <div className="text-xs font-semibold text-slate-500 mb-2.5">
            Deal Pipeline Path (click any stage to update)
          </div>
          <StatusPath
            stages={DEAL_STAGES}
            currentStage={deal.stage}
            lostStage="Closed Lost"
            wonStage="Closed Won"
            onSelectStage={(next) => {
              if (next === 'Closed Lost') {
                setLostPrompt('deal');
              } else {
                updateDealStage(deal.id, next);
              }
            }}
          />
          {deal.stage === 'Closed Lost' && deal.lostReason && (
            <div className="mt-2 text-xs text-red-700">
              Lost Reason: <span className="font-semibold">{deal.lostReason}</span>
            </div>
          )}
        </div>
      )}

      {/* Customer Profile Rating, CLV & Buying Pattern Section */}
      {customer && customerProfile && (
        <div className="bg-white rounded-2xl border border-blue-200 shadow-xs p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#0A2540] text-white flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0A2540]">
                  Customer Profile Rating &amp; Lifetime Value (CLV)
                </h2>
                <p className="text-xs text-slate-500">
                  Buying Pattern: <span className="font-semibold text-[#0B5FFF]">{customerProfile.buyingPattern}</span> · {customerProfile.financingStyle}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold font-mono-num">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                {customerProfile.starRating} / 5.0
              </div>
              <span
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  customerProfile.tier === 'Platinum'
                    ? 'bg-[#0A2540] text-white'
                    : customerProfile.tier === 'Gold'
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : customerProfile.tier === 'Silver'
                        ? 'bg-[#E8F1FF] text-[#0B5FFF]'
                        : 'bg-slate-100 text-slate-700'
                }`}
              >
                {customerProfile.tier} · {customerProfile.overallScore}/100
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
              <div className="text-slate-500">Total Customer Lifetime Value</div>
              <div className="text-lg font-bold text-[#0B5FFF] font-mono-num mt-0.5">
                {formatINR(customerProfile.totalClv)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
              <div className="text-slate-500">Historical Spend</div>
              <div className="text-lg font-bold text-[#0A2540] font-mono-num mt-0.5">
                {formatINR(customerProfile.historicalSpend)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
              <div className="text-slate-500">Projected 5-Yr Value</div>
              <div className="text-lg font-bold text-[#0A2540] font-mono-num mt-0.5">
                {formatINR(customerProfile.projectedFiveYearValue)}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
              <div className="text-slate-500">Upgrade &amp; Churn Signal</div>
              <div className="text-xs font-bold text-[#0A2540] mt-1">
                {customerProfile.upgradeReadiness}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Churn Risk: {customerProfile.churnRisk} · CSAT {customerProfile.avgCsat}/5
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div className="lg:col-span-5 space-y-2.5 text-xs">
              <div className="font-semibold text-[#0A2540]">RFM &amp; Loyalty Rating Breakdown</div>
              {[
                ['Recency (Touchpoint Freshness)', customerProfile.recencyScore, 25],
                ['Frequency (Purchases & Service)', customerProfile.frequencyScore, 25],
                ['Monetary (Total CLV Contribution)', customerProfile.monetaryScore, 30],
                ['Loyalty & KYC Verification', customerProfile.engagementScore, 20],
              ].map(([lbl, val, max]) => (
                <div key={String(lbl)}>
                  <div className="flex justify-between text-[11px] mb-1">
                    <span className="text-slate-600">{lbl}</span>
                    <span className="font-mono-num font-bold text-[#0A2540]">
                      {val} / {max}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-[#0B5FFF] rounded-full"
                      style={{ width: `${Math.min(100, (Number(val) / Number(max)) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
              <div className="pt-2 text-xs text-[#0A2540] bg-[#E8F1FF]/60 border border-blue-100 rounded-xl p-3">
                <span className="font-bold text-[#0B5FFF]">Recommended Offer: </span>
                {customerProfile.nextBestOffer}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="text-xs font-semibold text-[#0A2540] mb-2">
                Customer Spend Timeline (Vehicles &amp; Service)
              </div>
              {customerProfile.spendTimeline.length === 0 ? (
                <div className="h-44 rounded-xl bg-[#F4F8FF] border border-blue-100 flex items-center justify-center text-xs text-slate-400">
                  No closed purchases or service invoices recorded yet for this customer.
                </div>
              ) : (
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={customerProfile.spendTimeline}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#475569' }}
                        tickFormatter={(v) => formatCompactINR(Number(v))}
                      />
                      <Tooltip formatter={(val) => formatINR(Number(val))} />
                      <Bar dataKey="vehicleSpend" name="Vehicle Purchases" fill="#0A2540" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="serviceSpend" name="Service Invoices" fill="#0B5FFF" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Customer Follow-Ups Card */}
      {customer && (
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0A2540]">Customer Follow-Up Schedule</h2>
              <p className="text-xs text-slate-500">
                Track post-delivery check-ins, service reminders, and upgrade calls for {customer.firstName}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setScheduleFollowUpOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Follow-Up
            </button>
          </div>
          {(() => {
            const custFollowUps = customerFollowUps
              .filter((f) => f.customerId === customer.id)
              .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
            if (custFollowUps.length === 0) {
              return (
                <div className="p-4 rounded-xl bg-[#F4F8FF] border border-blue-100 text-xs text-slate-500 text-center">
                  No follow-ups scheduled for {customer.firstName} yet. Click &quot;+ New Follow-Up&quot; to plan the next touchpoint.
                </div>
              );
            }
            return (
              <div className="divide-y divide-slate-100 border border-blue-100 rounded-xl overflow-hidden">
                {custFollowUps.map((fu) => (
                  <div
                    key={fu.id}
                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-[#0A2540]">{fu.subject}</div>
                      <div className="text-[11px] text-slate-500">
                        {fu.type} · {fu.channel} · Due{' '}
                        <span className="font-mono-num font-medium text-[#0A2540]">
                          {formatDate(fu.dueDate)}
                        </span>{' '}
                        · {fu.status}
                      </div>
                      {fu.outcomeNotes && fu.status === 'Completed' && (
                        <div className="text-[11px] text-emerald-700 mt-0.5">
                          Outcome: {fu.outcomeNotes}
                        </div>
                      )}
                    </div>
                    {fu.status === 'Pending' ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setCompleteFollowUpTarget(fu)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-semibold cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Done
                        </button>
                        <button
                          type="button"
                          onClick={() => snoozeFollowUp(fu.id, 3)}
                          className="px-2 py-1 rounded-lg border border-blue-200 text-[#0A2540] hover:bg-[#E8F1FF] text-[11px] font-semibold cursor-pointer"
                        >
                          +3d
                        </button>
                      </div>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-semibold shrink-0">
                        Completed
                      </span>
                    )}
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {/* AI Sales Strategist Panel for Leads & Deals */}
      {(lead || deal) && (
        <div className="bg-white rounded-2xl border border-blue-200 shadow-xs p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-[#0A2540]">AI Sales Coach &amp; Follow-Up Draft</h2>
                <p className="text-xs text-slate-500">
                  Instant conversion score, next best action, and personalized WhatsApp/email draft
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={aiAnalyzing}
              onClick={() => void handleRunAIAnalysis()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] disabled:opacity-50 cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              <Sparkles className="w-3.5 h-3.5" />
              {aiAnalyzing
                ? 'Analyzing...'
                : activeAnalysis
                  ? 'Refresh AI Analysis'
                  : 'Analyze with DriveIQ AI'}
            </button>
          </div>

          {aiAnalyzeErr && (
            <div className="mt-3 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {aiAnalyzeErr}
            </div>
          )}

          {activeAnalysis && (
            <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-5 space-y-2.5">
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1.5 rounded-xl bg-[#E8F1FF] text-[#0B5FFF] font-mono-num text-sm font-bold">
                    {activeAnalysis.conversionScore}% Win Likelihood
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-[#0A2540] text-white text-xs font-semibold">
                    {activeAnalysis.priorityTier} Priority
                  </span>
                </div>
                <div className="text-xs">
                  <span className="font-semibold text-[#0A2540]">Next Best Action: </span>
                  <span className="text-slate-700">{activeAnalysis.nextBestAction}</span>
                </div>
                <div className="text-xs text-slate-500">{activeAnalysis.rationale}</div>
              </div>

              <div className="lg:col-span-7 p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#0B5FFF]">
                    Suggested Customer Follow-Up
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(activeAnalysis.suggestedMessage);
                        showToast({ message: 'Follow-up draft copied to clipboard', tone: 'info' });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-[11px] font-semibold text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      Copy Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        addActivity({
                          recordType: type,
                          recordId: id,
                          type: 'Email',
                          subject: 'AI Follow-Up Draft Logged',
                          description: activeAnalysis.suggestedMessage,
                          createdBy: currentUser.name,
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B5FFF] text-white text-[11px] font-semibold hover:bg-[#094ACC] cursor-pointer"
                    >
                      Log as Activity
                    </button>
                  </div>
                </div>
                <p className="text-xs text-[#0A2540] leading-relaxed whitespace-pre-wrap">
                  {activeAnalysis.suggestedMessage}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tabs: Details, Related, Activity, Feedback */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
        <div className="flex border-b border-slate-100 px-4 bg-[#F4F8FF]/50 overflow-x-auto">
          {(
            [
              ['details', 'Details'],
              ['related', 'Related'],
              ['activity', `Activity (${recordActivities.length})`],
              ['feedback', `Feedback (${recordFeedbacks.length})`],
            ] as const
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => setActiveTab(tabId)}
              className={`px-4 py-3 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tabId
                  ? 'border-[#0B5FFF] text-[#0B5FFF]'
                  : 'border-transparent text-slate-500 hover:text-[#0A2540]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'details' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-sm">
              {lead && (
                <>
                  <div>
                    <div className="text-xs text-slate-500">Email</div>
                    <div className="font-medium text-[#0A2540]">{lead.email}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Budget Range</div>
                    <div className="font-medium text-[#0A2540]">{lead.budgetRange}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Fuel Preference</div>
                    <div className="font-medium text-[#0A2540]">{lead.fuelPreference}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Exchange Vehicle / Finance</div>
                    <div className="font-medium text-[#0A2540]">
                      Exchange: {lead.exchangeVehicle ? 'Yes' : 'No'} · Finance:{' '}
                      {lead.financeNeeded ? 'Yes' : 'No'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Created On</div>
                    <div className="font-medium text-[#0A2540] font-mono-num">
                      {formatDateTime(lead.createdAt)}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Notes</div>
                    <div className="font-medium text-[#0A2540]">{lead.notes || '—'}</div>
                  </div>
                </>
              )}
              {deal && (
                <>
                  <div>
                    <div className="text-xs text-slate-500">Ex-Showroom Price</div>
                    <div className="font-medium font-mono-num">{formatINR(deal.exShowroomPrice)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Exchange Bonus</div>
                    <div className="font-medium font-mono-num">{formatINR(deal.exchangeBonus)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Finance</div>
                    <div className="font-medium">
                      {deal.financeRequired ? `Yes (${deal.financierName || 'Bank Loan'})` : 'Self-Funded'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Discount Approved By</div>
                    <div className="font-medium">{deal.discountApprovedBy || '—'}</div>
                  </div>
                </>
              )}
              {customer && (
                <>
                  <div>
                    <div className="text-xs text-slate-500">Email</div>
                    <div className="font-medium">{customer.email}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Address</div>
                    <div className="font-medium">{customer.address}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Customer Since</div>
                    <div className="font-medium font-mono-num">{formatDate(customer.customerSince)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Preferred Fuel</div>
                    <div className="font-medium">{customer.preferredFuel}</div>
                  </div>
                </>
              )}
              {testDrive && (
                <>
                  <div>
                    <div className="text-xs text-slate-500">Phone</div>
                    <div className="font-medium font-mono-num">{formatDisplayPhone(testDrive.phone)}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Route &amp; Duration</div>
                    <div className="font-medium">
                      {testDrive.route} ({testDrive.durationMins} mins)
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Rating</div>
                    <div className="font-medium">{testDrive.rating ? `${testDrive.rating} / 5` : 'Pending'}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Feedback Notes</div>
                    <div className="font-medium">{testDrive.feedbackNotes || '—'}</div>
                  </div>
                </>
              )}
              {vehicle && (
                <>
                  <div className="md:col-span-2 flex flex-col sm:flex-row gap-5 items-start">
                    <img
                      src={vehicle.imageUrl}
                      alt={vehicle.name}
                      referrerPolicy="no-referrer"
                      className="w-full sm:w-72 h-48 object-cover rounded-xl border border-blue-100"
                    />
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="text-xs text-slate-500 block">Engine / Battery</span>
                        <span className="font-semibold text-[#0A2540]">{vehicle.engineOrBattery}</span>
                      </div>
                      <div>
                        <span className="text-xs text-slate-500 block">Estimated Waiting Period</span>
                        <span className="font-semibold text-[#0A2540]">
                          {vehicle.waitingWeeks} week(s)
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === 'related' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Related Test Drives ({relatedTestDrives.length})
                </h3>
                {relatedTestDrives.length === 0 ? (
                  <p className="text-xs text-slate-500">No linked test drives.</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
                    {relatedTestDrives.map((td) => (
                      <button
                        key={td.id}
                        type="button"
                        onClick={() => openRecord('testDrive', td.id)}
                        className="w-full text-left px-4 py-2.5 hover:bg-[#F4F8FF] flex items-center justify-between text-xs cursor-pointer"
                      >
                        <span className="font-semibold text-[#0A2540]">
                          {td.prospectName} · {getVehicleName(td.vehicleId)}
                        </span>
                        <span className="text-slate-500 font-mono-num">
                          {formatDateTime(td.scheduledAt)} · {td.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Related Deals ({relatedDeals.length})
                </h3>
                {relatedDeals.length === 0 ? (
                  <p className="text-xs text-slate-500">No linked deals.</p>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
                    {relatedDeals.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => openRecord('deal', d.id)}
                        className="w-full text-left px-4 py-2.5 hover:bg-[#F4F8FF] flex items-center justify-between text-xs cursor-pointer"
                      >
                        <span className="font-semibold text-[#0A2540]">{d.dealName}</span>
                        <span className="text-slate-500 font-mono-num">
                          {formatINR(d.finalValue)} · {d.stage}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {(customer || vehicle) && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Service Visits ({relatedServices.length})
                  </h3>
                  {relatedServices.length === 0 ? (
                    <p className="text-xs text-slate-500">No service visits logged.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
                      {relatedServices.map((s) => (
                        <div
                          key={s.id}
                          className="px-4 py-2.5 flex items-center justify-between text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[#0A2540]">{s.serviceType}</span>
                            <span className="text-slate-500 ml-2">({s.registrationNumber})</span>
                          </div>
                          <span className="text-slate-500 font-mono-num">
                            {formatDate(s.visitDate)} · {formatINR(s.cost)} · {s.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <div className="space-y-5">
              <form
                onSubmit={handleLogActivity}
                className="p-4 rounded-xl bg-[#F4F8FF] border border-blue-100 space-y-3"
              >
                <div className="text-xs font-semibold text-[#0A2540]">Log New Activity</div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <select
                    value={actType}
                    onChange={(e) => setActType(e.target.value as typeof actType)}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="Call">Call</option>
                    <option value="Email">Email</option>
                    <option value="Meeting">Meeting</option>
                    <option value="Note">Note</option>
                  </select>
                  <input
                    type="text"
                    value={actSubject}
                    onChange={(e) => setActSubject(e.target.value)}
                    placeholder="Subject (e.g. Sent on-road quotation)"
                    className="sm:col-span-3 px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={actDesc}
                    onChange={(e) => setActDesc(e.target.value)}
                    placeholder="Details or next follow-up commitment..."
                    className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer whitespace-nowrap"
                  >
                    Log Activity
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {recordActivities.length === 0 ? (
                  <p className="text-xs text-slate-500">No activities logged on this record yet.</p>
                ) : (
                  recordActivities.map((act) => (
                    <div
                      key={act.id}
                      className="p-3.5 rounded-xl border border-slate-100 bg-white flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#E8F1FF] text-[#0B5FFF]">
                            {act.type}
                          </span>
                          <span className="text-xs font-semibold text-[#0A2540]">{act.subject}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{act.description}</p>
                      </div>
                      <div className="text-right text-[11px] text-slate-400 shrink-0">
                        <div>{act.createdBy}</div>
                        <div className="font-mono-num">{formatDateTime(act.createdAt)}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'feedback' && (
            <div className="space-y-5">
              <form
                onSubmit={handleLogFeedback}
                className="p-4 rounded-xl bg-[#F4F8FF] border border-blue-100 space-y-3"
              >
                <div className="text-xs font-semibold text-[#0A2540] flex items-center gap-1.5">
                  <MessageSquarePlus className="w-4 h-4 text-[#0B5FFF]" />
                  Record Customer Feedback / CSAT
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={fbCategory}
                    onChange={(e) => setFbCategory(e.target.value as FeedbackEntry['category'])}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option>Test Drive Experience</option>
                    <option>Sales Consultation</option>
                    <option>Delivery Experience</option>
                    <option>Service Quality</option>
                  </select>
                  <select
                    value={fbRating}
                    onChange={(e) => setFbRating(Number(e.target.value))}
                    className="px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} / 5 Stars
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={fbComment}
                    onChange={(e) => setFbComment(e.target.value)}
                    placeholder="Customer verbatim feedback..."
                    className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer whitespace-nowrap"
                  >
                    Save Feedback
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {recordFeedbacks.length === 0 ? (
                  <p className="text-xs text-slate-500">No feedback recorded yet.</p>
                ) : (
                  recordFeedbacks.map((fb) => (
                    <div
                      key={fb.id}
                      className="p-3.5 rounded-xl border border-slate-100 bg-white flex items-start justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-0.5 text-amber-500">
                            {Array.from({ length: fb.rating }).map((_, idx) => (
                              <Star key={idx} className="w-3.5 h-3.5 fill-amber-400" />
                            ))}
                          </span>
                          <span className="text-xs font-semibold text-[#0A2540]">{fb.category}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{fb.comment}</p>
                      </div>
                      <div className="text-right text-[11px] text-slate-400 shrink-0">
                        <div>{fb.submittedBy}</div>
                        <div className="font-mono-num">{formatDate(fb.createdAt)}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {editOpen && lead && <LeadFormModal initialLead={lead} onClose={() => setEditOpen(false)} />}
      {editOpen && deal && <DealFormModal initialDeal={deal} onClose={() => setEditOpen(false)} />}
      {editOpen && customer && (
        <CustomerFormModal initialCustomer={customer} onClose={() => setEditOpen(false)} />
      )}
      {editOpen && testDrive && (
        <TestDriveFormModal initialTestDrive={testDrive} onClose={() => setEditOpen(false)} />
      )}
      {editOpen && vehicle && (
        <VehicleFormModal initialVehicle={vehicle} onClose={() => setEditOpen(false)} />
      )}

      {bookTdOpen && lead && (
        <TestDriveFormModal preselectedLeadId={lead.id} onClose={() => setBookTdOpen(false)} />
      )}
      {logServiceOpen && customer && (
        <ServiceVisitFormModal
          preselectedCustomerId={customer.id}
          onClose={() => setLogServiceOpen(false)}
        />
      )}
      {scheduleFollowUpOpen && customer && (
        <FollowUpFormModal
          preselectedCustomerId={customer.id}
          onClose={() => setScheduleFollowUpOpen(false)}
        />
      )}
      {completeFollowUpTarget && (
        <CompleteFollowUpModal
          followUp={completeFollowUpTarget}
          onClose={() => setCompleteFollowUpTarget(null)}
        />
      )}

      {lostPrompt === 'lead' && lead && (
        <LostReasonModal
          title={`Mark ${lead.firstName} ${lead.lastName} as Lost`}
          onConfirm={(reason) => updateLeadStatus(lead.id, 'Lost', reason)}
          onClose={() => setLostPrompt(null)}
        />
      )}
      {lostPrompt === 'deal' && deal && (
        <LostReasonModal
          title={`Close Deal as Lost`}
          onConfirm={(reason) => updateDealStage(deal.id, 'Closed Lost', reason)}
          onClose={() => setLostPrompt(null)}
        />
      )}
    </div>
  );
};
