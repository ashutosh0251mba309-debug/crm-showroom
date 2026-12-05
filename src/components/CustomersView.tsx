import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Award,
  BellRing,
  CheckCircle2,
  Download,
  Edit3,
  LayoutDashboard,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCRM } from '../context/CRMContext';
import type { Customer, ServiceVisit } from '../types/crm';
import {
  computeCustomerAnalytics,
  type CustomerProfileAnalytics,
  type CustomerRatingTier,
} from '../utils/customerAnalytics';
import {
  exportToCSV,
  formatCompactINR,
  formatDate,
  formatDisplayPhone,
  formatINR,
} from '../utils/formatters';
import { CustomerDashboardPanel } from './CustomerDashboardPanel';
import { CustomerFollowUpsPanel } from './CustomerFollowUpsPanel';
import {
  BulkOwnerModal,
  CSVImportModal,
  CustomerFormModal,
  FollowUpFormModal,
  ServiceVisitFormModal,
} from './Modals';

export const CustomersView: React.FC = () => {
  const {
    customers,
    deals,
    testDrives,
    feedbacks,
    vehicles,
    serviceVisits,
    visibleFollowUps,
    canViewAllRecords,
    openRecord,
    deleteCustomer,
    bulkChangeCustomerOwner,
    updateServiceVisit,
    deleteServiceVisit,
    loadDummyCustomers,
    getUserName,
    getVehicleName,
  } = useCRM();

  const [tab, setTab] = useState<'dashboard' | 'followups' | 'customers' | 'ratings' | 'service'>(
    'dashboard'
  );
  const [search, setSearch] = useState('');
  const [cityFilter, setCityFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState<'all' | CustomerRatingTier>('all');
  const [patternFilter, setPatternFilter] = useState('all');
  const [ratingSort, setRatingSort] = useState<'score' | 'clv'>('clv');
  const [serviceStatusFilter, setServiceStatusFilter] = useState('all');
  const [sortAsc, setSortAsc] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [custModal, setCustModal] = useState<Customer | null | undefined>(undefined);
  const [serviceModal, setServiceModal] = useState<ServiceVisit | null | undefined>(undefined);
  const [followUpCustomerId, setFollowUpCustomerId] = useState<string | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [bulkOwnerOpen, setBulkOwnerOpen] = useState(false);

  const pendingFollowUpCount = useMemo(
    () => visibleFollowUps.filter((f) => f.status === 'Pending').length,
    [visibleFollowUps]
  );

  const analyticsByCustomerId = useMemo(() => {
    const map = new Map<string, CustomerProfileAnalytics>();
    customers.forEach((c) => {
      map.set(
        c.id,
        computeCustomerAnalytics(c, deals, serviceVisits, testDrives, feedbacks, vehicles)
      );
    });
    return map;
  }, [customers, deals, feedbacks, serviceVisits, testDrives, vehicles]);

  const allAnalytics = useMemo(
    () => Array.from(analyticsByCustomerId.values()),
    [analyticsByCustomerId]
  );

  const buyingPatterns = useMemo(
    () => Array.from(new Set(allAnalytics.map((a) => a.buyingPattern))).sort(),
    [allAnalytics]
  );

  const clvStats = useMemo(() => {
    const totalClv = allAnalytics.reduce((s, a) => s + a.totalClv, 0);
    const avgScore =
      allAnalytics.length > 0
        ? Math.round(allAnalytics.reduce((s, a) => s + a.overallScore, 0) / allAnalytics.length)
        : 0;
    const vipCount = allAnalytics.filter(
      (a) => a.tier === 'Platinum' || a.tier === 'Gold'
    ).length;
    const upgradeReadyCount = allAnalytics.filter(
      (a) => a.upgradeReadiness === 'Upgrade Window Open'
    ).length;

    const tiers: CustomerRatingTier[] = ['Platinum', 'Gold', 'Silver', 'Developing'];
    const tierChart = tiers.map((tier) => {
      const items = allAnalytics.filter((a) => a.tier === tier);
      return {
        tier,
        count: items.length,
        totalClv: items.reduce((s, a) => s + a.totalClv, 0),
      };
    });

    const patternChart = buyingPatterns.map((pattern) => {
      const items = allAnalytics.filter((a) => a.buyingPattern === pattern);
      const avgClv =
        items.length > 0
          ? Math.round(items.reduce((s, a) => s + a.totalClv, 0) / items.length)
          : 0;
      return {
        pattern: pattern.replace(' Buyer', '').replace(' Regular', ''),
        fullPattern: pattern,
        count: items.length,
        avgClv,
      };
    });

    return { totalClv, avgScore, vipCount, upgradeReadyCount, tierChart, patternChart };
  }, [allAnalytics, buyingPatterns]);

  const filteredAnalytics = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allAnalytics
      .filter((a) => {
        if (tierFilter !== 'all' && a.tier !== tierFilter) return false;
        if (patternFilter !== 'all' && a.buyingPattern !== patternFilter) return false;
        if (q) {
          const hay = `${a.fullName} ${a.city} ${a.buyingPattern} ${a.tier}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        ratingSort === 'clv' ? b.totalClv - a.totalClv : b.overallScore - a.overallScore
      );
  }, [allAnalytics, patternFilter, ratingSort, search, tierFilter]);

  const cities = useMemo(
    () => Array.from(new Set(customers.map((c) => c.city))).sort(),
    [customers]
  );

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (cityFilter !== 'all' && c.city !== cityFilter) return false;
        if (q) {
          const hay = `${c.firstName} ${c.lastName} ${c.phone} ${c.email} ${c.city}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const cmp = `${a.firstName} ${a.lastName}`.localeCompare(`${b.firstName} ${b.lastName}`);
        return sortAsc ? cmp : -cmp;
      });
  }, [customers, cityFilter, search, sortAsc]);

  const filteredVisits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return serviceVisits
      .filter((s) => {
        if (serviceStatusFilter !== 'all' && s.status !== serviceStatusFilter) return false;
        if (q) {
          const hay = `${s.customerName} ${s.registrationNumber} ${s.serviceType} ${s.advisorName}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.visitDate).getTime() - new Date(a.visitDate).getTime());
  }, [serviceVisits, serviceStatusFilter, search]);

  const handleExportCustomers = () => {
    exportToCSV(
      'driveiq_customers.csv',
      ['ID', 'Name', 'Phone', 'Email', 'City', 'Owned Vehicles', 'KYC Verified', 'Owner'],
      filteredCustomers.map((c) => [
        c.id,
        `${c.firstName} ${c.lastName}`,
        c.normalizedPhone,
        c.email,
        c.city,
        c.ownedVehicleIds.map(getVehicleName).join('; '),
        c.kycVerified ? 'Yes' : 'No',
        getUserName(c.ownerId),
      ])
    );
  };

  const handleExportServices = () => {
    exportToCSV(
      'driveiq_service_visits.csv',
      ['ID', 'Customer', 'Vehicle', 'Reg No', 'Service Type', 'Date', 'Advisor', 'Cost', 'Status', 'CSAT'],
      filteredVisits.map((s) => [
        s.id,
        s.customerName,
        getVehicleName(s.vehicleId),
        s.registrationNumber,
        s.serviceType,
        s.visitDate,
        s.advisorName,
        s.cost,
        s.status,
        s.csatRating ?? '',
      ])
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">
            Customer Dashboard, Follow-Ups &amp; Service
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {customers.length} customer(s) · {pendingFollowUpCount} pending follow-up(s) ·{' '}
            {serviceVisits.length} service visit(s)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap rounded-xl bg-white border border-blue-100 p-1 gap-0.5">
            <button
              type="button"
              onClick={() => setTab('dashboard')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'dashboard' ? 'bg-[#0B5FFF] text-white' : 'text-slate-600'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setTab('followups')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'followups' ? 'bg-[#0B5FFF] text-white' : 'text-slate-600'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              Follow-Ups ({pendingFollowUpCount})
            </button>
            <button
              type="button"
              onClick={() => setTab('customers')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'customers' ? 'bg-[#0B5FFF] text-white' : 'text-slate-600'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Directory ({customers.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('ratings')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'ratings' ? 'bg-[#0B5FFF] text-white' : 'text-slate-600'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              Ratings &amp; CLV
            </button>
            <button
              type="button"
              onClick={() => setTab('service')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                tab === 'service' ? 'bg-[#0B5FFF] text-white' : 'text-slate-600'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              Service Visits ({serviceVisits.length})
            </button>
          </div>

          {(tab === 'customers' || tab === 'ratings') && (
            <>
              <button
                type="button"
                onClick={() => setCustModal(null)}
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
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] disabled:opacity-45 cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-[#0B5FFF]" />
                  Change Owner {selectedIds.length > 0 ? `(${selectedIds.length})` : ''}
                </button>
              )}
              <button
                type="button"
                onClick={handleExportCustomers}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#0B5FFF]" />
                Export CSV
              </button>
            </>
          )}
          {tab === 'service' && (
            <>
              <button
                type="button"
                onClick={() => setServiceModal(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                New Service Visit
              </button>
              <button
                type="button"
                onClick={handleExportServices}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#0B5FFF]" />
                Export CSV
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filter Bar (for Directory, Ratings & Service tabs) */}
      {tab !== 'dashboard' && tab !== 'followups' && (
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-3.5 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                tab === 'customers' || tab === 'ratings'
                  ? 'Search customer name, phone, city...'
                  : 'Search customer, registration number, service type...'
              }
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F4F8FF] border border-blue-100 rounded-lg focus:outline-none focus:bg-white focus:border-[#0B5FFF]"
            />
          </div>

          {tab === 'customers' ? (
            <select
              value={cityFilter}
              onChange={(e) => setCityFilter(e.target.value)}
              className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
            >
              <option value="all">All Cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : tab === 'ratings' ? (
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={tierFilter}
                onChange={(e) => setTierFilter(e.target.value as 'all' | CustomerRatingTier)}
                className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
              >
                <option value="all">All Rating Tiers</option>
                <option value="Platinum">Platinum (80+)</option>
                <option value="Gold">Gold (62-79)</option>
                <option value="Silver">Silver (42-61)</option>
                <option value="Developing">Developing (&lt;42)</option>
              </select>
              <select
                value={patternFilter}
                onChange={(e) => setPatternFilter(e.target.value)}
                className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
              >
                <option value="all">All Buying Patterns</option>
                {buyingPatterns.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <select
                value={ratingSort}
                onChange={(e) => setRatingSort(e.target.value as 'score' | 'clv')}
                className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
              >
                <option value="clv">Sort: Highest CLV</option>
                <option value="score">Sort: Highest Score</option>
              </select>
            </div>
          ) : (
            <select
              value={serviceStatusFilter}
              onChange={(e) => setServiceStatusFilter(e.target.value)}
              className="px-2.5 py-2 text-xs rounded-lg border border-blue-100 bg-[#F4F8FF] font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="Scheduled">Scheduled</option>
              <option value="In Service">In Service</option>
              <option value="Completed">Completed</option>
            </select>
          )}
        </div>
      )}

      {/* Tab Content */}
      {tab === 'dashboard' ? (
        <CustomerDashboardPanel onOpenTab={(nextTab) => setTab(nextTab)} />
      ) : tab === 'followups' ? (
        <CustomerFollowUpsPanel />
      ) : tab === 'customers' ? (
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8FF] border-b border-blue-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={
                        filteredCustomers.length > 0 &&
                        selectedIds.length === filteredCustomers.length
                      }
                      onChange={() =>
                        setSelectedIds(
                          selectedIds.length === filteredCustomers.length
                            ? []
                            : filteredCustomers.map((c) => c.id)
                        )
                      }
                    />
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => setSortAsc((s) => !s)}
                      className="inline-flex items-center gap-1 hover:text-[#0B5FFF] cursor-pointer"
                    >
                      Customer
                      <ArrowDownUp className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Phone &amp; Email</th>
                    <th className="px-4 py-3">Owned Model</th>
                    <th className="px-4 py-3">CLV &amp; Rating</th>
                    <th className="px-4 py-3">City &amp; KYC</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="px-4 py-10 text-center text-slate-500 space-y-3">
                        <div>
                          No customers found. Click + New or Import CSV to add your first customer.
                        </div>
                        {customers.length === 0 && (
                          <button
                            type="button"
                            onClick={loadDummyCustomers}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-[#0B5FFF] hover:text-white transition-colors cursor-pointer"
                          >
                            <Users className="w-3.5 h-3.5" />
                            Load 25 Dummy Customers
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    filteredCustomers.map((cust) => {
                      const profile = analyticsByCustomerId.get(cust.id);
                      return (
                        <tr key={cust.id} className="hover:bg-[#F4F8FF]/60 transition-colors">
                          <td className="px-4 py-3">
                            <input
                              type="checkbox"
                              checked={selectedIds.includes(cust.id)}
                              onChange={() =>
                                setSelectedIds((prev) =>
                                  prev.includes(cust.id)
                                    ? prev.filter((x) => x !== cust.id)
                                    : [...prev, cust.id]
                                )
                              }
                            />
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() => openRecord('customer', cust.id)}
                              className="font-semibold text-[#0B5FFF] hover:underline cursor-pointer"
                            >
                              {cust.firstName} {cust.lastName}
                            </button>
                            <div className="text-[11px] text-slate-500 font-mono-num">
                              Since {formatDate(cust.customerSince)}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-mono-num text-[#0A2540]">
                              {formatDisplayPhone(cust.phone)}
                            </div>
                            <div className="text-[11px] text-slate-500">{cust.email}</div>
                          </td>
                          <td className="px-4 py-3 font-medium text-[#0A2540]">
                            {cust.ownedVehicleIds.map(getVehicleName).join(', ') || '—'}
                          </td>
                          <td className="px-4 py-3">
                            {profile ? (
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                      profile.tier === 'Platinum'
                                        ? 'bg-[#0A2540] text-white'
                                        : profile.tier === 'Gold'
                                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                          : profile.tier === 'Silver'
                                            ? 'bg-[#E8F1FF] text-[#0B5FFF]'
                                            : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {profile.tier} · {profile.overallScore}/100
                                  </span>
                                </div>
                                <div className="text-[11px] font-mono-num font-semibold text-[#0B5FFF] mt-0.5">
                                  CLV {formatCompactINR(profile.totalClv)}
                                </div>
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="text-[#0A2540]">{cust.city}</div>
                            <span
                              className={`inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                cust.kycVerified
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {cust.kycVerified ? 'KYC Verified' : 'KYC Pending'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[#0A2540]">{getUserName(cust.ownerId)}</td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setFollowUpCustomerId(cust.id)}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white text-[11px] font-semibold mr-1 cursor-pointer"
                              title="Schedule customer follow-up"
                            >
                              <BellRing className="w-3 h-3" />
                              Follow-Up
                            </button>
                            <button
                              type="button"
                              onClick={() => setCustModal(cust)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer"
                              title="Edit customer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteCustomer(cust.id)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer ml-1"
                              title="Delete customer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : tab === 'ratings' ? (
          <div className="space-y-5">
            {/* CLV & Rating Summary KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl border border-blue-100 p-5">
                <div className="text-xs font-medium text-slate-500">Portfolio Lifetime Value (CLV)</div>
                <div className="mt-1.5 text-2xl font-bold text-[#0B5FFF] font-mono-num">
                  {formatINR(clvStats.totalClv)}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Historical spend + 5-yr projected retention
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-blue-100 p-5">
                <div className="text-xs font-medium text-slate-500">Avg Customer Rating Score</div>
                <div className="mt-1.5 text-2xl font-bold text-[#0A2540] font-mono-num">
                  {clvStats.avgScore} / 100
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  RFM + KYC + CSAT weighted index
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-blue-100 p-5">
                <div className="text-xs font-medium text-slate-500">Platinum &amp; Gold VIPs</div>
                <div className="mt-1.5 text-2xl font-bold text-[#0A2540] font-mono-num">
                  {clvStats.vipCount}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Top loyalty tier buyers (score 62+)
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-blue-100 p-5">
                <div className="text-xs font-medium text-slate-500">Upgrade Window Open</div>
                <div className="mt-1.5 text-2xl font-bold text-[#0B5FFF] font-mono-num">
                  {clvStats.upgradeReadyCount}
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  Ready for exchange or second-car pitch
                </div>
              </div>
            </div>

            {/* Interactive CLV & Buying Pattern Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white rounded-2xl border border-blue-100 p-5">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h2 className="text-sm font-bold text-[#0A2540]">
                      Customer CLV by Rating Tier
                    </h2>
                    <p className="text-xs text-slate-500">
                      Click any tier bar to filter profiles below
                    </p>
                  </div>
                  {tierFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => setTierFilter('all')}
                      className="text-xs font-semibold text-[#0B5FFF] hover:underline cursor-pointer"
                    >
                      Show All
                    </button>
                  )}
                </div>
                {customers.length === 0 ? (
                  <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                    Add customers to view tier lifetime value analytics.
                  </div>
                ) : (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={clvStats.tierChart}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" vertical={false} />
                        <XAxis dataKey="tier" tick={{ fontSize: 11, fill: '#0A2540' }} />
                        <YAxis
                          tick={{ fontSize: 11, fill: '#475569' }}
                          tickFormatter={(v) => formatCompactINR(Number(v))}
                        />
                        <Tooltip formatter={(val) => formatINR(Number(val))} />
                        <Bar
                          dataKey="totalClv"
                          name="Total CLV"
                          radius={[6, 6, 0, 0]}
                          cursor="pointer"
                          onClick={(_barData, index) => {
                            const clickedTier = clvStats.tierChart[index]?.tier;
                            if (clickedTier) {
                              setTierFilter((prev) => (prev === clickedTier ? 'all' : clickedTier));
                            }
                          }}
                        >
                          {clvStats.tierChart.map((entry, idx) => (
                            <Cell
                              key={idx}
                              fill={
                                tierFilter === entry.tier
                                  ? '#0B5FFF'
                                  : idx === 0
                                    ? '#0A2540'
                                    : idx === 1
                                      ? '#0B5FFF'
                                      : idx === 2
                                        ? '#3B82F6'
                                        : '#93C5FD'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl border border-blue-100 p-5">
                <div className="mb-3">
                  <h2 className="text-sm font-bold text-[#0A2540]">
                    Avg Lifetime Value by Buying Pattern
                  </h2>
                  <p className="text-xs text-slate-500">
                    Behavioral clusters ranked by average 5-year customer value
                  </p>
                </div>
                {clvStats.patternChart.length === 0 ? (
                  <div className="h-56 flex items-center justify-center text-xs text-slate-400">
                    Add customers to classify buying patterns.
                  </div>
                ) : (
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={clvStats.patternChart} layout="vertical" margin={{ left: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" horizontal={false} />
                        <XAxis
                          type="number"
                          tick={{ fontSize: 11, fill: '#475569' }}
                          tickFormatter={(v) => formatCompactINR(Number(v))}
                        />
                        <YAxis
                          type="category"
                          dataKey="pattern"
                          width={140}
                          tick={{ fontSize: 11, fill: '#0A2540' }}
                        />
                        <Tooltip formatter={(val) => formatINR(Number(val))} />
                        <Bar dataKey="avgClv" name="Avg CLV" fill="#0B5FFF" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Rated Customer Profile Cards */}
            {filteredAnalytics.length === 0 ? (
              <div className="bg-white rounded-2xl border border-blue-100 p-10 text-center text-xs text-slate-500">
                No customer profiles match your filter. Add a customer to generate CLV &amp; buying pattern ratings.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredAnalytics.map((a) => (
                  <div
                    key={a.customerId}
                    className="bg-white rounded-2xl border border-blue-100 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <button
                            type="button"
                            onClick={() => openRecord('customer', a.customerId)}
                            className="text-sm font-bold text-[#0B5FFF] hover:underline text-left cursor-pointer"
                          >
                            {a.fullName}
                          </button>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {a.city} · {a.buyingPattern}
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold shrink-0 ${
                            a.tier === 'Platinum'
                              ? 'bg-[#0A2540] text-white'
                              : a.tier === 'Gold'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : a.tier === 'Silver'
                                  ? 'bg-[#E8F1FF] text-[#0B5FFF]'
                                  : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {a.tier} · {a.overallScore}/100
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="p-2.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
                          <div className="text-[11px] text-slate-500">Total CLV</div>
                          <div className="font-mono-num font-bold text-[#0B5FFF] mt-0.5">
                            {formatINR(a.totalClv)}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
                          <div className="text-[11px] text-slate-500">Historical / Projected</div>
                          <div className="font-mono-num font-semibold text-[#0A2540] mt-0.5">
                            {formatCompactINR(a.historicalSpend)} + {formatCompactINR(a.projectedFiveYearValue)}
                          </div>
                        </div>
                      </div>

                      {/* RFM Bars */}
                      <div className="grid grid-cols-4 gap-2 text-[10px]">
                        {[
                          ['Recency', a.recencyScore, 25],
                          ['Freq', a.frequencyScore, 25],
                          ['Value', a.monetaryScore, 30],
                          ['Loyalty', a.engagementScore, 20],
                        ].map(([lbl, score, max]) => (
                          <div key={String(lbl)}>
                            <div className="flex justify-between text-slate-500 mb-0.5">
                              <span>{lbl}</span>
                              <span className="font-mono-num font-semibold text-[#0A2540]">
                                {score}
                              </span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full bg-[#0B5FFF] rounded-full"
                                style={{
                                  width: `${Math.min(100, (Number(score) / Number(max)) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-600 truncate" title={a.nextBestOffer}>
                        {a.upgradeReadiness} · Churn: {a.churnRisk}
                      </span>
                      <button
                        type="button"
                        onClick={() => openRecord('customer', a.customerId)}
                        className="text-xs font-semibold text-[#0B5FFF] hover:underline shrink-0 cursor-pointer"
                      >
                        Full Profile →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F8FF] border-b border-blue-100 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Customer &amp; Reg No</th>
                  <th className="px-4 py-3">Vehicle &amp; Service Type</th>
                  <th className="px-4 py-3">Visit Date</th>
                  <th className="px-4 py-3">Advisor</th>
                  <th className="px-4 py-3">Invoice</th>
                  <th className="px-4 py-3">Status &amp; CSAT</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredVisits.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                      No service visits logged yet.
                    </td>
                  </tr>
                ) : (
                  filteredVisits.map((visit) => (
                  <tr key={visit.id} className="hover:bg-[#F4F8FF]/60 transition-colors">
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openRecord('customer', visit.customerId)}
                        className="font-semibold text-[#0B5FFF] hover:underline cursor-pointer"
                      >
                        {visit.customerName}
                      </button>
                      <div className="text-[11px] font-mono-num text-slate-500">
                        {visit.registrationNumber}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-[#0A2540]">
                        {getVehicleName(visit.vehicleId)}
                      </div>
                      <div className="text-[11px] text-slate-500">{visit.serviceType}</div>
                    </td>
                    <td className="px-4 py-3 font-mono-num text-slate-600 whitespace-nowrap">
                      {formatDate(visit.visitDate)}
                    </td>
                    <td className="px-4 py-3 text-[#0A2540]">{visit.advisorName}</td>
                    <td className="px-4 py-3 font-mono-num font-semibold text-[#0A2540]">
                      {formatINR(visit.cost)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-semibold ${
                          visit.status === 'Completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : visit.status === 'In Service'
                              ? 'bg-amber-50 text-amber-800'
                              : 'bg-[#E8F1FF] text-[#0B5FFF]'
                        }`}
                      >
                        {visit.status}
                      </span>
                      {visit.csatRating && (
                        <span className="inline-flex items-center gap-1 ml-2 text-amber-600 font-semibold">
                          <Star className="w-3 h-3 fill-amber-400" />
                          {visit.csatRating}/5
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {visit.status !== 'Completed' && (
                        <button
                          type="button"
                          onClick={() =>
                            updateServiceVisit(visit.id, { status: 'Completed', csatRating: 5 })
                          }
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[11px] font-semibold mr-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Done
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setServiceModal(visit)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-[#0B5FFF] hover:bg-[#E8F1FF] cursor-pointer"
                        title="Edit service visit"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteServiceVisit(visit.id)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer ml-1"
                        title="Delete service visit"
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

      {custModal !== undefined && (
        <CustomerFormModal
          initialCustomer={custModal ?? undefined}
          onClose={() => setCustModal(undefined)}
        />
      )}
      {followUpCustomerId && (
        <FollowUpFormModal
          preselectedCustomerId={followUpCustomerId}
          onClose={() => setFollowUpCustomerId(null)}
        />
      )}
      {serviceModal !== undefined && (
        <ServiceVisitFormModal
          initialVisit={serviceModal ?? undefined}
          onClose={() => setServiceModal(undefined)}
        />
      )}
      {importOpen && <CSVImportModal entityType="customers" onClose={() => setImportOpen(false)} />}
      {bulkOwnerOpen && (
        <BulkOwnerModal
          count={selectedIds.length}
          entityLabel="Customer(s)"
          onConfirm={(ownerId) => {
            bulkChangeCustomerOwner(selectedIds, ownerId);
            setSelectedIds([]);
          }}
          onClose={() => setBulkOwnerOpen(false)}
        />
      )}
    </div>
  );
};
