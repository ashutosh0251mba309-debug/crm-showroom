import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BellRing,
  BrainCircuit,
  Briefcase,
  CalendarClock,
  Clock,
  Filter,
  IndianRupee,
  Newspaper,
  Plus,
  TrendingUp,
  UserCog,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCRM } from '../context/CRMContext';
import {
  formatCompactINR,
  formatDate,
  formatINR,
  isSameLocalDay,
} from '../utils/formatters';
import { DealFormModal, LeadFormModal, TestDriveFormModal } from './Modals';

type DateRangeFilter = '6m' | '90d' | '30d' | 'month';

const BLUE_DONUT_PALETTE = [
  '#0B5FFF',
  '#0A2540',
  '#3B82F6',
  '#60A5FA',
  '#1D4ED8',
  '#93C5FD',
];

export const HomeDashboard: React.FC = () => {
  const {
    currentUser,
    activeRole,
    canViewAllRecords,
    canManageSales,
    canManageTeam,
    users,
    vehicles,
    leads,
    deals,
    testDrives,
    visibleFollowUps,
    recentRecords,
    openRecord,
    openReport,
    setActiveNav,
    getUserName,
    getVehicleName,
  } = useCRM();

  const pendingCustomerFollowUps = useMemo(
    () => visibleFollowUps.filter((f) => f.status === 'Pending').length,
    [visibleFollowUps]
  );

  const [dateRange, setDateRange] = useState<DateRangeFilter>('6m');
  const [execFilter, setExecFilter] = useState<string>(
    canViewAllRecords ? 'all' : currentUser.id
  );
  const [modelFilter, setModelFilter] = useState<string>('all');
  const [modal, setModal] = useState<'lead' | 'deal' | 'testDrive' | null>(null);

  const executives = users.filter((u) => u.role === 'Sales Executive');

  const isWithinRange = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return true;
    const now = new Date();
    if (dateRange === 'month') {
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }
    const daysMap: Record<Exclude<DateRangeFilter, 'month'>, number> = {
      '30d': 30,
      '90d': 90,
      '6m': 185,
    };
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - daysMap[dateRange]);
    return d >= cutoff;
  };

  const effectiveExecId = canViewAllRecords ? execFilter : currentUser.id;

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (!isWithinRange(l.createdAt)) return false;
      if (effectiveExecId !== 'all' && l.ownerId !== effectiveExecId) return false;
      if (modelFilter !== 'all' && l.interestedModelId !== modelFilter) return false;
      return true;
    });
  }, [leads, dateRange, effectiveExecId, modelFilter]);

  const filteredTestDrives = useMemo(() => {
    return testDrives.filter((td) => {
      if (!isWithinRange(td.scheduledAt)) return false;
      if (effectiveExecId !== 'all' && td.ownerId !== effectiveExecId) return false;
      if (modelFilter !== 'all' && td.vehicleId !== modelFilter) return false;
      return true;
    });
  }, [testDrives, dateRange, effectiveExecId, modelFilter]);

  const filteredDeals = useMemo(() => {
    return deals.filter((d) => {
      if (!isWithinRange(d.createdAt)) return false;
      if (effectiveExecId !== 'all' && d.ownerId !== effectiveExecId) return false;
      if (modelFilter !== 'all' && d.vehicleId !== modelFilter) return false;
      return true;
    });
  }, [deals, dateRange, effectiveExecId, modelFilter]);

  // KPI Metrics
  const kpis = useMemo(() => {
    const openDeals = filteredDeals.filter(
      (d) => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost'
    );
    const openPipelineValue = openDeals.reduce((sum, d) => sum + d.finalValue, 0);

    const now = new Date();
    const newLeadsThisMonth = leads.filter((l) => {
      const d = new Date(l.createdAt);
      const matchesMonth = d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
      const matchesExec = effectiveExecId === 'all' || l.ownerId === effectiveExecId;
      const matchesModel = modelFilter === 'all' || l.interestedModelId === modelFilter;
      return matchesMonth && matchesExec && matchesModel;
    }).length;

    const completedTDs = filteredTestDrives.filter((td) => td.status === 'Completed').length;
    const bookedOrWonDeals = filteredDeals.filter(
      (d) => d.stage === 'Booking' || d.stage === 'Closed Won'
    ).length;
    const tdToBookingPct =
      completedTDs > 0 ? Math.min(100, Math.round((bookedOrWonDeals / completedTDs) * 100)) : 0;

    const wonDeals = filteredDeals.filter((d) => d.stage === 'Closed Won').length;
    const leadToSalePct =
      filteredLeads.length > 0 ? Math.round((wonDeals / filteredLeads.length) * 100) : 0;

    return {
      openPipelineValue,
      openCount: openDeals.length,
      newLeadsThisMonth,
      tdToBookingPct,
      leadToSalePct,
    };
  }, [effectiveExecId, filteredDeals, filteredLeads, filteredTestDrives, leads, modelFilter]);

  // Charts Data
  const sourceChartData = useMemo(() => {
    const counts: Record<string, number> = {};
    filteredLeads.forEach((l) => {
      counts[l.source] = (counts[l.source] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredLeads]);

  const funnelChartData = useMemo(() => {
    const leadCount = filteredLeads.length;
    const tdCount = filteredTestDrives.length;
    const quotationCount = filteredDeals.length;
    const bookingCount = filteredDeals.filter(
      (d) => d.stage === 'Booking' || d.stage === 'Closed Won'
    ).length;
    const deliveredCount = filteredDeals.filter((d) => d.stage === 'Closed Won').length;

    return [
      { stage: 'Lead', count: leadCount },
      { stage: 'Test Drive', count: tdCount },
      { stage: 'Quotation', count: quotationCount },
      { stage: 'Booking', count: bookingCount },
      { stage: 'Delivered', count: deliveredCount },
    ];
  }, [filteredDeals, filteredLeads.length, filteredTestDrives.length]);

  const modelBookingsData = useMemo(() => {
    return vehicles.map((v) => {
      const bookings = filteredDeals.filter(
        (d) =>
          d.vehicleId === v.id &&
          (d.stage === 'Booking' || d.stage === 'Closed Won')
      ).length;
      const openQuotes = filteredDeals.filter(
        (d) =>
          d.vehicleId === v.id &&
          d.stage !== 'Booking' &&
          d.stage !== 'Closed Won' &&
          d.stage !== 'Closed Lost'
      ).length;
      return {
        model: v.name.replace('Nova ', ''),
        bookings,
        pipeline: openQuotes,
      };
    });
  }, [filteredDeals, vehicles]);

  // Cards Lists
  const myLeadsList = useMemo(() => {
    const base = canViewAllRecords
      ? filteredLeads
      : filteredLeads.filter((l) => l.ownerId === currentUser.id);
    return base.slice(0, 5);
  }, [canViewAllRecords, currentUser.id, filteredLeads]);

  const myDealsList = useMemo(() => {
    const base = canViewAllRecords
      ? filteredDeals
      : filteredDeals.filter((d) => d.ownerId === currentUser.id);
    return base.filter((d) => d.stage !== 'Closed Lost').slice(0, 5);
  }, [canViewAllRecords, currentUser.id, filteredDeals]);

  const todaysTestDrives = useMemo(() => {
    const base = canViewAllRecords
      ? testDrives
      : testDrives.filter((td) => td.ownerId === currentUser.id);
    return base.filter((td) => isSameLocalDay(td.scheduledAt));
  }, [canViewAllRecords, currentUser.id, testDrives]);

  return (
    <div className="space-y-6">
      {/* Header + Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">
            Welcome back, {currentUser.name}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {activeRole} Workspace · Real-time showroom pipeline and conversion analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 bg-white p-2 rounded-xl border border-blue-100 shadow-xs">
          <div className="flex items-center gap-1.5 px-2 text-xs font-medium text-slate-500">
            <Filter className="w-3.5 h-3.5 text-[#0B5FFF]" />
            <span>Filters</span>
          </div>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as DateRangeFilter)}
            className="text-xs font-medium text-[#0A2540] bg-[#F4F8FF] border border-blue-100 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0B5FFF]"
            aria-label="Date range filter"
          >
            <option value="6m">Last 6 Months</option>
            <option value="90d">Last 90 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="month">This Month</option>
          </select>

          <select
            value={effectiveExecId}
            disabled={!canViewAllRecords}
            onChange={(e) => setExecFilter(e.target.value)}
            className="text-xs font-medium text-[#0A2540] bg-[#F4F8FF] border border-blue-100 rounded-lg px-2.5 py-1.5 disabled:opacity-60 focus:outline-none focus:border-[#0B5FFF]"
            aria-label="Executive filter"
          >
            {canViewAllRecords && <option value="all">All Executives</option>}
            {executives.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name}
              </option>
            ))}
          </select>

          <select
            value={modelFilter}
            onChange={(e) => setModelFilter(e.target.value)}
            className="text-xs font-medium text-[#0A2540] bg-[#F4F8FF] border border-blue-100 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0B5FFF]"
            aria-label="Model filter"
          >
            <option value="all">All Models</option>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>

          {(dateRange !== '6m' || modelFilter !== 'all' || (canViewAllRecords && execFilter !== 'all')) && (
            <button
              type="button"
              onClick={() => {
                setDateRange('6m');
                setModelFilter('all');
                if (canViewAllRecords) setExecFilter('all');
              }}
              className="text-xs font-semibold text-[#0B5FFF] hover:underline px-2 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Quick Actions Strip */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setModal('lead')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Lead
          </button>
          <button
            type="button"
            onClick={() => setModal('testDrive')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-blue-200/70 cursor-pointer"
          >
            <CalendarClock className="w-3.5 h-3.5" />
            Schedule Test Drive
          </button>
          {canManageSales && (
            <button
              type="button"
              onClick={() => setModal('deal')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F8FF] border border-blue-200 text-[#0A2540] text-xs font-semibold hover:bg-[#E8F1FF] cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5 text-[#0B5FFF]" />
              New Deal
            </button>
          )}
          {canManageTeam && (
            <button
              type="button"
              onClick={() => setActiveNav('team')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F8FF] border border-blue-200 text-[#0A2540] text-xs font-semibold hover:bg-[#E8F1FF] cursor-pointer"
            >
              <UserCog className="w-3.5 h-3.5 text-[#0B5FFF]" />
              Manage Executives
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveNav('customers')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F8FF] border border-blue-200 text-[#0A2540] text-xs font-semibold hover:bg-[#E8F1FF] cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Customer Dashboard
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('followUps')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F8FF] border border-blue-200 text-[#0A2540] text-xs font-semibold hover:bg-[#E8F1FF] cursor-pointer"
          >
            <BellRing className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Follow-Ups ({pendingCustomerFollowUps})
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('predictive')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F8FF] border border-blue-200 text-[#0A2540] text-xs font-semibold hover:bg-[#E8F1FF] cursor-pointer"
          >
            <BrainCircuit className="w-3.5 h-3.5 text-[#0B5FFF]" />
            ML Sales Forecast
          </button>
          <button
            type="button"
            onClick={() => setActiveNav('news')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F8FF] border border-blue-200 text-[#0A2540] text-xs font-semibold hover:bg-[#E8F1FF] cursor-pointer"
          >
            <Newspaper className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Auto News &amp; Launches
          </button>
        </div>
        <div className="text-xs text-slate-500">
          Tip: Click any record name to view its full timeline, or press{' '}
          <span className="font-mono-num font-semibold text-[#0A2540]">Ctrl+K</span> to search
        </div>
      </div>

      {/* 4 KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Open Pipeline Value</span>
            <IndianRupee className="w-4 h-4 text-[#0B5FFF]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0A2540] font-mono-num">
            {formatINR(kpis.openPipelineValue)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Across {kpis.openCount} active showroom deal(s)
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>New Leads This Month</span>
            <UserPlus className="w-4 h-4 text-[#0B5FFF]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0A2540] font-mono-num">
            {kpis.newLeadsThisMonth}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Total in range: {filteredLeads.length} lead(s)
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Test-Drive-to-Booking %</span>
            <CalendarClock className="w-4 h-4 text-[#0B5FFF]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0B5FFF] font-mono-num">
            {kpis.tdToBookingPct}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Completed test drives converting to bookings
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Lead-to-Sale %</span>
            <TrendingUp className="w-4 h-4 text-[#0B5FFF]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0A2540] font-mono-num">
            {kpis.leadToSalePct}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Closed Won deliveries vs total leads
          </div>
        </div>
      </div>

      {/* 3 Charts with View Report Links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Donut: Leads by Source */}
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0A2540]">Leads by Source</h2>
              <p className="text-xs text-slate-500">Channel attribution share</p>
            </div>
            <button
              type="button"
              onClick={() => openReport('sources')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5FFF] hover:underline cursor-pointer whitespace-nowrap"
            >
              View Report
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {sourceChartData.length === 0 ? (
            <div className="flex-1 min-h-[224px] flex items-center justify-center text-center text-xs text-slate-400 px-4">
              No leads recorded yet. Add a lead or import a CSV to see source attribution.
            </div>
          ) : (
            <>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sourceChartData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={80}
                      paddingAngle={2}
                    >
                      {sourceChartData.map((_, idx) => (
                        <Cell
                          key={idx}
                          fill={BLUE_DONUT_PALETTE[idx % BLUE_DONUT_PALETTE.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '10px',
                        border: '1px solid #DBEAFE',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-2 text-xs">
                {sourceChartData.map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-600 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{
                          backgroundColor:
                            BLUE_DONUT_PALETTE[idx % BLUE_DONUT_PALETTE.length],
                        }}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-mono-num font-semibold text-[#0A2540]">
                      {item.value}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Bar: Funnel */}
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0A2540]">Showroom Sales Funnel</h2>
              <p className="text-xs text-slate-500">Lead to Delivered progression</p>
            </div>
            <button
              type="button"
              onClick={() => openReport('funnel')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5FFF] hover:underline cursor-pointer whitespace-nowrap"
            >
              View Report
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={funnelChartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #DBEAFE',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" name="Records" fill="#0B5FFF" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar: Model-wise Bookings */}
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0A2540]">Model-wise Bookings</h2>
              <p className="text-xs text-slate-500">Bookings &amp; open quotations</p>
            </div>
            <button
              type="button"
              onClick={() => openReport('models')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5FFF] hover:underline cursor-pointer whitespace-nowrap"
            >
              View Report
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelBookingsData} margin={{ top: 8, right: 8, left: -18, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" vertical={false} />
                <XAxis
                  dataKey="model"
                  tick={{ fontSize: 10, fill: '#475569' }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #DBEAFE',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="bookings" name="Bookings / Won" fill="#0A2540" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pipeline" name="Open Quotes" fill="#60A5FA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 4 Lightning Home Cards, each with a New button */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Card 1: My Leads */}
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#0B5FFF]" />
              <h2 className="text-sm font-semibold text-[#0A2540]">
                {canViewAllRecords ? 'Priority Leads' : 'My Leads'}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveNav('leads')}
                className="text-xs font-medium text-slate-500 hover:text-[#0B5FFF] cursor-pointer"
              >
                View All
              </button>
              <button
                type="button"
                onClick={() => setModal('lead')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                New
              </button>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {myLeadsList.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No leads match the current filters.
              </div>
            ) : (
              myLeadsList.map((lead) => (
                <button
                  key={lead.id}
                  type="button"
                  onClick={() => openRecord('lead', lead.id)}
                  className="w-full text-left px-5 py-3 hover:bg-[#F4F8FF] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0A2540] truncate">
                      {lead.firstName} {lead.lastName}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {getVehicleName(lead.interestedModelId)} · {lead.source} · {getUserName(lead.ownerId)}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold shrink-0 ${
                      lead.status === 'Qualified'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : lead.status === 'Lost'
                          ? 'bg-red-50 text-red-700 border border-red-200'
                          : 'bg-[#E8F1FF] text-[#0B5FFF]'
                    }`}
                  >
                    {lead.status}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Card 2: My Deals */}
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#0B5FFF]" />
              <h2 className="text-sm font-semibold text-[#0A2540]">
                {canViewAllRecords ? 'Active Showroom Deals' : 'My Deals'}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {canManageSales && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveNav('deals')}
                    className="text-xs font-medium text-slate-500 hover:text-[#0B5FFF] cursor-pointer"
                  >
                    View All
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal('deal')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    New
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {myDealsList.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No deals match the current filters.
              </div>
            ) : (
              myDealsList.map((deal) => (
                <button
                  key={deal.id}
                  type="button"
                  onClick={() => openRecord('deal', deal.id)}
                  className="w-full text-left px-5 py-3 hover:bg-[#F4F8FF] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0A2540] truncate">
                      {deal.dealName}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {deal.stage} · {getUserName(deal.ownerId)}
                      {deal.discountStatus === 'Pending Approval' && ' · Discount Approval Needed'}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-[#0A2540] font-mono-num">
                      {formatCompactINR(deal.finalValue)}
                    </div>
                    {deal.discountStatus === 'Pending Approval' && (
                      <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">
                        Pending Approval
                      </span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Card 3: Today's Test Drives */}
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#0B5FFF]" />
              <h2 className="text-sm font-semibold text-[#0A2540]">Today&apos;s Test Drives</h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveNav('testDrives')}
                className="text-xs font-medium text-slate-500 hover:text-[#0B5FFF] cursor-pointer"
              >
                Schedule
              </button>
              <button
                type="button"
                onClick={() => setModal('testDrive')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                New
              </button>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {todaysTestDrives.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No test drives scheduled for today. Click + New to book a slot.
              </div>
            ) : (
              todaysTestDrives.map((td) => (
                <button
                  key={td.id}
                  type="button"
                  onClick={() => openRecord('testDrive', td.id)}
                  className="w-full text-left px-5 py-3 hover:bg-[#F4F8FF] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0A2540] truncate">
                      {td.prospectName}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {getVehicleName(td.vehicleId)} · {td.route}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-semibold text-[#0B5FFF] font-mono-num">
                      {new Date(td.scheduledAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                    <div className="text-[11px] text-slate-500">{td.status}</div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Card 4: Recent Records */}
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#0B5FFF]" />
              <h2 className="text-sm font-semibold text-[#0A2540]">Recent Records</h2>
            </div>
            <button
              type="button"
              onClick={() => setModal('lead')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {recentRecords.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Open any lead, deal, customer, or vehicle to track recent history.
              </div>
            ) : (
              recentRecords.slice(0, 5).map((rec) => (
                <button
                  key={`${rec.recordType}_${rec.recordId}`}
                  type="button"
                  onClick={() => openRecord(rec.recordType, rec.recordId)}
                  className="w-full text-left px-5 py-3 hover:bg-[#F4F8FF] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#0A2540] truncate">
                      {rec.title}
                    </div>
                    <div className="text-xs text-slate-500 truncate">{rec.subtitle}</div>
                  </div>
                  <span className="text-[11px] text-slate-400 shrink-0 font-mono-num">
                    {formatDate(rec.viewedAt)}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {modal === 'lead' && <LeadFormModal onClose={() => setModal(null)} />}
      {modal === 'deal' && <DealFormModal onClose={() => setModal(null)} />}
      {modal === 'testDrive' && <TestDriveFormModal onClose={() => setModal(null)} />}
    </div>
  );
};
