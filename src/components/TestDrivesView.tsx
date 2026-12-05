import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  Search,
  Star,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import type { TestDrive, TestDriveStatus } from '../types/crm';
import {
  exportToCSV,
  formatDateTime,
  formatDisplayPhone,
  isSameLocalDay,
} from '../utils/formatters';
import { BulkOwnerModal, TestDriveFormModal } from './Modals';

export const TestDrivesView: React.FC = () => {
  const {
    visibleTestDrives,
    vehicles,
    canViewAllRecords,
    openRecord,
    updateTestDrive,
    deleteTestDrive,
    bulkChangeTestDriveOwner,
    getUserName,
    getVehicleName,
    showToast,
  } = useCRM();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [onlyToday, setOnlyToday] = useState(false);
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [modalTD, setModalTD] = useState<TestDrive | null | undefined>(undefined);
  const [bulkOwnerOpen, setBulkOwnerOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleTestDrives
      .filter((td) => {
        if (onlyToday && !isSameLocalDay(td.scheduledAt)) return false;
        if (statusFilter !== 'all' && td.status !== statusFilter) return false;
        if (modelFilter !== 'all' && td.vehicleId !== modelFilter) return false;
        if (q) {
          const hay = `${td.prospectName} ${td.phone} ${td.route}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const diff = new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
        return sortAsc ? diff : -diff;
      });
  }, [visibleTestDrives, onlyToday, statusFilter, modelFilter, search, sortAsc]);

  const handleQuickComplete = (td: TestDrive) => {
    updateTestDrive(td.id, {
      status: 'Completed',
      rating: td.rating ?? 5,
      feedbackNotes: td.feedbackNotes || 'Completed showroom test drive; positive feedback.',
    });
    showToast({ message: `Marked ${td.prospectName}'s test drive completed`, tone: 'success' });
  };

  const handleExport = () => {
    exportToCSV(
      'driveiq_test_drives.csv',
      ['ID', 'Prospect', 'Phone', 'Vehicle', 'Executive', 'Scheduled At', 'Status', 'DL Verified', 'Rating'],
      filtered.map((td) => [
        td.id,
        td.prospectName,
        td.phone,
        getVehicleName(td.vehicleId),
        getUserName(td.ownerId),
        td.scheduledAt,
        td.status,
        td.dlVerified ? 'Yes' : 'No',
        td.rating ?? '',
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">Test Drives</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {filtered.length} test drive(s) · Driving license verification and post-drive CSAT tracking
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setModalTD(null)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New
          </button>
          {canViewAllRecords && (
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

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-3.5 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search prospect, phone, or route..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F4F8FF] border border-blue-100 rounded-lg focus:outline-none focus:bg-white focus:border-[#0B5FFF]"
          />
        </div>

        <button
          type="button"
          onClick={() => setOnlyToday((t) => !t)}
          className={`px-3 py-2 text-xs font-semibold rounded-lg border cursor-pointer transition-colors ${
            onlyToday
              ? 'bg-[#0B5FFF] text-white border-[#0B5FFF]'
              : 'bg-[#F4F8FF] text-[#0A2540] border-blue-100'
          }`}
        >
          Today Only
        </button>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
        >
          <option value="all">All Statuses</option>
          {(['Scheduled', 'Completed', 'No Show', 'Cancelled'] as TestDriveStatus[]).map((s) => (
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
          <option value="all">All Vehicles</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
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
                        selectedIds.length === filtered.length ? [] : filtered.map((t) => t.id)
                      )
                    }
                    aria-label="Select all test drives"
                  />
                </th>
                <th className="px-4 py-3">Prospect</th>
                <th className="px-4 py-3">Vehicle &amp; Route</th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => setSortAsc((s) => !s)}
                    className="inline-flex items-center gap-1 hover:text-[#0B5FFF] cursor-pointer"
                  >
                    Slot
                    <ArrowDownUp className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-4 py-3">Executive</th>
                <th className="px-4 py-3">Status &amp; CSAT</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No test drives match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((td) => (
                  <tr key={td.id} className="hover:bg-[#F4F8FF]/60 transition-colors">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(td.id)}
                        onChange={() =>
                          setSelectedIds((prev) =>
                            prev.includes(td.id) ? prev.filter((x) => x !== td.id) : [...prev, td.id]
                          )
                        }
                      />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openRecord('testDrive', td.id)}
                        className="font-semibold text-[#0B5FFF] hover:underline cursor-pointer"
                      >
                        {td.prospectName}
                      </button>
                      <div className="text-[11px] text-slate-500 font-mono-num">
                        {formatDisplayPhone(td.phone)} · DL {td.dlVerified ? 'Verified' : 'Pending'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#0A2540]">
                        {getVehicleName(td.vehicleId)}
                      </div>
                      <div className="text-[11px] text-slate-500">{td.route}</div>
                    </td>
                    <td className="px-4 py-3 font-mono-num text-[#0A2540] whitespace-nowrap">
                      {formatDateTime(td.scheduledAt)}
                    </td>
                    <td className="px-4 py-3 text-[#0A2540]">{getUserName(td.ownerId)}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                          td.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : td.status === 'Scheduled'
                              ? 'bg-[#E8F1FF] text-[#0B5FFF]'
                              : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {td.status}
                      </span>
                      {td.rating && (
                        <div className="inline-flex items-center gap-1 ml-2 text-amber-600 font-semibold">
                          <Star className="w-3 h-3 fill-amber-400" />
                          {td.rating}/5
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {td.status === 'Scheduled' && (
                        <button
                          type="button"
                          onClick={() => handleQuickComplete(td)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-semibold mr-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Complete
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setModalTD(td)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer"
                        title="Edit test drive"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTestDrive(td.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer ml-1"
                        title="Delete test drive"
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

      {modalTD !== undefined && (
        <TestDriveFormModal
          initialTestDrive={modalTD ?? undefined}
          onClose={() => setModalTD(undefined)}
        />
      )}
      {bulkOwnerOpen && (
        <BulkOwnerModal
          count={selectedIds.length}
          entityLabel="Test Drive(s)"
          onConfirm={(ownerId) => {
            bulkChangeTestDriveOwner(selectedIds, ownerId);
            setSelectedIds([]);
          }}
          onClose={() => setBulkOwnerOpen(false)}
        />
      )}
    </div>
  );
};
