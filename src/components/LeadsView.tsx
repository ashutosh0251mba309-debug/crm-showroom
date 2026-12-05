import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import type { Lead, LeadSource, LeadStatus } from '../types/crm';
import { exportToCSV, formatDate, formatDisplayPhone } from '../utils/formatters';
import {
  BulkOwnerModal,
  CSVImportModal,
  LeadFormModal,
  LostReasonModal,
} from './Modals';
import { StatusPath } from './StatusPath';

const LEAD_STATUSES: LeadStatus[] = [
  'New',
  'Contacted',
  'Test Drive Booked',
  'Qualified',
  'Lost',
];

const LEAD_SOURCES: LeadSource[] = [
  'Walk-in',
  'Website',
  'Phone',
  'Referral',
  'Social Media',
  'Auto Expo',
];

export const LeadsView: React.FC = () => {
  const {
    visibleLeads,
    vehicles,
    users,
    canViewAllRecords,
    openRecord,
    deleteLead,
    updateLeadStatus,
    bulkChangeLeadOwner,
    getUserName,
    getVehicleName,
  } = useCRM();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'createdAt' | 'status'>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [formModalLead, setFormModalLead] = useState<Lead | null | undefined>(undefined);
  const [importOpen, setImportOpen] = useState(false);
  const [bulkOwnerOpen, setBulkOwnerOpen] = useState(false);
  const [lostLeadTarget, setLostLeadTarget] = useState<Lead | null>(null);

  const executives = users.filter((u) => u.role === 'Sales Executive' || u.role === 'Showroom Manager');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleLeads
      .filter((l) => {
        if (statusFilter !== 'all' && l.status !== statusFilter) return false;
        if (sourceFilter !== 'all' && l.source !== sourceFilter) return false;
        if (modelFilter !== 'all' && l.interestedModelId !== modelFilter) return false;
        if (ownerFilter !== 'all' && l.ownerId !== ownerFilter) return false;
        if (q) {
          const hay = `${l.firstName} ${l.lastName} ${l.phone} ${l.email} ${l.city}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortBy === 'name') {
          cmp = `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
        } else if (sortBy === 'status') {
          cmp = a.status.localeCompare(b.status);
        } else {
          cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        }
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [
    visibleLeads,
    search,
    statusFilter,
    sourceFilter,
    modelFilter,
    ownerFilter,
    sortBy,
    sortDir,
  ]);

  const toggleSort = (col: 'name' | 'createdAt' | 'status') => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length && filtered.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((l) => l.id));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleExport = () => {
    exportToCSV(
      'driveiq_leads.csv',
      [
        'ID',
        'First Name',
        'Last Name',
        'Normalized Phone',
        'Email',
        'Source',
        'Interested Model',
        'Budget Range',
        'Fuel',
        'Timeline',
        'Exchange',
        'Finance',
        'Owner',
        'Status',
        'Lost Reason',
        'Created At',
      ],
      filtered.map((l) => [
        l.id,
        l.firstName,
        l.lastName,
        l.normalizedPhone,
        l.email,
        l.source,
        getVehicleName(l.interestedModelId),
        l.budgetRange,
        l.fuelPreference,
        l.purchaseTimeline,
        l.exchangeVehicle ? 'Y' : 'N',
        l.financeNeeded ? 'Y' : 'N',
        getUserName(l.ownerId),
        l.status,
        l.lostReason ?? '',
        l.createdAt,
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Header & Action Buttons */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">Leads</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {filtered.length} lead(s) shown · Phone normalization &amp; duplicate detection enabled
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFormModalLead(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New
          </button>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Import CSV
          </button>
          {canViewAllRecords && (
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => setBulkOwnerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
            >
              <UserCheck className="w-3.5 h-3.5 text-[#0B5FFF]" />
              Change Owner {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
            </button>
          )}
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, email, city..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F4F8FF] border border-blue-100 rounded-lg focus:outline-none focus:bg-white focus:border-[#0B5FFF]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
        >
          <option value="all">All Statuses</option>
          {LEAD_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
        >
          <option value="all">All Sources</option>
          {LEAD_SOURCES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={modelFilter}
          onChange={(e) => setModelFilter(e.target.value)}
          className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
        >
          <option value="all">All Models</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>

        {canViewAllRecords && (
          <select
            value={ownerFilter}
            onChange={(e) => setOwnerFilter(e.target.value)}
            className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
          >
            <option value="all">All Owners</option>
            {executives.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Leads Table */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F4F8FF] border-b border-blue-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={toggleSelectAll}
                    aria-label="Select all leads"
                  />
                </th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-[#0B5FFF] cursor-pointer"
                  >
                    Lead
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Phone &amp; Email</th>
                <th className="px-4 py-3">Model &amp; Budget</th>
                <th className="px-4 py-3">Source &amp; Timeline</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('status')}
                    className="inline-flex items-center gap-1 hover:text-[#0B5FFF] cursor-pointer"
                  >
                    Status Path
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('createdAt')}
                    className="inline-flex items-center gap-1 hover:text-[#0B5FFF] cursor-pointer"
                  >
                    Created
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-500">
                    No leads match your search or filters.
                  </td>
                </tr>
              ) : (
                filtered.map((lead) => (
                  <tr key={lead.id} className="hover:bg-[#F4F8FF]/60 transition-colors">
                    <td className="px-4 py-3 align-top">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(lead.id)}
                        onChange={() => toggleOne(lead.id)}
                        aria-label={`Select ${lead.firstName} ${lead.lastName}`}
                      />
                    </td>
                    <td className="px-4 py-3 align-top">
                      <button
                        type="button"
                        onClick={() => openRecord('lead', lead.id)}
                        className="font-semibold text-[#0B5FFF] hover:underline text-left cursor-pointer"
                      >
                        {lead.firstName} {lead.lastName}
                      </button>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {lead.city} · Exch: {lead.exchangeVehicle ? 'Y' : 'N'} · Fin:{' '}
                        {lead.financeNeeded ? 'Y' : 'N'}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="font-mono-num text-[#0A2540]">
                        {formatDisplayPhone(lead.phone)}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[180px]">
                        {lead.email}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="font-medium text-[#0A2540]">
                        {getVehicleName(lead.interestedModelId)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {lead.budgetRange} · {lead.fuelPreference}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="font-medium text-[#0A2540]">{lead.source}</div>
                      <div className="text-[11px] text-slate-500">{lead.purchaseTimeline}</div>
                    </td>
                    <td className="px-4 py-3 align-top text-[#0A2540]">
                      {getUserName(lead.ownerId)}
                    </td>
                    <td className="px-4 py-3 align-top min-w-[260px]">
                      <StatusPath
                        stages={LEAD_STATUSES}
                        currentStage={lead.status}
                        lostStage="Lost"
                        wonStage="Qualified"
                        onSelectStage={(next) => {
                          if (next === 'Lost') {
                            setLostLeadTarget(lead);
                          } else {
                            updateLeadStatus(lead.id, next);
                          }
                        }}
                      />
                      {lead.status === 'Lost' && lead.lostReason && (
                        <div className="text-[11px] text-red-600 mt-1">
                          Reason: {lead.lostReason}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top font-mono-num text-slate-500 whitespace-nowrap">
                      {formatDate(lead.createdAt)}
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setFormModalLead(lead)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer"
                        title="Edit lead"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteLead(lead.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer ml-1"
                        title="Delete lead (with undo)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {formModalLead !== undefined && (
        <LeadFormModal
          initialLead={formModalLead ?? undefined}
          onClose={() => setFormModalLead(undefined)}
        />
      )}
      {importOpen && <CSVImportModal entityType="leads" onClose={() => setImportOpen(false)} />}
      {bulkOwnerOpen && (
        <BulkOwnerModal
          count={selectedIds.length}
          entityLabel="Lead(s)"
          onConfirm={(ownerId) => {
            bulkChangeLeadOwner(selectedIds, ownerId);
            setSelectedIds([]);
          }}
          onClose={() => setBulkOwnerOpen(false)}
        />
      )}
      {lostLeadTarget && (
        <LostReasonModal
          title={`Mark ${lostLeadTarget.firstName} ${lostLeadTarget.lastName} as Lost`}
          onConfirm={(reason) => updateLeadStatus(lostLeadTarget.id, 'Lost', reason)}
          onClose={() => setLostLeadTarget(null)}
        />
      )}
    </div>
  );
};
