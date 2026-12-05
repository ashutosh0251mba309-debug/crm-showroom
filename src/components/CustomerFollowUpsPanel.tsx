import React, { useMemo, useState } from 'react';
import {
  BellRing,
  CalendarClock,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  MessageSquare,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import type {
  CustomerFollowUp,
  FollowUpChannel,
  FollowUpPriority,
  FollowUpType,
} from '../types/crm';
import { exportToCSV, formatDate, formatDisplayPhone } from '../utils/formatters';
import { CompleteFollowUpModal, FollowUpFormModal } from './Modals';

interface CustomerFollowUpsPanelProps {
  standalone?: boolean;
}

type FollowUpFilterBucket = 'pending' | 'overdue' | 'today' | 'upcoming' | 'completed' | 'all';

const FOLLOW_UP_TYPES: FollowUpType[] = [
  'Post-Delivery Check-in',
  'Service Reminder',
  'Insurance / Warranty Renewal',
  'Exchange / Upgrade Pitch',
  'Feedback & CSAT',
  'Payment / Document Follow-Up',
  'General',
];

const CHANNELS: FollowUpChannel[] = ['Call', 'WhatsApp', 'Email', 'SMS', 'In-Person'];

function classifyFollowUpDue(item: CustomerFollowUp) {
  if (item.status === 'Completed') {
    return { bucket: 'completed' as const, label: 'Completed', diffDays: 999 };
  }
  if (item.status === 'Skipped') {
    return { bucket: 'completed' as const, label: 'Skipped', diffDays: 999 };
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  const dueStr = item.dueDate.slice(0, 10);
  const todayMs = new Date(`${todayStr}T00:00:00`).getTime();
  const dueMs = new Date(`${dueStr}T00:00:00`).getTime();
  const diffDays = Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return {
      bucket: 'overdue' as const,
      label: `Overdue ${Math.abs(diffDays)}d`,
      diffDays,
    };
  }
  if (diffDays === 0) {
    return { bucket: 'today' as const, label: 'Due Today', diffDays };
  }
  return { bucket: 'upcoming' as const, label: `In ${diffDays}d`, diffDays };
}

export const CustomerFollowUpsPanel: React.FC<CustomerFollowUpsPanelProps> = ({
  standalone = false,
}) => {
  const {
    visibleFollowUps,
    customers,
    users,
    canViewAllRecords,
    openRecord,
    snoozeFollowUp,
    deleteFollowUp,
    showToast,
    getUserName,
    getVehicleName,
    setActiveNav,
  } = useCRM();

  const [bucket, setBucket] = useState<FollowUpFilterBucket>('pending');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');

  const [formModal, setFormModal] = useState<CustomerFollowUp | null | undefined>(undefined);
  const [completeTarget, setCompleteTarget] = useState<CustomerFollowUp | null>(null);

  const stats = useMemo(() => {
    let pending = 0;
    let overdue = 0;
    let today = 0;
    let upcoming = 0;
    let completed = 0;

    visibleFollowUps.forEach((item) => {
      const info = classifyFollowUpDue(item);
      if (item.status === 'Pending') {
        pending += 1;
        if (info.bucket === 'overdue') overdue += 1;
        else if (info.bucket === 'today') today += 1;
        else upcoming += 1;
      } else if (item.status === 'Completed') {
        completed += 1;
      }
    });

    const total = visibleFollowUps.length;
    const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { pending, overdue, today, upcoming, completed, total, completionPct };
  }, [visibleFollowUps]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleFollowUps
      .filter((item) => {
        const info = classifyFollowUpDue(item);
        if (bucket === 'pending' && item.status !== 'Pending') return false;
        if (bucket === 'overdue' && info.bucket !== 'overdue') return false;
        if (bucket === 'today' && info.bucket !== 'today') return false;
        if (bucket === 'upcoming' && info.bucket !== 'upcoming') return false;
        if (bucket === 'completed' && item.status === 'Pending') return false;

        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        if (channelFilter !== 'all' && item.channel !== channelFilter) return false;
        if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
        if (ownerFilter !== 'all' && item.ownerId !== ownerFilter) return false;

        if (q) {
          const hay =
            `${item.customerName} ${item.phone} ${item.subject} ${item.type} ${item.notes ?? ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status === 'Pending' && b.status !== 'Pending') return -1;
        if (a.status !== 'Pending' && b.status === 'Pending') return 1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [
    bucket,
    channelFilter,
    ownerFilter,
    priorityFilter,
    search,
    typeFilter,
    visibleFollowUps,
  ]);

  const handleCopyScript = (item: CustomerFollowUp) => {
    const vehicleLabel = item.vehicleId ? getVehicleName(item.vehicleId) : 'your Nova vehicle';
    const ownerName = getUserName(item.ownerId);
    const script = `Hello ${item.customerName}, this is ${ownerName} from DriveIQ Showroom following up regarding ${item.subject} for ${vehicleLabel}. Let us know a convenient time to connect!`;
    void navigator.clipboard?.writeText(script);
    showToast({
      message: `Copied ${item.channel} follow-up message for ${item.customerName}`,
      tone: 'info',
    });
  };

  const handleExportCSV = () => {
    exportToCSV(
      'driveiq_customer_followups.csv',
      ['ID', 'Customer', 'Phone', 'Vehicle', 'Type', 'Channel', 'Priority', 'Due Date', 'Status', 'Subject', 'Owner', 'Notes'],
      filtered.map((f) => [
        f.id,
        f.customerName,
        f.phone,
        f.vehicleId ? getVehicleName(f.vehicleId) : '',
        f.type,
        f.channel,
        f.priority,
        f.dueDate.slice(0, 10),
        f.status,
        f.subject,
        getUserName(f.ownerId),
        f.notes ?? '',
      ])
    );
  };

  const priorityBadgeClass = (p: FollowUpPriority) => {
    if (p === 'High') return 'bg-red-50 text-red-700 border border-red-200';
    if (p === 'Medium') return 'bg-amber-50 text-amber-800 border border-amber-200';
    return 'bg-slate-100 text-slate-600';
  };

  return (
    <div className="space-y-5">
      {standalone && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#0A2540]">Customer Follow-Ups</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Track post-delivery check-ins, service reminders, renewals, and upgrade outreach across {customers.length} customer(s)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveNav('customers')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5 text-[#0B5FFF]" />
              Customer Dashboard
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#0B5FFF]" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => setFormModal(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Schedule Follow-Up
            </button>
          </div>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setBucket('overdue')}
          className={`text-left bg-white rounded-2xl border p-4 transition-colors cursor-pointer ${
            bucket === 'overdue' ? 'border-red-300 ring-2 ring-red-100' : 'border-blue-100 hover:border-blue-300'
          }`}
        >
          <div className="text-xs font-medium text-slate-500">Overdue Follow-Ups</div>
          <div className={`mt-1 text-2xl font-bold font-mono-num ${stats.overdue > 0 ? 'text-red-600' : 'text-[#0A2540]'}`}>
            {stats.overdue}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Needs immediate outreach</div>
        </button>

        <button
          type="button"
          onClick={() => setBucket('today')}
          className={`text-left bg-white rounded-2xl border p-4 transition-colors cursor-pointer ${
            bucket === 'today' ? 'border-[#0B5FFF] ring-2 ring-blue-100' : 'border-blue-100 hover:border-blue-300'
          }`}
        >
          <div className="text-xs font-medium text-slate-500">Due Today</div>
          <div className="mt-1 text-2xl font-bold text-[#0B5FFF] font-mono-num">
            {stats.today}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Scheduled for today</div>
        </button>

        <button
          type="button"
          onClick={() => setBucket('upcoming')}
          className={`text-left bg-white rounded-2xl border p-4 transition-colors cursor-pointer ${
            bucket === 'upcoming' ? 'border-[#0B5FFF] ring-2 ring-blue-100' : 'border-blue-100 hover:border-blue-300'
          }`}
        >
          <div className="text-xs font-medium text-slate-500">Upcoming Queue</div>
          <div className="mt-1 text-2xl font-bold text-[#0A2540] font-mono-num">
            {stats.upcoming}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Planned future check-ins</div>
        </button>

        <button
          type="button"
          onClick={() => setBucket('completed')}
          className={`text-left bg-white rounded-2xl border p-4 transition-colors cursor-pointer ${
            bucket === 'completed' ? 'border-emerald-300 ring-2 ring-emerald-100' : 'border-blue-100 hover:border-blue-300'
          }`}
        >
          <div className="text-xs font-medium text-slate-500">Completed</div>
          <div className="mt-1 text-2xl font-bold text-emerald-700 font-mono-num">
            {stats.completed}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {stats.completionPct}% completion rate
          </div>
        </button>
      </div>

      {/* Filter & Bucket Toolbar */}
      <div className="bg-white rounded-2xl border border-blue-100 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-xl bg-[#F4F8FF] border border-blue-100 p-1 gap-1">
            {(
              [
                ['pending', `Pending (${stats.pending})`],
                ['overdue', `Overdue (${stats.overdue})`],
                ['today', `Today (${stats.today})`],
                ['upcoming', `Upcoming (${stats.upcoming})`],
                ['completed', `Completed (${stats.completed})`],
                ['all', `All (${stats.total})`],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setBucket(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  bucket === id
                    ? 'bg-[#0B5FFF] text-white'
                    : 'text-slate-600 hover:text-[#0A2540]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {!standalone && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#0B5FFF]" />
                Export CSV
              </button>
              <button
                type="button"
                onClick={() => setFormModal(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Schedule Follow-Up
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, phone, follow-up subject..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F4F8FF] border border-blue-100 rounded-lg focus:outline-none focus:bg-white focus:border-[#0B5FFF]"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
          >
            <option value="all">All Follow-Up Types</option>
            {FOLLOW_UP_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
          >
            <option value="all">All Channels</option>
            {CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
          >
            <option value="all">All Priorities</option>
            <option value="High">High Priority</option>
            <option value="Medium">Medium Priority</option>
            <option value="Low">Low Priority</option>
          </select>

          {canViewAllRecords && (
            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
            >
              <option value="all">All Owners</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Follow-Ups Table / List */}
      <div className="bg-white rounded-2xl border border-blue-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F4F8FF] border-b border-blue-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Follow-Up Subject &amp; Type</th>
                <th className="px-4 py-3">Channel &amp; Priority</th>
                <th className="px-4 py-3">Due Date &amp; Status</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <div className="max-w-sm mx-auto space-y-2.5">
                      <CalendarClock className="w-7 h-7 text-[#0B5FFF]/60 mx-auto" />
                      <div className="text-xs font-semibold text-[#0A2540]">
                        No customer follow-ups in this view
                      </div>
                      <p className="text-xs text-slate-500">
                        {customers.length === 0
                          ? 'Add a customer first, then schedule service reminders, post-delivery check-ins, and upgrade calls.'
                          : 'Schedule a follow-up for any customer to track outreach and log timeline notes.'}
                      </p>
                      {customers.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setFormModal(null)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
                        >
                          <BellRing className="w-3.5 h-3.5" />
                          Schedule First Follow-Up
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const dueInfo = classifyFollowUpDue(item);
                  return (
                    <tr key={item.id} className="hover:bg-[#F4F8FF]/60 transition-colors">
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => openRecord('customer', item.customerId)}
                          className="font-semibold text-[#0B5FFF] hover:underline text-left cursor-pointer"
                        >
                          {item.customerName}
                        </button>
                        <div className="text-[11px] text-slate-500 font-mono-num flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {formatDisplayPhone(item.phone)}
                        </div>
                        {item.vehicleId && (
                          <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                            {getVehicleName(item.vehicleId)}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 max-w-xs">
                        <div className="font-semibold text-[#0A2540]">{item.subject}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{item.type}</div>
                        {item.notes && (
                          <div className="text-[11px] text-slate-500 truncate mt-0.5" title={item.notes}>
                            Note: {item.notes}
                          </div>
                        )}
                        {item.outcomeNotes && item.status === 'Completed' && (
                          <div className="text-[11px] text-emerald-700 mt-0.5 truncate" title={item.outcomeNotes}>
                            Outcome: {item.outcomeNotes}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-1 font-medium text-[#0A2540]">
                          <MessageSquare className="w-3.5 h-3.5 text-[#0B5FFF]" />
                          {item.channel}
                        </div>
                        <div className="mt-1">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${priorityBadgeClass(
                              item.priority
                            )}`}
                          >
                            {item.priority}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono-num font-medium text-[#0A2540]">
                          {formatDate(item.dueDate)}
                        </div>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                            dueInfo.bucket === 'overdue'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : dueInfo.bucket === 'today'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : dueInfo.bucket === 'completed'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-[#E8F1FF] text-[#0B5FFF]'
                          }`}
                        >
                          {dueInfo.label}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-[#0A2540]">
                        {getUserName(item.ownerId)}
                      </td>

                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          {item.status === 'Pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => setCompleteTarget(item)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Done
                              </button>
                              <button
                                type="button"
                                onClick={() => snoozeFollowUp(item.id, 3)}
                                className="px-2 py-1 rounded-lg border border-blue-200 bg-white text-[#0A2540] hover:bg-[#E8F1FF] text-[11px] font-semibold cursor-pointer"
                                title="Reschedule +3 days"
                              >
                                +3d
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopyScript(item)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer"
                            title="Copy personalized outreach message"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setFormModal(item)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer"
                            title="Edit follow-up"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteFollowUp(item.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            title="Delete follow-up"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {formModal !== undefined && (
        <FollowUpFormModal
          initialFollowUp={formModal ?? undefined}
          onClose={() => setFormModal(undefined)}
        />
      )}
      {completeTarget && (
        <CompleteFollowUpModal
          followUp={completeTarget}
          onClose={() => setCompleteTarget(null)}
        />
      )}
    </div>
  );
};
