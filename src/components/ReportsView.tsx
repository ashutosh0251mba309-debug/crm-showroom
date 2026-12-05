import React, { useMemo, useState } from 'react';
import { BrainCircuit, Download, Sparkles } from 'lucide-react';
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
import { getReportInsightsWithAI, type ReportAIInsights } from '../services/aiClient';
import type { LeadSource, ReportTab } from '../types/crm';
import { exportToCSV, formatCompactINR, formatINR } from '../utils/formatters';

const BLUE_PALETTE = ['#0B5FFF', '#0A2540', '#3B82F6', '#60A5FA', '#1D4ED8', '#93C5FD'];
const SOURCES: LeadSource[] = [
  'Walk-in',
  'Website',
  'Phone',
  'Referral',
  'Social Media',
  'Auto Expo',
];

export const ReportsView: React.FC = () => {
  const {
    activeReportTab,
    setActiveReportTab,
    setActiveNav,
    leads,
    testDrives,
    deals,
    vehicles,
    users,
    serviceVisits,
  } = useCRM();

  const [aiInsights, setAiInsights] = useState<ReportAIInsights | null>(null);
  const [aiInsightsTab, setAiInsightsTab] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const sourceData = useMemo(() => {
    return SOURCES.map((src) => {
      const srcLeads = leads.filter((l) => l.source === src);
      const qualified = srcLeads.filter((l) => l.status === 'Qualified').length;
      const won = deals.filter((d) => {
        const l = leads.find((x) => x.id === d.leadId);
        return l?.source === src && d.stage === 'Closed Won';
      }).length;
      return {
        source: src,
        leads: srcLeads.length,
        qualified,
        won,
        conversionPct: srcLeads.length > 0 ? Math.round((won / srcLeads.length) * 100) : 0,
      };
    });
  }, [deals, leads]);

  const funnelData = useMemo(() => {
    const stages = [
      { stage: 'Leads Captured', count: leads.length },
      { stage: 'Contacted+', count: leads.filter((l) => l.status !== 'New').length },
      { stage: 'Test Drives', count: testDrives.length },
      { stage: 'Quotations / Deals', count: deals.length },
      {
        stage: 'Bookings',
        count: deals.filter((d) => d.stage === 'Booking' || d.stage === 'Closed Won').length,
      },
      { stage: 'Delivered (Won)', count: deals.filter((d) => d.stage === 'Closed Won').length },
    ];
    return stages;
  }, [deals, leads, testDrives]);

  const modelData = useMemo(() => {
    return vehicles.map((v) => {
      const mLeads = leads.filter((l) => l.interestedModelId === v.id).length;
      const mTDs = testDrives.filter((t) => t.vehicleId === v.id).length;
      const mBooked = deals.filter(
        (d) => d.vehicleId === v.id && (d.stage === 'Booking' || d.stage === 'Closed Won')
      );
      const revenue = mBooked.reduce((sum, d) => sum + d.finalValue, 0);
      return {
        name: v.name.replace('Nova ', ''),
        fullName: v.name,
        leads: mLeads,
        testDrives: mTDs,
        bookings: mBooked.length,
        revenue,
      };
    });
  }, [deals, leads, testDrives, vehicles]);

  const execData = useMemo(() => {
    return users
      .filter((u) => u.role === 'Sales Executive')
      .map((u) => {
        const uLeads = leads.filter((l) => l.ownerId === u.id).length;
        const uTDs = testDrives.filter((t) => t.ownerId === u.id && t.status === 'Completed').length;
        const uWon = deals.filter((d) => d.ownerId === u.id && d.stage === 'Closed Won');
        const revenue = uWon.reduce((sum, d) => sum + d.finalValue, 0);
        return {
          name: u.name,
          leads: uLeads,
          completedTDs: uTDs,
          wonDeals: uWon.length,
          target: u.monthlyTarget,
          revenue,
        };
      })
      .sort((a, b) => b.revenue - a.revenue);
  }, [deals, leads, testDrives, users]);

  const serviceData = useMemo(() => {
    const types = [
      'Periodic Maintenance',
      'Warranty Repair',
      'EV Diagnostics',
      'Body Shop',
      'Accessories Fitment',
    ] as const;

    return types.map((t) => {
      const matches = serviceVisits.filter((s) => s.serviceType === t);
      const revenue = matches.reduce((sum, s) => sum + s.cost, 0);
      const rated = matches.filter((s) => typeof s.csatRating === 'number');
      const avgCsat =
        rated.length > 0
          ? (rated.reduce((sum, s) => sum + (s.csatRating || 0), 0) / rated.length).toFixed(1)
          : '—';
      return {
        type: t,
        visits: matches.length,
        revenue,
        avgCsat,
      };
    });
  }, [serviceVisits]);

  const tabs: Array<{ id: ReportTab; label: string }> = [
    { id: 'sources', label: 'Lead Source Attribution' },
    { id: 'funnel', label: 'Showroom Sales Funnel' },
    { id: 'models', label: 'Model Performance' },
    { id: 'executives', label: 'Executive Leaderboard' },
    { id: 'service', label: 'Service & CSAT' },
  ];

  const handleExportCurrent = () => {
    if (activeReportTab === 'sources') {
      exportToCSV(
        'report_lead_sources.csv',
        ['Source', 'Leads', 'Qualified', 'Closed Won', 'Win %'],
        sourceData.map((r) => [r.source, r.leads, r.qualified, r.won, `${r.conversionPct}%`])
      );
    } else if (activeReportTab === 'funnel') {
      exportToCSV(
        'report_sales_funnel.csv',
        ['Stage', 'Count'],
        funnelData.map((r) => [r.stage, r.count])
      );
    } else if (activeReportTab === 'models') {
      exportToCSV(
        'report_model_performance.csv',
        ['Model', 'Leads', 'Test Drives', 'Bookings/Won', 'Revenue (INR)'],
        modelData.map((r) => [r.fullName, r.leads, r.testDrives, r.bookings, r.revenue])
      );
    } else if (activeReportTab === 'executives') {
      exportToCSV(
        'report_executive_leaderboard.csv',
        ['Executive', 'Leads', 'Completed Test Drives', 'Closed Won', 'Monthly Target', 'Revenue (INR)'],
        execData.map((r) => [r.name, r.leads, r.completedTDs, r.wonDeals, r.target, r.revenue])
      );
    } else {
      exportToCSV(
        'report_service_csat.csv',
        ['Service Type', 'Visits', 'Revenue (INR)', 'Avg CSAT'],
        serviceData.map((r) => [r.type, r.visits, r.revenue, r.avgCsat])
      );
    }
  };

  const handleGenerateInsights = async () => {
    setAiLoading(true);
    setAiError('');
    try {
      const payload =
        activeReportTab === 'sources'
          ? sourceData
          : activeReportTab === 'funnel'
            ? funnelData
            : activeReportTab === 'models'
              ? modelData
              : activeReportTab === 'executives'
                ? execData
                : serviceData;
      const res = await getReportInsightsWithAI(activeReportTab, payload);
      setAiInsights(res);
      setAiInsightsTab(activeReportTab);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate AI insights.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">Customer &amp; Sales Analytics Reports</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live attribution, conversion funnel, vehicle bookings, and executive scorecards
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveNav('predictive')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-white text-[#0A2540] text-xs font-semibold hover:bg-[#E8F1FF] transition-colors cursor-pointer"
          >
            <BrainCircuit className="w-3.5 h-3.5 text-[#0B5FFF]" />
            Open ML &amp; Predictive Studio
          </button>
          <button
            type="button"
            disabled={aiLoading}
            onClick={() => void handleGenerateInsights()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#E8F1FF] text-[#0B5FFF] border border-blue-200 text-xs font-semibold hover:bg-[#0B5FFF] hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {aiLoading ? 'Summarizing...' : 'Generate AI Insights'}
          </button>
          <button
            type="button"
            onClick={handleExportCurrent}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Report CSV
          </button>
        </div>
      </div>

      {aiError && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          {aiError}
        </div>
      )}

      {aiInsights && aiInsightsTab === activeReportTab && (
        <div className="bg-white rounded-2xl border border-blue-200 shadow-xs p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#0B5FFF]">
            <Sparkles className="w-4 h-4" />
            AI Executive Summary · {aiInsights.headline}
          </div>
          <ul className="space-y-1.5 text-xs text-[#0A2540]">
            {aiInsights.insights.map((pt, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-[#0B5FFF] font-bold">•</span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>
          <div className="pt-2 border-t border-slate-100 text-xs">
            <span className="font-semibold text-[#0A2540]">Recommended Action: </span>
            <span className="text-slate-700">{aiInsights.recommendedAction}</span>
          </div>
        </div>
      )}

      {/* Report Tabs */}
      <div className="bg-white rounded-2xl border border-blue-100 p-1.5 flex flex-wrap gap-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveReportTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              activeReportTab === t.id
                ? 'bg-[#0B5FFF] text-white'
                : 'text-slate-600 hover:bg-[#F4F8FF]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Report Body */}
      <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-6 space-y-6">
        {activeReportTab === 'sources' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 h-72 flex items-center justify-center">
              {leads.length === 0 ? (
                <div className="text-center text-xs text-slate-400 px-6">
                  No leads recorded yet. Add or import leads to view channel attribution.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sourceData}
                      dataKey="leads"
                      nameKey="source"
                      innerRadius={62}
                      outerRadius={100}
                      paddingAngle={2}
                    >
                      {sourceData.map((_, idx) => (
                        <Cell key={idx} fill={BLUE_PALETTE[idx % BLUE_PALETTE.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
            <div className="lg:col-span-7 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-blue-100 text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 px-3">Source</th>
                    <th className="py-2.5 px-3">Total Leads</th>
                    <th className="py-2.5 px-3">Qualified</th>
                    <th className="py-2.5 px-3">Won Deals</th>
                    <th className="py-2.5 px-3">Win Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {sourceData.map((r) => (
                    <tr key={r.source}>
                      <td className="py-2.5 px-3 font-semibold text-[#0A2540]">{r.source}</td>
                      <td className="py-2.5 px-3 font-mono-num">{r.leads}</td>
                      <td className="py-2.5 px-3 font-mono-num">{r.qualified}</td>
                      <td className="py-2.5 px-3 font-mono-num">{r.won}</td>
                      <td className="py-2.5 px-3 font-mono-num font-semibold text-[#0B5FFF]">
                        {r.conversionPct}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeReportTab === 'funnel' && (
          <div className="space-y-6">
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" vertical={false} />
                  <XAxis dataKey="stage" tick={{ fontSize: 12, fill: '#0A2540' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Volume" fill="#0B5FFF" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {funnelData.map((s) => (
                <div key={s.stage} className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
                  <div className="text-[11px] text-slate-500">{s.stage}</div>
                  <div className="text-xl font-bold text-[#0A2540] font-mono-num mt-1">
                    {s.count}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeReportTab === 'models' && (
          <div className="space-y-6">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={modelData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#0A2540' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="leads" name="Leads" fill="#60A5FA" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="testDrives" name="Test Drives" fill="#0B5FFF" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="bookings" name="Bookings & Won" fill="#0A2540" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-blue-100 text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 px-3">Vehicle Model</th>
                    <th className="py-2.5 px-3">Leads</th>
                    <th className="py-2.5 px-3">Test Drives</th>
                    <th className="py-2.5 px-3">Bookings / Won</th>
                    <th className="py-2.5 px-3">Booked Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {modelData.map((m) => (
                    <tr key={m.fullName}>
                      <td className="py-2.5 px-3 font-semibold text-[#0A2540]">{m.fullName}</td>
                      <td className="py-2.5 px-3 font-mono-num">{m.leads}</td>
                      <td className="py-2.5 px-3 font-mono-num">{m.testDrives}</td>
                      <td className="py-2.5 px-3 font-mono-num">{m.bookings}</td>
                      <td className="py-2.5 px-3 font-mono-num font-bold text-[#0B5FFF]">
                        {formatINR(m.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeReportTab === 'executives' && (
          <div className="space-y-6">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={execData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#0A2540' }} />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickFormatter={(v) => formatCompactINR(Number(v))}
                  />
                  <Tooltip formatter={(v) => formatINR(Number(v))} />
                  <Bar dataKey="revenue" name="Closed Won Revenue" fill="#0B5FFF" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-blue-100 text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 px-3">Sales Executive</th>
                    <th className="py-2.5 px-3">Assigned Leads</th>
                    <th className="py-2.5 px-3">Completed TDs</th>
                    <th className="py-2.5 px-3">Won Deals</th>
                    <th className="py-2.5 px-3">Target Units</th>
                    <th className="py-2.5 px-3">Closed Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {execData.map((ex) => (
                    <tr key={ex.name}>
                      <td className="py-2.5 px-3 font-semibold text-[#0A2540]">{ex.name}</td>
                      <td className="py-2.5 px-3 font-mono-num">{ex.leads}</td>
                      <td className="py-2.5 px-3 font-mono-num">{ex.completedTDs}</td>
                      <td className="py-2.5 px-3 font-mono-num">{ex.wonDeals}</td>
                      <td className="py-2.5 px-3 font-mono-num">{ex.target}</td>
                      <td className="py-2.5 px-3 font-mono-num font-bold text-[#0B5FFF]">
                        {formatINR(ex.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeReportTab === 'service' && (
          <div className="space-y-6">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serviceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E8F1FF" vertical={false} />
                  <XAxis dataKey="type" tick={{ fontSize: 11, fill: '#0A2540' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="visits" name="Service Visits" fill="#0A2540" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-blue-100 text-slate-500 uppercase text-[11px]">
                    <th className="py-2.5 px-3">Service Type</th>
                    <th className="py-2.5 px-3">Total Visits</th>
                    <th className="py-2.5 px-3">Service Revenue</th>
                    <th className="py-2.5 px-3">Average CSAT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {serviceData.map((s) => (
                    <tr key={s.type}>
                      <td className="py-2.5 px-3 font-semibold text-[#0A2540]">{s.type}</td>
                      <td className="py-2.5 px-3 font-mono-num">{s.visits}</td>
                      <td className="py-2.5 px-3 font-mono-num font-semibold text-[#0B5FFF]">
                        {formatINR(s.revenue)}
                      </td>
                      <td className="py-2.5 px-3 font-mono-num">{s.avgCsat} / 5</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
