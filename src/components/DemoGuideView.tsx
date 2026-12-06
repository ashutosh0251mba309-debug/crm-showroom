import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { exportToCSV } from '../utils/formatters';

export const DemoGuideView: React.FC = () => {
  const {
    leads,
    customers,
    testDrives,
    deals,
    serviceVisits,
    vehicles,
    users,
    activeRole,
    currentUser,
    isVerifiedGoogle,
    firebaseUser,
    setActiveNav,
    switchUserPersona,
    resetDemoData,
    clearWorkspaceData,
  } = useCRM();

  const downloadCSVTemplate = () => {
    exportToCSV(
      'driveiq_leads_template.csv',
      ['firstName', 'lastName', 'phone', 'email', 'source', 'interestedModel', 'city'],
      []
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">DriveIQ CRM · Workspace &amp; Setup Guide</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live workspace record counts, CSV import template, and role access overview
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start">
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-blue-200 bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-[#0B5FFF] hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data
          </button>
          <button
            type="button"
            onClick={clearWorkspaceData}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-red-200 bg-white text-red-600 text-xs font-semibold hover:bg-red-50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All Records
          </button>
        </div>
      </div>

      {/* Live Workspace Record Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          ['Leads', leads.length],
          ['Customers', customers.length],
          ['Test Drives', testDrives.length],
          ['Deals', deals.length],
          ['Service Visits', serviceVisits.length],
          ['Vehicles', vehicles.length],
          ['Team Users', users.length],
        ].map(([label, count]) => (
          <div key={String(label)} className="bg-white rounded-xl border border-blue-100 p-3.5">
            <div className="text-[11px] text-slate-500">{label}</div>
            <div className="text-xl font-bold text-[#0B5FFF] font-mono-num mt-0.5">{count}</div>
          </div>
        ))}
      </div>

      {/* Workflows & CSV Setup */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0B5FFF]" />
            <h2 className="text-sm font-bold text-[#0A2540]">Getting Started Workflows</h2>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
              <div className="font-semibold text-[#0A2540]">
                1. Phone Normalization &amp; Duplicate Detection
              </div>
              <p className="text-slate-600 mt-1">
                Whenever you add or import a lead or customer, spaces, hyphens, brackets, and{' '}
                <span className="font-mono-num font-semibold">+91</span> prefixes are stripped automatically to match existing 10-digit numbers and prevent duplicate records.
              </p>
              <button
                type="button"
                onClick={() => setActiveNav('leads')}
                className="inline-flex items-center gap-1 mt-2.5 font-semibold text-[#0B5FFF] hover:underline cursor-pointer"
              >
                Open Leads <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
              <div className="font-semibold text-[#0A2540]">
                2. AI Lead Quick-Fill &amp; Sales Coach
              </div>
              <p className="text-slate-600 mt-1">
                Paste any customer WhatsApp message or call note inside <strong>+ New Lead</strong> to extract structured fields automatically, or use <strong>Ask AI</strong> in the top bar for live pipeline recommendations.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100">
              <div className="font-semibold text-[#0A2540]">3. Bulk CSV Import &amp; Export</div>
              <p className="text-slate-600 mt-1">
                Download a blank CSV column template, fill in your showroom leads, and upload it via <strong>Leads &gt; Import CSV</strong>.
              </p>
              <button
                type="button"
                onClick={downloadCSVTemplate}
                className="inline-flex items-center gap-1.5 mt-2.5 px-3 py-1.5 rounded-lg bg-white border border-blue-200 text-[#0B5FFF] font-semibold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Blank CSV Template
              </button>
            </div>
          </div>
        </div>

        {/* Role & Google Sign-In Status */}
        <div className="bg-white rounded-2xl border border-blue-100 shadow-xs p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#0B5FFF]" />
              <h2 className="text-sm font-bold text-[#0A2540]">Role &amp; Google Sign-In Status</h2>
            </div>
            {isVerifiedGoogle && (
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5">
                <CheckCircle2 className="w-3 h-3" />
                Verified ({firebaseUser?.email})
              </span>
            )}
          </div>

          <div className="text-xs text-slate-600">
            Currently signed in as <strong>{currentUser.name}</strong> ({activeRole}).
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-blue-100 text-[11px] text-slate-500 uppercase">
                  <th className="py-2 pr-3">Role</th>
                  <th className="py-2 px-2">Scope</th>
                  <th className="py-2 px-2">Approve Discounts</th>
                  <th className="py-2 px-2">Stock &amp; Users</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2.5 pr-3 font-semibold">Sales Executive</td>
                  <td className="py-2.5 px-2">Own records only</td>
                  <td className="py-2.5 px-2 text-slate-400">No</td>
                  <td className="py-2.5 px-2 text-slate-400">No</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold">Showroom Manager</td>
                  <td className="py-2.5 px-2">All records</td>
                  <td className="py-2.5 px-2 text-emerald-700 font-semibold">Yes</td>
                  <td className="py-2.5 px-2 text-slate-400">No</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold">Customer Relations</td>
                  <td className="py-2.5 px-2">Customers, TDs, Service</td>
                  <td className="py-2.5 px-2 text-slate-400">No (Deals hidden)</td>
                  <td className="py-2.5 px-2 text-slate-400">No</td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold">Admin</td>
                  <td className="py-2.5 px-2">All records</td>
                  <td className="py-2.5 px-2 text-emerald-700 font-semibold">Yes</td>
                  <td className="py-2.5 px-2 text-emerald-700 font-semibold">Yes</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                switchUserPersona('Admin', 'adm_1');
                setActiveNav('vehicles');
              }}
              className="px-3 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-blue-200/70 cursor-pointer"
            >
              Manage Vehicles &amp; Team (Admin)
            </button>
            <button
              type="button"
              onClick={() => {
                switchUserPersona('Customer Relations', 'cr_1');
                setActiveNav('customers');
              }}
              className="px-3 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-blue-200/70 cursor-pointer"
            >
              Switch to Customer Relations
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
