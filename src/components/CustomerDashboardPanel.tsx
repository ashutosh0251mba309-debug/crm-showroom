import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Award,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Clock,
  Filter,
  IndianRupee,
  Plus,
  ShieldCheck,
  Star,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import {
  Area,
  AreaChart,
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
import type { CustomerFollowUp, FollowUpType } from '../types/crm';
import {
  computeCustomerAnalytics,
  type CustomerProfileAnalytics,
  type CustomerRatingTier,
} from '../utils/customerAnalytics';
import {
  formatCompactINR,
  formatDate,
  formatDisplayPhone,
  formatINR,
} from '../utils/formatters';
import { CompleteFollowUpModal, CustomerFormModal, FollowUpFormModal } from './Modals';

interface CustomerDashboardPanelProps {
  onOpenTab: (tab: 'customers' | 'followups' | 'ratings' | 'service') => void;
}

type TimeRange = 'all' | '6m' | '90d' | '30d';

const TIER_COLORS: Record<CustomerRatingTier, string> = {
  Platinum: '#0A2540',
  Gold: '#0B5FFF',
  Silver: '#3B82F6',
  Developing: '#93C5FD',
};

function getDueMeta(dueDateIso: string, status: CustomerFollowUp['status']) {
  if (status === 'Completed') {
    return { label: 'Completed', tone: 'completed' as const, diffDays: 999 };
  }
  if (status === 'Skipped') {
    return { label: 'Skipped', tone: 'muted' as const, diffDays: 999 };
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  const dueStr = dueDateIso.slice(0, 10);
  const todayMs = new Date(`${todayStr}T00:00:00`).getTime();
  const dueMs = new Date(`${dueStr}T00:00:00`).getTime();
  const diffDays = Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return {
      label: `Overdue ${Math.abs(diffDays)}d`,
      tone: 'overdue' as const,
      diffDays,
    };
  }
  if (diffDays === 0) {
    return { label: 'Due Today', tone: 'today' as const, diffDays };
  }
  return { label: `In ${diffDays}d`, tone: 'upcoming' as const, diffDays };
}

export const CustomerDashboardPanel: React.FC<CustomerDashboardPanelProps> = ({
  onOpenTab,
}) => {
  const {
    customers,
    deals,
    serviceVisits,
    testDrives,
    feedbacks,
    vehicles,
    users,
    visibleFollowUps,
    canViewAllRecords,
    openRecord,
    snoozeFollowUp,
    getUserName,
    getVehicleName,
  } = useCRM();

  const [timeRange, setTimeRange] = useState<TimeRange>('all');
  const [cityFilter, setCityFilter] = useState<string>('all');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');

  const [newCustomerOpen, setNewCustomerOpen] = useState(false);
  const [followUpModal, setFollowUpModal] = useState<{
    customerId?: string;
    defaultType?: FollowUpType;
  } | null>(null);
  const [completeTarget, setCompleteTarget] = useState<CustomerFollowUp | null>(null);

  const cities = useMemo(
    () => Array.from(new Set(customers.map((c) => c.city).filter(Boolean))).sort(),
    [customers]
  );

  const scopedCustomers = useMemo(() => {
    const now = Date.now();
    const daysLimit =
      timeRange === '30d' ? 30 : timeRange === '90d' ? 90 : timeRange === '6m' ? 185 : null;
    return customers.filter((c) => {
      if (cityFilter !== 'all' && c.city !== cityFilter) return false;
      if (ownerFilter !== 'all' && c.ownerId !== ownerFilter) return false;
      if (daysLimit !== null) {
        const dt = new Date(c.customerSince).getTime();
        if (!Number.isNaN(dt) && now - dt > daysLimit * 24 * 60 * 60 * 1000) return false;
      }
      return true;
    });
  }, [cityFilter, customers, ownerFilter, timeRange]);

  const scopedCustomerIds = useMemo(
    () => new Set(scopedCustomers.map((c) => c.id)),
    [scopedCustomers]
  );

  const analyticsList = useMemo<CustomerProfileAnalytics[]>(() => {
    return scopedCustomers.map((c) =>
      computeCustomerAnalytics(c, deals, serviceVisits, testDrives, feedbacks, vehicles)
    );
  }, [deals, feedbacks, scopedCustomers, serviceVisits, testDrives, vehicles]);

  const scopedServices = useMemo(() => {
    return serviceVisits.filter((sv) => scopedCustomerIds.has(sv.customerId));
  }, [scopedCustomerIds, serviceVisits]);

  const scopedFollowUps = useMemo(() => {
    return visibleFollowUps.filter((f) => {
      if (cityFilter !== 'all' || ownerFilter !== 'all' || timeRange !== 'all') {
        if (!scopedCustomerIds.has(f.customerId)) return false;
      }
      return true;
    });
  }, [cityFilter, ownerFilter, scopedCustomerIds, timeRange, visibleFollowUps]);

  const metrics = useMemo(() => {
    const totalCustomers = scopedCustomers.length;
    const kycVerifiedCount = scopedCustomers.filter((c) => c.kycVerified).length;
    const kycPct = totalCustomers > 0 ? Math.round((kycVerifiedCount / totalCustomers) * 100) : 0;

    const totalClv = analyticsList.reduce((sum, a) => sum + a.totalClv, 0);
    const avgScore =
      analyticsList.length > 0
        ? Math.round(analyticsList.reduce((sum, a) => sum + a.overallScore, 0) / analyticsList.length)
        : 0;

    const ratedServices = scopedServices.filter((s) => typeof s.csatRating === 'number');
    const avgCsat =
      ratedServices.length > 0
        ? (
            ratedServices.reduce((s, v) => s + (v.csatRating ?? 0), 0) / ratedServices.length
          ).toFixed(1)
        : '—';
    const serviceRevenue = scopedServices.reduce((s, v) => s + v.cost, 0);

    const pendingFollowUps = scopedFollowUps.filter((f) => f.status === 'Pending');
    const overdueCount = pendingFollowUps.filter(
      (f) => getDueMeta(f.dueDate, f.status).tone === 'overdue'
    ).length;
    const dueTodayCount = pendingFollowUps.filter(
      (f) => getDueMeta(f.dueDate, f.status).tone === 'today'
    ).length;
    const completedFollowUpsCount = scopedFollowUps.filter((f) => f.status === 'Completed').length;

    return {
      totalCustomers,
      kycVerifiedCount,
      kycPct,
      totalClv,
      avgScore,
      serviceCount: scopedServices.length,
      serviceRevenue,
      avgCsat,
      pendingCount: pendingFollowUps.length,
      overdueCount,
      dueTodayCount,
      completedFollowUpsCount,
    };
  }, [analyticsList, scopedCustomers, scopedFollowUps, scopedServices]);

  // Chart 1: 6-Month Customer Acquisition & Service Activity
  const monthlyActivityData = useMemo(() => {
    const months: Array<{ key: string; label: string; customers: number; serviceVisits: number }> = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-IN', { month: 'short' });
      months.push({ key, label, customers: 0, serviceVisits: 0 });
    }
    const map = new Map(months.map((m) => [m.key, m]));
    scopedCustomers.forEach((c) => {
      const key = c.customerSince.slice(0, 7);
      const slot = map.get(key);
      if (slot) slot.customers += 1;
    });
    scopedServices.forEach((s) => {
      const key = s.visitDate.slice(0, 7);
      const slot = map.get(key);
      if (slot) slot.serviceVisits += 1;
    });
    return months;
  }, [scopedCustomers, scopedServices]);

  // Chart 2: Ownership by Model
  const ownershipByModel = useMemo(() => {
    return vehicles.map((v) => {
      const owners = scopedCustomers.filter((c) => c.ownedVehicleIds.includes(v.id)).length;
      const services = scopedServices.filter((s) => s.vehicleId === v.id).length;
      return {
        model: v.name.replace('Nova ', ''),
        owners,
        services,
      };
    });
  }, [scopedCustomers, scopedServices, vehicles]);

  // Chart 3: Loyalty Tier Mix
  const tierMixData = useMemo(() => {
    const tiers: CustomerRatingTier[] = ['Platinum', 'Gold', 'Silver', 'Developing'];
    return tiers
      .map((tier) => ({
        name: tier,
        value: analyticsList.filter((a) => a.tier === tier).length,
      }))
      .filter((t) => t.value > 0);
  }, [analyticsList]);

  // Priority Follow-Up Queue (Overdue + Today + Upcoming)
  const priorityFollowUps = useMemo(() => {
    return scopedFollowUps
      .filter((f) => f.status === 'Pending')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6);
  }, [scopedFollowUps]);

  // Retention, Churn & Upgrade Attention Queue
  const attentionQueue = useMemo(() => {
    const pendingByCustomer = new Set(
      scopedFollowUps.filter((f) => f.status === 'Pending').map((f) => f.customerId)
    );
    return analyticsList
      .map((a) => {
        const cust = scopedCustomers.find((c) => c.id === a.customerId);
        let reason = '';
        let suggestedType: FollowUpType = 'Post-Delivery Check-in';
        let priorityScore = 0;

        if (a.churnRisk === 'High') {
          reason = 'High churn risk · Needs retention call';
          suggestedType = 'Feedback & CSAT';
          priorityScore = 4;
        } else if (a.upgradeReadiness === 'Upgrade Window Open') {
          reason = 'Upgrade window open · Ready for exchange pitch';
          suggestedType = 'Exchange / Upgrade Pitch';
          priorityScore = 3;
        } else if (!cust?.kycVerified) {
          reason = 'KYC verification pending';
          suggestedType = 'Payment / Document Follow-Up';
          priorityScore = 2;
        } else if (!pendingByCustomer.has(a.customerId)) {
          reason = 'No upcoming follow-up scheduled';
          suggestedType = 'Service Reminder';
          priorityScore = 1;
        }

        return {
          analytics: a,
          reason,
          suggestedType,
          priorityScore,
          hasScheduledFollowUp: pendingByCustomer.has(a.customerId),
        };
      })
      .filter((item) => item.priorityScore > 0)
      .sort((a, b) => b.priorityScore - a.priorityScore || b.analytics.totalClv - a.analytics.totalClv)
      .slice(0, 6);
  }, [analyticsList, scopedCustomers, scopedFollowUps]);

  return (
    <div className="space-y-5">
      {/* Filter & Quick Actions Bar */}
      <div className="bg-white rounded-2xl border border-blue-100 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-2 text-xs font-medium text-slate-500">
            <Filter className="w-3.5 h-3.5 text-[#0B5FFF]" />
            <span>Segment</span>
          </div>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as TimeRange)}
            className="text-xs font-medium text-[#0A2540] bg-[#F4F8FF] border border-blue-100 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0B5FFF]"
            aria-label="Customer timeframe filter"
          >
            <option value="all">All Time Customers</option>
            <option value="6m">Joined Last 6 Months</option>
            <option value="90d">Joined Last 90 Days</option>
            <option value="30d">Joined Last 30 Days</option>
          </select>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="text-xs font-medium text-[#0A2540] bg-[#F4F8FF] border border-blue-100 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0B5FFF]"
            aria-label="Customer city filter"
          >
            <option value="all">All Cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>

          {canViewAllRecords && (
            <select
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="text-xs font-medium text-[#0A2540] bg-[#F4F8FF] border border-blue-100 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-[#0B5FFF]"
              aria-label="Customer owner filter"
            >
              <option value="all">All Relationship Owners</option>
              {users
                .filter((u) => u.role === 'Sales Executive' || u.role === 'Showroom Manager' || u.role === 'Customer Relations')
                .map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setFollowUpModal({})}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer whitespace-nowrap shrink-0"
          >
            <BellRing className="w-3.5 h-3.5" />
            Schedule Follow-Up
          </button>
          <button
            type="button"
            onClick={() => setNewCustomerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Add Customer
          </button>
        </div>
      </div>

      {/* 4 Customer KPI Tiles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-blue-100 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Customer Base</span>
            <Users className="w-4 h-4 text-[#0B5FFF]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0A2540] font-mono-num">
            {metrics.totalCustomers}
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>
              <span className="font-mono-num font-semibold text-[#0A2540]">
                {metrics.kycVerifiedCount}
              </span>{' '}
              KYC verified ({metrics.kycPct}%)
            </span>
            <button
              type="button"
              onClick={() => onOpenTab('customers')}
              className="text-[#0B5FFF] font-semibold hover:underline cursor-pointer"
            >
              Directory →
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-blue-100 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Customer Lifetime Value</span>
            <IndianRupee className="w-4 h-4 text-[#0B5FFF]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0B5FFF] font-mono-num">
            {formatINR(metrics.totalClv)}
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>Avg rating {metrics.avgScore}/100</span>
            <button
              type="button"
              onClick={() => onOpenTab('ratings')}
              className="text-[#0B5FFF] font-semibold hover:underline cursor-pointer"
            >
              CLV Ratings →
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-blue-100 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>After-Sales &amp; CSAT</span>
            <Wrench className="w-4 h-4 text-[#0B5FFF]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0A2540] font-mono-num">
            {formatCompactINR(metrics.serviceRevenue)}
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>
              {metrics.serviceCount} visit(s) · Avg CSAT{' '}
              <span className="font-mono-num font-semibold text-[#0A2540]">
                {metrics.avgCsat}
              </span>
              /5
            </span>
            <button
              type="button"
              onClick={() => onOpenTab('service')}
              className="text-[#0B5FFF] font-semibold hover:underline cursor-pointer"
            >
              Service →
            </button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-blue-100 p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Follow-Up Queue</span>
            <CalendarClock className="w-4 h-4 text-[#0B5FFF]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#0A2540] font-mono-num">
            {metrics.pendingCount}
            <span className="text-xs font-medium text-slate-500 ml-1.5">pending</span>
          </div>
          <div className="mt-1 text-xs text-slate-500 flex items-center justify-between">
            <span>
              <span className={metrics.overdueCount > 0 ? 'text-red-600 font-semibold font-mono-num' : 'font-mono-num'}>
                {metrics.overdueCount} overdue
              </span>{' '}
              · {metrics.dueTodayCount} today · {metrics.completedFollowUpsCount} done
            </span>
            <button
              type="button"
              onClick={() => onOpenTab('followups')}
              className="text-[#0B5FFF] font-semibold hover:underline cursor-pointer"
            >
              Queue →
            </button>
          </div>
        </div>
      </div>

      {/* 3 Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Area: Customer Growth & Service Trend */}
        <div className="bg-white rounded-2xl border border-blue-100 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0A2540]">
                Customer &amp; Service Trend
              </h2>
              <p className="text-xs text-slate-500">Last 6 months touchpoints</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenTab('service')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5FFF] hover:underline cursor-pointer whitespace-nowrap"
            >
              Service Log
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-56 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyActivityData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #DBEAFE',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="customers"
                  name="New Customers"
                  stroke="#0A2540"
                  fill="#0A2540"
                  fillOpacity={0.12}
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="serviceVisits"
                  name="Service Visits"
                  stroke="#0B5FFF"
                  fill="#0B5FFF"
                  fillOpacity={0.16}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar: Owned Vehicles & Service Demand by Model */}
        <div className="bg-white rounded-2xl border border-blue-100 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0A2540]">
                Fleet Ownership by Model
              </h2>
              <p className="text-xs text-slate-500">Customer cars &amp; service volume</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenTab('customers')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5FFF] hover:underline cursor-pointer whitespace-nowrap"
            >
              Directory
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-56 w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ownershipByModel} margin={{ top: 8, right: 8, left: -18, bottom: 16 }}>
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
                <Bar dataKey="owners" name="Customer Owners" fill="#0B5FFF" radius={[4, 4, 0, 0]} />
                <Bar dataKey="services" name="Service Visits" fill="#93C5FD" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Donut: Loyalty Tier Mix */}
        <div className="bg-white rounded-2xl border border-blue-100 p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0A2540]">Customer Loyalty Tiers</h2>
              <p className="text-xs text-slate-500">CLV &amp; buying-pattern ratings</p>
            </div>
            <button
              type="button"
              onClick={() => onOpenTab('ratings')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B5FFF] hover:underline cursor-pointer whitespace-nowrap"
            >
              View Ratings
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {tierMixData.length === 0 ? (
            <div className="flex-1 min-h-[224px] flex flex-col items-center justify-center text-center px-4 gap-2">
              <Award className="w-6 h-6 text-[#0B5FFF]/60" />
              <p className="text-xs text-slate-400">
                Add customers to compute Platinum, Gold, Silver, and Developing loyalty tiers.
              </p>
            </div>
          ) : (
            <>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={tierMixData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={68}
                      paddingAngle={2}
                    >
                      {tierMixData.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={TIER_COLORS[entry.name as CustomerRatingTier]}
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
                {tierMixData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-600">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{
                          backgroundColor: TIER_COLORS[item.name as CustomerRatingTier],
                        }}
                      />
                      <span>{item.name}</span>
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
      </div>

      {/* 2-Column Operational Split: Follow-Up Queue & Retention Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Customer Follow-Up Queue */}
        <div className="bg-white rounded-2xl border border-blue-100 overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#0A2540]">
                Priority Customer Follow-Ups
              </h2>
              <p className="text-xs text-slate-500">
                Overdue, due today, and upcoming customer touchpoints
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenTab('followups')}
                className="text-xs font-medium text-slate-500 hover:text-[#0B5FFF] cursor-pointer whitespace-nowrap"
              >
                Open All
              </button>
              <button
                type="button"
                onClick={() => setFollowUpModal({})}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                New
              </button>
            </div>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {priorityFollowUps.length === 0 ? (
              <div className="p-8 text-center space-y-2.5">
                <Clock className="w-6 h-6 text-[#0B5FFF]/60 mx-auto" />
                <div className="text-xs font-semibold text-[#0A2540]">
                  No pending customer follow-ups
                </div>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Schedule post-delivery check-ins, service reminders, or exchange pitches to stay connected with every buyer.
                </p>
                <button
                  type="button"
                  onClick={() => setFollowUpModal({})}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Schedule Follow-Up
                </button>
              </div>
            ) : (
              priorityFollowUps.map((item) => {
                const due = getDueMeta(item.dueDate, item.status);
                return (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 hover:bg-[#F4F8FF]/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => openRecord('customer', item.customerId)}
                          className="text-sm font-semibold text-[#0B5FFF] hover:underline text-left cursor-pointer truncate"
                        >
                          {item.customerName}
                        </button>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold whitespace-nowrap ${
                            due.tone === 'overdue'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : due.tone === 'today'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-[#E8F1FF] text-[#0B5FFF]'
                          }`}
                        >
                          {due.label}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-[#0A2540] mt-0.5 truncate">
                        {item.subject}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {item.type} · {item.channel} · {formatDisplayPhone(item.phone)} ·{' '}
                        {getUserName(item.ownerId)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setCompleteTarget(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        Done
                      </button>
                      <button
                        type="button"
                        onClick={() => snoozeFollowUp(item.id, 3)}
                        className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white text-[#0A2540] hover:bg-[#E8F1FF] text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                        title="Reschedule 3 days later"
                      >
                        +3d
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Retention, Upgrade & KYC Attention Alerts */}
        <div className="bg-white rounded-2xl border border-blue-100 overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#0A2540]">
                Recommended Customer Follow-Up Opportunities
              </h2>
              <p className="text-xs text-slate-500">
                Customers flagged by churn risk, upgrade window, or missing touchpoints
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenTab('ratings')}
              className="text-xs font-semibold text-[#0B5FFF] hover:underline cursor-pointer whitespace-nowrap"
            >
              CLV Insights →
            </button>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {scopedCustomers.length === 0 ? (
              <div className="p-8 text-center space-y-2.5">
                <ShieldCheck className="w-6 h-6 text-[#0B5FFF]/60 mx-auto" />
                <div className="text-xs font-semibold text-[#0A2540]">No customers added yet</div>
                <p className="text-xs text-slate-500 max-w-xs mx-auto">
                  Add customers or convert qualified leads to unlock churn alerts, upgrade triggers, and automated follow-up suggestions.
                </p>
                <button
                  type="button"
                  onClick={() => setNewCustomerOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add First Customer
                </button>
              </div>
            ) : attentionQueue.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <Star className="w-6 h-6 text-emerald-600 mx-auto" />
                <div className="text-xs font-semibold text-[#0A2540]">
                  All customers have active follow-ups &amp; low churn risk
                </div>
                <p className="text-xs text-slate-500">
                  Great work! Every customer in this segment is KYC verified with scheduled touchpoints.
                </p>
              </div>
            ) : (
              attentionQueue.map(({ analytics, reason, suggestedType, hasScheduledFollowUp }) => (
                <div
                  key={analytics.customerId}
                  className="px-5 py-3.5 hover:bg-[#F4F8FF]/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openRecord('customer', analytics.customerId)}
                        className="text-sm font-semibold text-[#0B5FFF] hover:underline text-left cursor-pointer truncate"
                      >
                        {analytics.fullName}
                      </button>
                      <span className="text-[11px] font-mono-num text-slate-500">
                        {analytics.tier} · CLV {formatCompactINR(analytics.totalClv)}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-600 mt-0.5">
                      {analytics.churnRisk === 'High' && (
                        <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                      )}
                      <span className="truncate">{reason}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                      {analytics.city} · {analytics.buyingPattern}
                      {hasScheduledFollowUp && ' · Follow-up already scheduled'}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setFollowUpModal({
                        customerId: analytics.customerId,
                        defaultType: suggestedType,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white text-xs font-semibold transition-colors cursor-pointer shrink-0 self-start sm:self-auto whitespace-nowrap"
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    Follow Up
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Customers Strip with quick Follow-Up trigger */}
      {scopedCustomers.length > 0 && (
        <div className="bg-white rounded-2xl border border-blue-100 p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0A2540]">
                Recent Customers &amp; Owned Vehicles
              </h2>
              <p className="text-xs text-slate-500">
                Click any customer to inspect their CLV timeline or schedule a follow-up
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenTab('customers')}
              className="text-xs font-semibold text-[#0B5FFF] hover:underline cursor-pointer whitespace-nowrap"
            >
              View All ({scopedCustomers.length}) →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {scopedCustomers.slice(0, 3).map((cust) => {
              const custFollowUpCount = visibleFollowUps.filter(
                (f) => f.customerId === cust.id && f.status === 'Pending'
              ).length;
              return (
                <div
                  key={cust.id}
                  className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => openRecord('customer', cust.id)}
                      className="text-xs font-bold text-[#0B5FFF] hover:underline truncate block text-left cursor-pointer"
                    >
                      {cust.firstName} {cust.lastName}
                    </button>
                    <div className="text-[11px] text-slate-600 truncate mt-0.5">
                      {cust.ownedVehicleIds.map(getVehicleName).join(', ') || 'No vehicle linked'}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono-num mt-0.5">
                      {formatDate(cust.customerSince)} · {custFollowUpCount} pending follow-up(s)
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFollowUpModal({ customerId: cust.id })}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-blue-200 text-[#0B5FFF] hover:bg-[#E8F1FF] text-[11px] font-semibold cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    + Follow-Up
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {newCustomerOpen && <CustomerFormModal onClose={() => setNewCustomerOpen(false)} />}
      {followUpModal && (
        <FollowUpFormModal
          preselectedCustomerId={followUpModal.customerId}
          defaultType={followUpModal.defaultType}
          onClose={() => setFollowUpModal(null)}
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
