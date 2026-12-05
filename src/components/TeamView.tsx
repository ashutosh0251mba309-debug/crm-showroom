import React, { useState } from 'react';
import {
  Edit3,
  Mail,
  Minus,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import type { ShowroomUser } from '../types/crm';
import { DeleteExecutiveModal, EditStaffProfileModal, SalesExecutiveFormModal } from './Modals';

export const TeamView: React.FC = () => {
  const {
    users,
    leads,
    deals,
    testDrives,
    currentUser,
    toggleUserActive,
    updateUserTarget,
    switchUserPersona,
    setActiveNav,
  } = useCRM();

  const [addOpen, setAddOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ShowroomUser | null>(null);
  const [editTarget, setEditTarget] = useState<ShowroomUser | null>(null);

  const executives = users.filter((u) => u.role === 'Sales Executive');
  const supportStaff = users.filter((u) => u.role !== 'Sales Executive');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">Showroom Team &amp; Profiles</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Add or delete sales executives, rename Showroom Manager &amp; Customer Relations profiles, and set monthly targets.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] shadow-xs cursor-pointer self-start md:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          Add Sales Executive
        </button>
      </div>

      {/* Beginner Helper Banner */}
      <div className="bg-[#E8F1FF]/70 border border-blue-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#0B5FFF] text-white flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div className="text-xs text-[#0A2540]">
            <div className="font-semibold">How Sales Executive Profiles Work</div>
            <p className="text-slate-600 mt-0.5">
              Each executive gets their own workspace view and can be assigned leads, deals, and test drives. Removing an executive lets you safely transfer their records to someone else.
            </p>
          </div>
        </div>
        <div className="text-xs font-semibold text-[#0B5FFF] whitespace-nowrap font-mono-num">
          {executives.length} Executive(s)
        </div>
      </div>

      {/* Executive Cards Grid */}
      {executives.length === 0 ? (
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#E8F1FF] text-[#0B5FFF] flex items-center justify-center mx-auto">
            <UserPlus className="w-6 h-6" />
          </div>
          <div className="text-sm font-bold text-[#0A2540]">No Sales Executive Profiles Yet</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Click the button below to create your first sales executive profile in one quick step—only a name is required.
          </p>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add First Executive
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {executives.map((exec) => {
            const leadCount = leads.filter((l) => l.ownerId === exec.id).length;
            const dealCount = deals.filter((d) => d.ownerId === exec.id).length;
            const tdCount = testDrives.filter((t) => t.ownerId === exec.id).length;
            const isCurrent = currentUser.id === exec.id;

            return (
              <div
                key={exec.id}
                className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-full bg-[#0B5FFF] text-white text-sm font-bold flex items-center justify-center shrink-0">
                        {exec.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0A2540] truncate">
                          {exec.name}
                        </div>
                        <div className="text-[11px] text-slate-500">Sales Executive</div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleUserActive(exec.id)}
                      title="Click to toggle active status"
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer shrink-0 ${
                        exec.active
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {exec.active ? 'Active' : 'Inactive'}
                    </button>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2 truncate">
                      <Phone className="w-3.5 h-3.5 text-[#0B5FFF] shrink-0" />
                      <span className="font-mono-num">{exec.phone || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2 truncate">
                      <Mail className="w-3.5 h-3.5 text-[#0B5FFF] shrink-0" />
                      <span className="truncate">{exec.email}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center">
                    <div className="p-2 rounded-lg bg-[#F4F8FF]">
                      <div className="text-[11px] text-slate-500">Leads</div>
                      <div className="text-sm font-bold text-[#0A2540] font-mono-num">
                        {leadCount}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#F4F8FF]">
                      <div className="text-[11px] text-slate-500">Deals</div>
                      <div className="text-sm font-bold text-[#0A2540] font-mono-num">
                        {dealCount}
                      </div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#F4F8FF]">
                      <div className="text-[11px] text-slate-500">Test Drives</div>
                      <div className="text-sm font-bold text-[#0A2540] font-mono-num">
                        {tdCount}
                      </div>
                    </div>
                  </div>

                  {/* Simple Monthly Target Stepper */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <span className="text-slate-600 font-medium">Monthly Car Target</span>
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateUserTarget(exec.id, Math.max(0, exec.monthlyTarget - 1))}
                        className="w-7 h-7 rounded-lg border border-blue-200 flex items-center justify-center text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
                        aria-label={`Decrease target for ${exec.name}`}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono-num font-bold text-[#0A2540] w-8 text-center">
                        {exec.monthlyTarget}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateUserTarget(exec.id, exec.monthlyTarget + 1)}
                        className="w-7 h-7 rounded-lg border border-blue-200 flex items-center justify-center text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
                        aria-label={`Increase target for ${exec.name}`}
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    disabled={isCurrent}
                    onClick={() => {
                      switchUserPersona('Sales Executive', exec.id);
                      setActiveNav('home');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white disabled:opacity-50 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    {isCurrent ? 'Current Profile' : 'View as Executive'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditTarget(exec)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-blue-200 text-[#0B5FFF] hover:bg-[#E8F1FF] text-xs font-semibold cursor-pointer"
                    title={`Rename ${exec.name}`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(exec)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Showroom Leadership & Support Roles */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0A2540]">
            <ShieldCheck className="w-4 h-4 text-[#0B5FFF]" />
            Showroom Leadership &amp; Support Roles
          </div>
          <span className="text-[11px] text-slate-500">
            Click &quot;Change Name&quot; to customize Showroom Manager, Customer Relations, or Admin names
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {supportStaff.map((staff) => (
            <div
              key={staff.id}
              className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#0A2540] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {staff.avatarInitials}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#0A2540] truncate">{staff.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{staff.role}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditTarget(staff)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-blue-200 text-[#0B5FFF] hover:bg-[#E8F1FF] text-[11px] font-semibold cursor-pointer shrink-0"
                title={`Change name for ${staff.role}`}
              >
                <Edit3 className="w-3 h-3" />
                Change Name
              </button>
            </div>
          ))}
        </div>
      </div>

      {addOpen && <SalesExecutiveFormModal onClose={() => setAddOpen(false)} />}
      {deleteTarget && (
        <DeleteExecutiveModal
          executive={deleteTarget}
          onClose={() => setDeleteTarget(null)}
        />
      )}
      {editTarget && (
        <EditStaffProfileModal
          staff={editTarget}
          onClose={() => setEditTarget(null)}
        />
      )}
    </div>
  );
};
