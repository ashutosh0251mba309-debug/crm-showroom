import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  Edit3,
  Gauge,
  HeartHandshake,
  LogOut,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import type { ShowroomUser, UserRole } from '../types/crm';
import { DeleteExecutiveModal, EditStaffProfileModal, SalesExecutiveFormModal } from './Modals';

const ROLE_CARDS: Array<{
  role: UserRole;
  title: string;
  subtitle: string;
  permissions: string[];
  icon: React.FC<{ className?: string }>;
}> = [
  {
    role: 'Sales Executive',
    title: 'Sales Executive',
    subtitle: 'Scoped to own pipeline & test drives',
    permissions: [
      'View & manage only assigned leads, deals, and test drives',
      'Request showroom discounts (routed for manager approval)',
      'Convert qualified leads into customer & deal records',
    ],
    icon: Briefcase,
  },
  {
    role: 'Showroom Manager',
    title: 'Showroom Manager',
    subtitle: 'Full showroom visibility',
    permissions: [
      'View all executives’ leads, test drives, deals, and reports',
      'Approve or reject special deal discount requests',
      'Reassign lead & deal ownership across the sales floor',
    ],
    icon: UserCheck,
  },
  {
    role: 'Customer Relations',
    title: 'Customer Relations',
    subtitle: 'Service & CSAT focus',
    permissions: [
      'Manage customer directory, test drives, and service visits',
      'Capture post-test-drive & post-service CSAT feedback',
      'Focused workspace without sales discount controls',
    ],
    icon: HeartHandshake,
  },
  {
    role: 'Admin',
    title: 'Admin',
    subtitle: 'System & inventory control',
    permissions: [
      'Add vehicles, update ex-showroom pricing & adjust stock',
      'Manage showroom team roster, active status & monthly targets',
      'Full access to analytics, CSV tools & discount approvals',
    ],
    icon: ShieldCheck,
  },
];

export const LoginScreen: React.FC = () => {
  const {
    firebaseUser,
    authReady,
    authError,
    authBusy,
    isVerifiedGoogle,
    users,
    activeRole,
    currentUser,
    loginWithGoogle,
    logoutGoogle,
    enterWorkspaceAsRole,
    toast,
    dismissToast,
  } = useCRM();

  const executives = users.filter((u) => u.role === 'Sales Executive');
  const [selectedRole, setSelectedRole] = useState<UserRole>(activeRole || 'Showroom Manager');
  const [selectedExecId, setSelectedExecId] = useState<string>(
    executives.some((e) => e.id === currentUser.id) ? currentUser.id : executives[0]?.id ?? ''
  );
  const [addExecOpen, setAddExecOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ShowroomUser | null>(null);
  const [editStaffTarget, setEditStaffTarget] = useState<ShowroomUser | null>(null);

  const selectedRoleUser =
    selectedRole !== 'Sales Executive'
      ? users.find((u) => u.role === selectedRole) ?? null
      : null;

  useEffect(() => {
    if (executives.length === 0) {
      if (selectedExecId !== '') setSelectedExecId('');
    } else if (!executives.some((e) => e.id === selectedExecId)) {
      setSelectedExecId(executives[0].id);
    }
  }, [executives, selectedExecId]);

  const canEnterAsSelected =
    isVerifiedGoogle && (selectedRole !== 'Sales Executive' || Boolean(selectedExecId));

  const handleEnter = () => {
    if (!canEnterAsSelected) return;
    if (selectedRole === 'Sales Executive') {
      enterWorkspaceAsRole('Sales Executive', selectedExecId);
    } else {
      enterWorkspaceAsRole(selectedRole);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F8FF] flex flex-col justify-between p-6 md:p-10">
      <div className="max-w-5xl w-full mx-auto my-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-2.5 mb-3">
              <div className="w-10 h-10 rounded-xl bg-[#0B5FFF] text-white flex items-center justify-center shadow-sm">
                <Gauge className="w-5 h-5" />
              </div>
              <span className="text-2xl font-bold tracking-tight text-[#0A2540]">DriveIQ CRM</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-[#0A2540] tracking-tight">
              Showroom Customer Analytics &amp; Sales Workspace
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Sign in with Google and choose a showroom role to enter your DriveIQ CRM workspace.
            </p>
          </div>
          <div className="text-xs text-slate-500 whitespace-nowrap">
            Showroom CRM · INR (en-IN)
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Panel: Google Sign-In Window */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-blue-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0B5FFF]">
                Step 1 · Google Sign-In
              </span>
              {isVerifiedGoogle && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified
                </span>
              )}
            </div>

            {!authReady ? (
              <div className="py-8 text-center text-sm text-slate-500">
                Checking Google sign-in session...
              </div>
            ) : isVerifiedGoogle && firebaseUser ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3.5 p-4 rounded-xl bg-[#E8F1FF]/60 border border-blue-100">
                  {firebaseUser.photoURL ? (
                    <img
                      src={firebaseUser.photoURL}
                      alt={firebaseUser.displayName || 'Google User'}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-full border border-blue-200 object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[#0B5FFF] text-white flex items-center justify-center font-semibold text-base shrink-0">
                      {(firebaseUser.displayName || firebaseUser.email || 'U').slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0A2540] truncate">
                      {firebaseUser.displayName || 'Verified User'}
                    </div>
                    <div className="text-xs text-slate-600 truncate">{firebaseUser.email}</div>
                    <div className="text-[11px] text-emerald-700 font-medium mt-0.5">
                      Signed in with Google
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => void loginWithGoogle()}
                    disabled={authBusy}
                    className="text-xs font-medium text-[#0B5FFF] hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    Use another Google account
                  </button>
                  <button
                    type="button"
                    onClick={() => void logoutGoogle()}
                    disabled={authBusy}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0A2540] disabled:opacity-50 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign out
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  Open the Google Sign-In window to authenticate your operator account before accessing showroom CRM records and AI tools.
                </p>

                <button
                  type="button"
                  onClick={() => void loginWithGoogle()}
                  disabled={authBusy}
                  className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 rounded-xl bg-white border border-slate-300 hover:border-[#0B5FFF] hover:bg-[#F4F8FF] text-[#0A2540] font-semibold text-sm shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  {authBusy ? 'Opening Google Sign-In...' : 'Sign in with Google'}
                </button>

                {authError && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                    {authError}
                  </div>
                )}
              </div>
            )}

            <div className="mt-6 pt-5 border-t border-slate-100">
              <div className="flex items-start gap-2.5 text-xs text-slate-500">
                <Sparkles className="w-4 h-4 text-[#0B5FFF] shrink-0 mt-0.5" />
                <span>
                  Secured via Google Sign-In popup. Switch showroom roles anytime from the top bar after entering.
                </span>
              </div>
            </div>
          </div>

          {/* Right Panel: Role Picker */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-blue-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#0B5FFF]">
                Step 2 · Choose Showroom Role
              </span>
              <span className="text-xs text-slate-500">Switchable anytime in top bar</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              {ROLE_CARDS.map((card) => {
                const Icon = card.icon;
                const active = selectedRole === card.role;
                const roleUser =
                  card.role !== 'Sales Executive'
                    ? users.find((u) => u.role === card.role)
                    : undefined;
                const dynamicSubtitle = roleUser
                  ? `${roleUser.name} · ${card.subtitle}`
                  : card.subtitle;
                return (
                  <button
                    key={card.role}
                    type="button"
                    onClick={() => setSelectedRole(card.role)}
                    className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'border-[#0B5FFF] bg-[#E8F1FF]/70 ring-2 ring-[#0B5FFF]/20'
                        : 'border-slate-200 hover:border-blue-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 mb-2">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          active ? 'bg-[#0B5FFF] text-white' : 'bg-[#E8F1FF] text-[#0B5FFF]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0A2540]">{card.title}</div>
                        <div className="text-xs text-slate-500 truncate">{dynamicSubtitle}</div>
                      </div>
                    </div>
                    <ul className="space-y-1 mt-2">
                      {card.permissions.map((perm) => (
                        <li key={perm} className="text-xs text-slate-600 flex items-start gap-1.5">
                          <span className="text-[#0B5FFF] font-bold">·</span>
                          <span>{perm}</span>
                        </li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>

            {selectedRole === 'Sales Executive' && (
              <div className="mb-5 p-4 rounded-xl bg-[#F4F8FF] border border-blue-100 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#0A2540]">
                    <Users className="w-3.5 h-3.5 inline mr-1.5 text-[#0B5FFF]" />
                    Select Sales Executive Profile
                  </label>
                  <button
                    type="button"
                    onClick={() => setAddExecOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B5FFF] text-white text-[11px] font-semibold hover:bg-[#094ACC] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    Add Executive
                  </button>
                </div>

                {executives.length === 0 ? (
                  <div className="p-3 rounded-lg bg-white border border-blue-100 text-xs text-slate-600 text-center">
                    No sales executive profiles yet. Click <strong>+ Add Executive</strong> above to create one.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {executives.map((exec) => {
                      const active = selectedExecId === exec.id;
                      return (
                        <div
                          key={exec.id}
                          className={`flex items-center justify-between rounded-lg border transition-colors ${
                            active
                              ? 'bg-[#0B5FFF] text-white border-[#0B5FFF]'
                              : 'bg-white text-[#0A2540] border-slate-200 hover:border-blue-300'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedExecId(exec.id)}
                            className="flex-1 text-left px-3 py-2 text-xs font-medium truncate cursor-pointer"
                          >
                            {exec.name}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(exec);
                            }}
                            title={`Delete ${exec.name}`}
                            aria-label={`Delete ${exec.name}`}
                            className={`p-2 rounded-r-lg transition-colors cursor-pointer ${
                              active
                                ? 'text-blue-100 hover:text-white hover:bg-white/15'
                                : 'text-slate-400 hover:text-red-600 hover:bg-red-50'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {selectedRole !== 'Sales Executive' && selectedRoleUser && (
              <div className="mb-5 p-4 rounded-xl bg-[#F4F8FF] border border-blue-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#0A2540] text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {selectedRoleUser.avatarInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#0A2540] truncate">
                      {selectedRoleUser.name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {selectedRole} · {selectedRoleUser.email}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditStaffTarget(selectedRoleUser)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-[#0B5FFF] hover:bg-[#E8F1FF] text-xs font-semibold cursor-pointer self-start sm:self-auto shrink-0"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Change {selectedRole} Name
                </button>
              </div>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4 border-t border-slate-100">
              <div className="text-xs text-slate-500">
                {!isVerifiedGoogle
                  ? 'Sign in with Google on the left to unlock the workspace'
                  : selectedRole === 'Sales Executive' && !selectedExecId
                    ? 'Add a Sales Executive profile above to continue'
                    : `Ready to enter as ${selectedRoleUser?.name ?? executives.find((e) => e.id === selectedExecId)?.name ?? selectedRole} (${selectedRole})`}
              </div>
              <button
                type="button"
                onClick={handleEnter}
                disabled={!canEnterAsSelected}
                className="px-5 py-2.5 rounded-xl bg-[#0B5FFF] text-white text-sm font-semibold hover:bg-[#094ACC] disabled:bg-slate-200 disabled:text-slate-400 transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
              >
                Enter DriveIQ CRM
              </button>
            </div>
          </div>
        </div>
      </div>

      <footer className="max-w-5xl w-full mx-auto pt-6 text-center text-xs text-slate-400">
        DriveIQ CRM · Automotive Showroom Customer Analytics &amp; Sales Workspace
      </footer>

      {addExecOpen && (
        <SalesExecutiveFormModal
          onCreated={(created) => setSelectedExecId(created.id)}
          onClose={() => setAddExecOpen(false)}
        />
      )}
      {deleteTarget && (
        <DeleteExecutiveModal
          executive={deleteTarget}
          onClose={() => setDeleteTarget(null)}
        />
      )}
      {editStaffTarget && (
        <EditStaffProfileModal
          staff={editStaffTarget}
          onClose={() => setEditStaffTarget(null)}
        />
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#0A2540] text-white rounded-xl shadow-xl px-4 py-3 flex items-center gap-3 max-w-md border border-white/10">
          <span className="text-xs font-medium">{toast.message}</span>
          {toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                dismissToast();
              }}
              className="px-2.5 py-1 rounded-lg bg-[#0B5FFF] hover:bg-[#2573FF] text-xs font-semibold shrink-0 cursor-pointer"
            >
              {toast.undoLabel || 'Undo'}
            </button>
          )}
          <button
            type="button"
            onClick={dismissToast}
            className="text-blue-200 hover:text-white cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
