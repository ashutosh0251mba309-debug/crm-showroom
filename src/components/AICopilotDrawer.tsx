import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Bot,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import { askAICopilot, type CopilotMessage } from '../services/aiClient';
import { formatINR, isSameLocalDay } from '../utils/formatters';

interface AICopilotDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const AICopilotDrawer: React.FC<AICopilotDrawerProps> = ({ open, onClose }) => {
  const {
    currentUser,
    activeRole,
    visibleLeads,
    visibleDeals,
    visibleTestDrives,
    vehicles,
    serviceVisits,
    users,
    getUserName,
    getVehicleName,
  } = useCRM();

  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const starterPrompts = useMemo(() => {
    if (activeRole === 'Showroom Manager') {
      return [
        'Which deals have pending discount approvals and what do you recommend?',
        'Compare our top 3 models by lead demand vs available stock',
        'Summarize executive pipeline performance and bottlenecks',
      ];
    }
    if (activeRole === 'Customer Relations') {
      return [
        'Which service visits or test drives need follow-up today?',
        'Draft a polite WhatsApp check-in for a recent service customer',
        'Summarize overall CSAT feedback trends',
      ];
    }
    if (activeRole === 'Admin') {
      return [
        'Which vehicle models are running low on stock compared to active deals?',
        'Summarize team target readiness across all sales executives',
        'Highlight top revenue opportunities across the showroom',
      ];
    }
    return [
      'Which of my leads should I prioritize calling first today?',
      'Draft a polite WhatsApp reminder for today’s test drive prospects',
      'Which Nova model best fits a buyer with a Rs. 12L-16L budget?',
    ];
  }, [activeRole]);

  const crmContext = useMemo(() => {
    const todaysTDs = visibleTestDrives.filter((td) => isSameLocalDay(td.scheduledAt));
    const pendingDiscounts = visibleDeals.filter((d) => d.discountStatus === 'Pending Approval');
    return {
      operator: { name: currentUser.name, role: activeRole },
      summary: {
        visibleLeadsCount: visibleLeads.length,
        qualifiedLeadsCount: visibleLeads.filter((l) => l.status === 'Qualified').length,
        openDealsCount: visibleDeals.filter(
          (d) => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost'
        ).length,
        openPipelineINR: formatINR(
          visibleDeals
            .filter((d) => d.stage !== 'Closed Won' && d.stage !== 'Closed Lost')
            .reduce((s, d) => s + d.finalValue, 0)
        ),
        todaysTestDrivesCount: todaysTDs.length,
        pendingDiscountApprovalsCount: pendingDiscounts.length,
        serviceVisitsCount: serviceVisits.length,
      },
      vehicles: vehicles.map((v) => ({
        name: v.name,
        fuelType: v.fuelType,
        price: formatINR(v.exShowroomPrice),
        stock: v.stock,
        waitingWeeks: v.waitingWeeks,
      })),
      topLeads: visibleLeads.slice(0, 10).map((l) => ({
        name: `${l.firstName} ${l.lastName}`,
        status: l.status,
        timeline: l.purchaseTimeline,
        model: getVehicleName(l.interestedModelId),
        source: l.source,
        owner: getUserName(l.ownerId),
      })),
      pendingDiscountDeals: pendingDiscounts.map((d) => ({
        dealName: d.dealName,
        exShowroom: formatINR(d.exShowroomPrice),
        discountRequested: formatINR(d.discountRequested),
        finalValue: formatINR(d.finalValue),
        owner: getUserName(d.ownerId),
      })),
      todaysTestDrives: todaysTDs.map((td) => ({
        prospect: td.prospectName,
        vehicle: getVehicleName(td.vehicleId),
        time: td.scheduledAt,
        executive: getUserName(td.ownerId),
      })),
      executives: users
        .filter((u) => u.role === 'Sales Executive')
        .map((u) => ({
          name: u.name,
          monthlyTarget: u.monthlyTarget,
          wonDeals: visibleDeals.filter((d) => d.ownerId === u.id && d.stage === 'Closed Won')
            .length,
        })),
    };
  }, [
    activeRole,
    currentUser.name,
    getUserName,
    getVehicleName,
    serviceVisits.length,
    users,
    vehicles,
    visibleDeals,
    visibleLeads,
    visibleTestDrives,
  ]);

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const nextMessages: CopilotMessage[] = [...messages, { role: 'user', content: trimmed }];
    setMessages(nextMessages);
    setInput('');
    setError(null);
    setLoading(true);

    try {
      const reply = await askAICopilot(nextMessages, crmContext);
      setMessages((prev) => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach DriveIQ AI.');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#0A2540]/35 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-white h-full shadow-2xl border-l border-blue-100 flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 bg-[#0A2540] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#0B5FFF] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-bold leading-tight">DriveIQ AI Copilot</h2>
              <p className="text-[11px] text-blue-200 leading-tight">
                Grounded in {currentUser.name}&apos;s live {activeRole} data
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setError(null);
                }}
                className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 cursor-pointer"
                title="Clear conversation"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Close AI Copilot"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F4F8FF]/60">
          {messages.length === 0 && (
            <div className="space-y-4">
              <div className="bg-white rounded-2xl border border-blue-100 p-4 text-xs text-slate-600 leading-relaxed">
                <div className="flex items-center gap-2 font-semibold text-[#0A2540] mb-1.5">
                  <Bot className="w-4 h-4 text-[#0B5FFF]" />
                  Ask anything about your showroom pipeline
                </div>
                I can prioritize leads, review discount requests, compare vehicle inventory against demand, or draft customer WhatsApp &amp; email messages.
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-1">
                  Suggested Questions
                </div>
                {starterPrompts.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendPrompt(q)}
                    className="w-full text-left px-3.5 py-2.5 rounded-xl bg-white border border-blue-100 hover:border-[#0B5FFF] hover:bg-[#E8F1FF]/50 text-xs font-medium text-[#0A2540] transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                  m.role === 'user'
                    ? 'bg-[#0B5FFF] text-white'
                    : 'bg-white border border-blue-100 text-[#0A2540] shadow-2xs'
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border border-blue-100 rounded-2xl px-4 py-3 text-xs text-slate-500 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#0B5FFF] animate-spin" />
                Analyzing showroom records...
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendPrompt(input);
          }}
          className="p-3.5 bg-white border-t border-blue-100 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask DriveIQ AI about leads, deals, stock..."
            className="flex-1 px-3.5 py-2.5 text-xs bg-[#F4F8FF] border border-blue-100 rounded-xl focus:outline-none focus:bg-white focus:border-[#0B5FFF]"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-2.5 rounded-xl bg-[#0B5FFF] text-white hover:bg-[#094ACC] disabled:opacity-45 cursor-pointer"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
