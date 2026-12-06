import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  BarChart3,
  BellRing,
  BookOpen,
  BrainCircuit,
  Briefcase,
  CalendarClock,
  Car,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Gauge,
  Home,
  LogOut,
  Menu,
  Newspaper,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import type { NavSection, ShowroomUser } from '../types/crm';
import { formatINR } from '../utils/formatters';
import { AICopilotDrawer } from './AICopilotDrawer';
import {
  CustomerFormModal,
  DealFormModal,
  EditStaffProfileModal,
  FollowUpFormModal,
  LeadFormModal,
  ModalShell,
  ServiceVisitFormModal,
  TestDriveFormModal,
} from './Modals';

interface LayoutProps {
  children: React.ReactNode;
}

type QuickModalType = 'lead' | 'testDrive' | 'deal' | 'customer' | 'service' | 'followUp' | null;

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const {
    activeNav,
    setActiveNav,
    closeRecord,
    openRecord,
    currentUser,
    activeRole,
    users,
    leads,
    customers,
    vehicles,
    firebaseUser,
    isVerifiedGoogle,
    switchUserPersona,
    leaveToLogin,
    logoutGoogle,
    clearWorkspaceData,
    toast,
    dismissToast,
    canManageSales,
    canManageTeam,
    canViewAllRecords,
  } = useCRM();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [quickModal, setQuickModal] = useState<QuickModalType>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [editProfileTarget, setEditProfileTarget] = useState<ShowroomUser | null>(null);

  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const newMenuRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchOpen(false);
      if (newMenuRef.current && !newMenuRef.current.contains(target)) setNewMenuOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(target)) setUserMenuOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchOpen(true);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: React.FC<{ className?: string }>;
    visible: boolean;
  }> = [
    { id: 'home', label: 'Home', icon: Home, visible: true },
    { id: 'leads', label: 'Leads', icon: UserPlus, visible: true },
    { id: 'testDrives', label: 'Test Drives', icon: CalendarClock, visible: true },
    { id: 'deals', label: 'Deals', icon: Briefcase, visible: canManageSales },
    { id: 'customers', label: 'Customers', icon: Users, visible: true },
    { id: 'followUps', label: 'Follow-Ups', icon: BellRing, visible: true },
    { id: 'vehicles', label: 'Vehicles', icon: Car, visible: true },
    { id: 'team', label: 'Team & Profiles', icon: UserCog, visible: canManageTeam },
    { id: 'predictive', label: 'ML & Predictive', icon: BrainCircuit, visible: true },
    { id: 'reports', label: 'Reports', icon: BarChart3, visible: true },
    { id: 'news', label: 'Auto News', icon: Newspaper, visible: true },
    { id: 'demoGuide', label: 'Setup Guide', icon: BookOpen, visible: true },
  ];

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { leads: [], customers: [], vehicles: [] };

    const scopedLeads = canViewAllRecords
      ? leads
      : leads.filter((l) => l.ownerId === currentUser.id);

    return {
      leads: scopedLeads
        .filter(
          (l) =>
            `${l.firstName} ${l.lastName}`.toLowerCase().includes(q) ||
            l.phone.includes(q) ||
            l.email.toLowerCase().includes(q)
        )
        .slice(0, 4),
      customers: customers
        .filter(
          (c) =>
            `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
            c.phone.includes(q) ||
            c.city.toLowerCase().includes(q)
        )
        .slice(0, 4),
      vehicles: vehicles
        .filter(
          (v) =>
            v.name.toLowerCase().includes(q) ||
            v.fuelType.toLowerCase().includes(q) ||
            v.bodyType.toLowerCase().includes(q)
        )
        .slice(0, 4),
    };
  }, [canViewAllRecords, currentUser.id, customers, leads, searchQuery, vehicles]);

  const hasSearchHits =
    searchResults.leads.length > 0 ||
    searchResults.customers.length > 0 ||
    searchResults.vehicles.length > 0;

  const handleNavClick = (id: NavSection) => {
    closeRecord();
    setActiveNav(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F4F8FF] text-[#0A2540] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0A2540]/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Dark-Navy Collapsible Left Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen bg-[#0A2540] text-white flex flex-col transition-all duration-200 shrink-0 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[240px]'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/10">
          <button
            type="button"
            onClick={() => handleNavClick('home')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-lg bg-[#0B5FFF] text-white flex items-center justify-center shrink-0">
              <Gauge className="w-5 h-5" />
            </div>
            {!sidebarCollapsed && (
              <span className="font-bold text-base tracking-tight whitespace-nowrap truncate">
                DriveIQ CRM
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-blue-200 hover:text-white"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 py-4 px-2.5 space-y-1 overflow-y-auto">
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#0B5FFF] text-white shadow-xs'
                      : 'text-blue-100/80 hover:text-white hover:bg-white/10'
                  } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
        </nav>

        <div className="p-3 border-t border-white/10">
          {!sidebarCollapsed ? (
            <div className="rounded-xl bg-white/5 p-3 text-xs">
              <div className="text-blue-200 font-medium truncate">{currentUser.name}</div>
              <div className="text-blue-300/80 text-[11px] mt-0.5 truncate">{activeRole}</div>
              {isVerifiedGoogle && firebaseUser?.email && (
                <div className="mt-2 pt-2 border-t border-white/10 flex items-center gap-1.5 text-[11px] text-emerald-300 truncate">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{firebaseUser.email}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="flex justify-center" title={`${currentUser.name} (${activeRole})`}>
              <div className="w-9 h-9 rounded-full bg-[#0B5FFF] text-white text-xs font-bold flex items-center justify-center">
                {currentUser.avatarInitials}
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-blue-100 px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Global Search */}
            <div ref={searchRef} className="relative flex-1 min-w-0">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder="Search leads, customers, vehicles... (Ctrl+K)"
                  className="w-full pl-9 pr-8 py-2 text-sm bg-[#F4F8FF] border border-blue-100 rounded-xl focus:outline-none focus:bg-white focus:border-[#0B5FFF] transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {searchOpen && searchQuery.trim().length > 0 && (
                <div className="absolute left-0 right-0 mt-2 bg-white rounded-xl border border-blue-100 shadow-lg overflow-hidden z-50">
                  {!hasSearchHits ? (
                    <div className="p-4 text-xs text-slate-500 text-center">
                      No matching leads, customers, or vehicles for "{searchQuery}".
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {searchResults.leads.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                            Leads
                          </div>
                          {searchResults.leads.map((l) => (
                            <button
                              key={l.id}
                              type="button"
                              onClick={() => {
                                openRecord('lead', l.id);
                                setSearchOpen(false);
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#E8F1FF]/70 flex items-center justify-between text-xs cursor-pointer"
                            >
                              <span className="font-semibold text-[#0A2540]">
                                {l.firstName} {l.lastName}
                              </span>
                              <span className="text-slate-500 font-mono-num">
                                {l.phone} · {l.status}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.customers.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                            Customers
                          </div>
                          {searchResults.customers.map((c) => (
                            <button
                              key={c.id}
                              type="button"
                              onClick={() => {
                                openRecord('customer', c.id);
                                setSearchOpen(false);
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#E8F1FF]/70 flex items-center justify-between text-xs cursor-pointer"
                            >
                              <span className="font-semibold text-[#0A2540]">
                                {c.firstName} {c.lastName}
                              </span>
                              <span className="text-slate-500 font-mono-num">
                                {c.phone} · {c.city}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      {searchResults.vehicles.length > 0 && (
                        <div className="p-2">
                          <div className="px-2 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                            Vehicles
                          </div>
                          {searchResults.vehicles.map((v) => (
                            <button
                              key={v.id}
                              type="button"
                              onClick={() => {
                                openRecord('vehicle', v.id);
                                setSearchOpen(false);
                              }}
                              className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-[#E8F1FF]/70 flex items-center justify-between text-xs cursor-pointer"
                            >
                              <span className="font-semibold text-[#0A2540]">{v.name}</span>
                              <span className="text-slate-500 font-mono-num">
                                {formatINR(v.exShowroomPrice)} · Stock {v.stock}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5 shrink-0">
            {/* Ask DriveIQ AI Button */}
            <button
              type="button"
              onClick={() => setAiOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#E8F1FF] text-[#0B5FFF] border border-blue-200 hover:bg-[#0B5FFF] hover:text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Ask AI</span>
            </button>

            {/* + New Quick Action */}
            <div ref={newMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setNewMenuOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>New</span>
              </button>

              {newMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl border border-blue-100 shadow-lg py-1.5 z-50">
                  <button
                    type="button"
                    onClick={() => {
                      setNewMenuOpen(false);
                      setQuickModal('lead');
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] flex items-center gap-2.5 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4 text-[#0B5FFF]" />
                    New Lead
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewMenuOpen(false);
                      setQuickModal('testDrive');
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] flex items-center gap-2.5 cursor-pointer"
                  >
                    <CalendarClock className="w-4 h-4 text-[#0B5FFF]" />
                    Schedule Test Drive
                  </button>
                  {canManageSales && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewMenuOpen(false);
                        setQuickModal('deal');
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] flex items-center gap-2.5 cursor-pointer"
                    >
                      <Briefcase className="w-4 h-4 text-[#0B5FFF]" />
                      New Deal
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setNewMenuOpen(false);
                      setQuickModal('customer');
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-[#0B5FFF]" />
                    New Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewMenuOpen(false);
                      setQuickModal('followUp');
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] flex items-center gap-2.5 cursor-pointer"
                  >
                    <BellRing className="w-4 h-4 text-[#0B5FFF]" />
                    Customer Follow-Up
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewMenuOpen(false);
                      setQuickModal('service');
                    }}
                    className="w-full text-left px-3.5 py-2 text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Wrench className="w-4 h-4 text-[#0B5FFF]" />
                    Log Service Visit
                  </button>
                </div>
              )}
            </div>

            {/* Clear Workspace Records */}
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-white text-xs font-medium text-[#0A2540] hover:bg-[#E8F1FF] transition-colors cursor-pointer whitespace-nowrap"
              title="Clear all saved CRM records"
            >
              <Trash2 className="w-3.5 h-3.5 text-[#0B5FFF]" />
              <span>Clear data</span>
            </button>

            {/* User Avatar & Switch User Menu */}
            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((o) => !o)}
                className="inline-flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl border border-blue-100 bg-[#F4F8FF] hover:bg-[#E8F1FF] transition-colors cursor-pointer"
              >
                {firebaseUser?.photoURL ? (
                  <img
                    src={firebaseUser.photoURL}
                    alt={currentUser.name}
                    referrerPolicy="no-referrer"
                    className="w-7 h-7 rounded-full object-cover border border-blue-200"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-full bg-[#0B5FFF] text-white text-xs font-bold flex items-center justify-center">
                    {currentUser.avatarInitials}
                  </div>
                )}
                <div className="hidden md:block text-left">
                  <div className="text-xs font-semibold text-[#0A2540] leading-tight whitespace-nowrap">
                    {currentUser.name}
                  </div>
                  <div className="text-[11px] text-slate-500 leading-tight whitespace-nowrap">
                    {activeRole}
                  </div>
                </div>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl border border-blue-100 shadow-xl p-3 z-50">
                  <div className="px-2 pb-2.5 mb-2 border-b border-slate-100">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#0A2540] truncate">
                        {firebaseUser?.displayName || currentUser.name}
                      </span>
                      {isVerifiedGoogle && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5 shrink-0">
                          <CheckCircle2 className="w-3 h-3" />
                          Google Verified
                        </span>
                      )}
                    </div>
                    {firebaseUser?.email && (
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {firebaseUser.email}
                      </div>
                    )}
                  </div>

                  <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Switch User / Role
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-1 my-1">
                    {users.map((u) => {
                      const selected = u.id === currentUser.id;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            switchUserPersona(u.role, u.id);
                            setUserMenuOpen(false);
                          }}
                          className={`w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-center justify-between cursor-pointer ${
                            selected
                              ? 'bg-[#E8F1FF] text-[#0B5FFF] font-semibold'
                              : 'hover:bg-slate-50 text-[#0A2540]'
                          }`}
                        >
                          <span>{u.name}</span>
                          <span className="text-[11px] text-slate-500">{u.role}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-2 mt-2 border-t border-slate-100 space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setEditProfileTarget(currentUser);
                      }}
                      className="w-full inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#0A2540] bg-[#F4F8FF] hover:bg-[#E8F1FF] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#0B5FFF]" />
                      Change {activeRole} Name
                    </button>
                    {canManageTeam && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          closeRecord();
                          setActiveNav('team');
                        }}
                        className="w-full inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#0B5FFF] bg-[#E8F1FF]/60 hover:bg-[#E8F1FF] cursor-pointer"
                      >
                        <UserCog className="w-3.5 h-3.5" />
                        Manage Team &amp; Role Names
                      </button>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          leaveToLogin();
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        Role Picker
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setUserMenuOpen(false);
                          void logoutGoogle();
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Undo / Notification Toast */}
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

      {/* Quick Modals */}
      {quickModal === 'lead' && <LeadFormModal onClose={() => setQuickModal(null)} />}
      {quickModal === 'testDrive' && <TestDriveFormModal onClose={() => setQuickModal(null)} />}
      {quickModal === 'deal' && <DealFormModal onClose={() => setQuickModal(null)} />}
      {quickModal === 'customer' && <CustomerFormModal onClose={() => setQuickModal(null)} />}
      {quickModal === 'followUp' && <FollowUpFormModal onClose={() => setQuickModal(null)} />}
      {quickModal === 'service' && <ServiceVisitFormModal onClose={() => setQuickModal(null)} />}

      {/* Clear Data Confirmation */}
      {resetConfirmOpen && (
        <ModalShell
          title="Clear All CRM Records"
          subtitle="Remove all leads, customers, test drives, deals, and service visits from this workspace"
          onClose={() => setResetConfirmOpen(false)}
          maxWidth="max-w-md"
        >
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              This will permanently clear all leads, customers, test drives, deals, service visits, and activity logs saved in your browser while keeping your vehicle catalog and team roster.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 rounded-lg border border-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  clearWorkspaceData();
                  setResetConfirmOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Clear All Records
              </button>
            </div>
          </div>
        </ModalShell>
      )}

      <AICopilotDrawer open={aiOpen} onClose={() => setAiOpen(false)} />
      {editProfileTarget && (
        <EditStaffProfileModal
          staff={editProfileTarget}
          onClose={() => setEditProfileTarget(null)}
        />
      )}
    </div>
  );
};
