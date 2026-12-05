import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  CheckCircle2,
  Columns3,
  Download,
  Edit3,
  List,
  Plus,
  Search,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import type { Deal, DealStage } from '../types/crm';
import { exportToCSV, formatCompactINR, formatDate, formatINR } from '../utils/formatters';
import { BulkOwnerModal, DealFormModal, LostReasonModal } from './Modals';
import { StatusPath } from './StatusPath';

const DEAL_STAGES: DealStage[] = [
  'Quotation',
  'Negotiation',
  'Finance',
  'Booking',
  'Closed Won',
  'Closed Lost',
];

export const DealsView: React.FC = () => {
  const {
    visibleDeals,
    vehicles,
    canViewAllRecords,
    canApproveDiscounts,
    openRecord,
    updateDealStage,
    approveDealDiscount,
    deleteDeal,
    bulkChangeDealOwner,
    getUserName,
    getVehicleName,
  } = useCRM();

  const [viewMode, setViewMode] = useState<'board' | 'list'>('board');
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [draggedDealId, setDraggedDealId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<DealStage | null>(null);

  const [modalDeal, setModalDeal] = useState<Deal | null | undefined>(undefined);
  const [bulkOwnerOpen, setBulkOwnerOpen] = useState(false);
  const [lostDealTarget, setLostDealTarget] = useState<Deal | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleDeals
      .filter((d) => {
        if (stageFilter !== 'all' && d.stage !== stageFilter) return false;
        if (modelFilter !== 'all' && d.vehicleId !== modelFilter) return false;
        if (q) {
          const hay = `${d.dealName} ${d.customerName} ${getVehicleName(d.vehicleId)}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = a.finalValue - b.finalValue;
        return sortAsc ? diff : -diff;
      });
  }, [visibleDeals, stageFilter, modelFilter, search, sortAsc, getVehicleName]);

  const pendingApprovals = visibleDeals.filter((d) => d.discountStatus === 'Pending Approval');

  const handleStageDrop = (targetStage: DealStage) => {
    if (!draggedDealId) return;
    const deal = visibleDeals.find((d) => d.id === draggedDealId);
    setDraggedDealId(null);
    setDragOverStage(null);
    if (!deal || deal.stage === targetStage) return;

    if (targetStage === 'Closed Lost') {
      setLostDealTarget(deal);
    } else {
      updateDealStage(deal.id, targetStage);
    }
  };

  const handleExport = () => {
    exportToCSV(
      'driveiq_deals.csv',
      [
        'ID',
        'Deal Name',
        'Customer',
        'Vehicle',
        'Ex-Showroom',
        'Discount',
        'Discount Status',
        'Final Value',
        'Stage',
        'Owner',
        'Expected Close',
      ],
      filtered.map((d) => [
        d.id,
        d.dealName,
        d.customerName,
        getVehicleName(d.vehicleId),
        d.exShowroomPrice,
        d.discountRequested,
        d.discountStatus,
        d.finalValue,
        d.stage,
        getUserName(d.ownerId),
        d.expectedCloseDate,
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">Deals Pipeline</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {filtered.length} deal(s) · Drag cards across stages or click chevron paths
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white border border-blue-100 p-1">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'board' ? 'bg-[#0B5FFF] text-white' : 'text-slate-600'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'list' ? 'bg-[#0B5FFF] text-white' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
          </div>

          <button
            type="button"
            onClick={() => setModalDeal(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New
          </button>

          {canViewAllRecords && viewMode === 'list' && (
            <button
              type="button"
              disabled={selectedIds.length === 0}
              onClick={() => setBulkOwnerOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] disabled:opacity-45 cursor-pointer"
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

      {/* Manager Discount Approval Banner */}
      {canApproveDiscounts && pendingApprovals.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-200 rounded-2xl p-4 space-y-2.5">
          <div className="text-xs font-bold text-amber-900">
            Manager Action Required · {pendingApprovals.length} Discount Request(s) Pending Approval
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {pendingApprovals.map((d) => (
              <div
                key={d.id}
                className="bg-white rounded-xl border border-amber-200 p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => openRecord('deal', d.id)}
                    className="text-xs font-semibold text-[#0B5FFF] hover:underline truncate block cursor-pointer"
                  >
                    {d.dealName}
                  </button>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Requested Discount:{' '}
                    <span className="font-mono-num font-semibold text-[#0A2540]">
                      {formatINR(d.discountRequested)}
                    </span>{' '}
                    · Exec: {getUserName(d.ownerId)}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => approveDealDiscount(d.id, true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold hover:bg-emerald-700 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3 h-3" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => approveDealDiscount(d.id, false)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-200 text-[11px] font-semibold hover:bg-red-100 cursor-pointer"
                  >
                    <XCircle className="w-3 h-3" />
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search deals by customer or vehicle..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F4F8FF] border border-blue-100 rounded-lg focus:outline-none focus:bg-white focus:border-[#0B5FFF]"
          />
        </div>
        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value)}
          className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
        >
          <option value="all">All Stages</option>
          {DEAL_STAGES.map((s) => (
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
      </div>

      {/* Kanban Drag-and-Drop Board */}
      {viewMode === 'board' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3.5 items-start">
          {DEAL_STAGES.map((stage) => {
            const stageDeals = filtered.filter((d) => d.stage === stage);
            const stageTotal = stageDeals.reduce((sum, d) => sum + d.finalValue, 0);
            const isOver = dragOverStage === stage;

            return (
              <div
                key={stage}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStage(stage);
                }}
                onDragLeave={() => setDragOverStage(null)}
                onDrop={() => handleStageDrop(stage)}
                className={`rounded-2xl border p-3 min-h-[380px] transition-colors ${
                  isOver
                    ? 'bg-[#E8F1FF] border-[#0B5FFF]'
                    : 'bg-white border-blue-100'
                }`}
              >
                <div className="pb-2.5 mb-2.5 border-b border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0A2540]">{stage}</span>
                    <span className="text-[11px] font-mono-num font-semibold text-[#0B5FFF]">
                      {stageDeals.length}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono-num text-slate-500 mt-0.5">
                    {formatCompactINR(stageTotal)}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {stageDeals.map((d) => (
                    <div
                      key={d.id}
                      draggable
                      onDragStart={() => setDraggedDealId(d.id)}
                      onDragEnd={() => {
                        setDraggedDealId(null);
                        setDragOverStage(null);
                      }}
                      className="p-3 rounded-xl border border-blue-100 bg-[#F4F8FF]/60 hover:bg-white hover:shadow-xs transition-all cursor-grab active:cursor-grabbing"
                    >
                      <button
                        type="button"
                        onClick={() => openRecord('deal', d.id)}
                        className="text-xs font-semibold text-[#0B5FFF] hover:underline text-left block cursor-pointer"
                      >
                        {d.customerName}
                      </button>
                      <div className="text-[11px] text-slate-600 mt-0.5 truncate">
                        {getVehicleName(d.vehicleId)}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="font-bold text-[#0A2540] font-mono-num">
                          {formatCompactINR(d.finalValue)}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {getUserName(d.ownerId).split(' ')[0]}
                        </span>
                      </div>
                      {d.discountStatus === 'Pending Approval' && (
                        <div className="mt-2 px-2 py-1 rounded bg-amber-50 border border-amber-200 text-[10px] font-semibold text-amber-800">
                          Discount Pending ({formatINR(d.discountRequested)})
                        </div>
                      )}
                      {d.discountStatus === 'Approved' && d.discountRequested > 0 && (
                        <div className="mt-1.5 text-[10px] text-emerald-700 font-medium">
                          Discount Approved: {formatINR(d.discountRequested)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* List View */
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8FF] border-b border-blue-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={filtered.length > 0 && selectedIds.length === filtered.length}
                      onChange={() =>
                        setSelectedIds(
                          selectedIds.length === filtered.length ? [] : filtered.map((d) => d.id)
                        )
                      }
                    />
                  </th>
                  <th className="px-4 py-3">Deal</th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setSortAsc((s) => !s)}
                      className="inline-flex items-center gap-1 hover:text-[#0B5FFF] cursor-pointer"
                    >
                      Final Value
                      <ArrowDownUp className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Owner</th>
                  <th className="px-4 py-3">Stage Path</th>
                  <th className="px-4 py-3">Close Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                      No deals match your search or filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-[#F4F8FF]/60 transition-colors">
                    <td className="px-4 py-3 align-top">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(d.id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(d.id) ? prev.filter((x) => x !== d.id) : [...prev, d.id]
                          )
                        }
                      />
                    </td>
                    <td className="px-4 py-3 align-top">
                      <button
                        type="button"
                        onClick={() => openRecord('deal', d.id)}
                        className="font-semibold text-[#0B5FFF] hover:underline text-left cursor-pointer"
                      >
                        {d.dealName}
                      </button>
                      <div className="text-[11px] text-slate-500">
                        {d.financeRequired ? d.financierName || 'Finance' : 'Self-Funded'}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top font-mono-num font-bold text-[#0A2540]">
                      {formatINR(d.finalValue)}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="font-mono-num">{formatINR(d.discountRequested)}</div>
                      <span
                        className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          d.discountStatus === 'Approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : d.discountStatus === 'Pending Approval'
                              ? 'bg-amber-50 text-amber-800'
                              : d.discountStatus === 'Rejected'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {d.discountStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 align-top text-[#0A2540]">{getUserName(d.ownerId)}</td>
                    <td className="px-4 py-3 align-top min-w-[320px]">
                      <StatusPath
                        stages={DEAL_STAGES}
                        currentStage={d.stage}
                        lostStage="Closed Lost"
                        wonStage="Closed Won"
                        onSelectStage={(next) => {
                          if (next === 'Closed Lost') {
                            setLostDealTarget(d);
                          } else {
                            updateDealStage(d.id, next);
                          }
                        }}
                      />
                    </td>
                    <td className="px-4 py-3 align-top font-mono-num text-slate-500 whitespace-nowrap">
                      {formatDate(d.expectedCloseDate)}
                    </td>
                    <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setModalDeal(d)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer"
                        title="Edit deal"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDeal(d.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer ml-1"
                        title="Delete deal"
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
      )}

      {modalDeal !== undefined && (
        <DealFormModal
          initialDeal={modalDeal ?? undefined}
          onClose={() => setModalDeal(undefined)}
        />
      )}
      {bulkOwnerOpen && (
        <BulkOwnerModal
          count={selectedIds.length}
          entityLabel="Deal(s)"
          onConfirm={(ownerId) => {
            bulkChangeDealOwner(selectedIds, ownerId);
            setSelectedIds([]);
          }}
          onClose={() => setBulkOwnerOpen(false)}
        />
      )}
      {lostDealTarget && (
        <LostReasonModal
          title={`Close Deal "${lostDealTarget.dealName}" as Lost`}
          onConfirm={(reason) => updateDealStage(lostDealTarget.id, 'Closed Lost', reason)}
          onClose={() => setLostDealTarget(null)}
        />
      )}
    </div>
  );
};
