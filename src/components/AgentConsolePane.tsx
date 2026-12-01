import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  MapPin,
  Navigation,
  Play,
  Send,
  ShieldAlert,
} from 'lucide-react';
import React, { useState } from 'react';
import type {
  ActionPlanItem,
  AgentStep,
  CommanderMessage,
  PriorityRank,
} from '../types/mission';

interface AgentConsolePaneProps {
  pipelineSteps: AgentStep[];
  isPipelineRunning: boolean;
  onRerunPipeline: () => void;
  actionPlan: ActionPlanItem[];
  onApproveDispatch: (actionId: string) => void;
  onFocusDetection: (detectionId: string) => void;
  messages: CommanderMessage[];
  onSendCommanderQuery: (query: string) => void;
}

const PRIORITY_STYLES: Record<
  PriorityRank,
  { badge: string; border: string }
> = {
  P1: {
    badge: 'bg-rose-600 text-white',
    border: 'border-rose-500/40',
  },
  P2: {
    badge: 'bg-amber-500 text-slate-950',
    border: 'border-amber-500/40',
  },
  P3: {
    badge: 'bg-cyan-500 text-slate-950',
    border: 'border-cyan-500/40',
  },
};

const QUICK_QUERIES = [
  'Re-prioritize if Boat #2 is unavailable',
  'Fastest route to District General Hospital?',
  'Check peak SAR flood water depth',
];

export const AgentConsolePane: React.FC<AgentConsolePaneProps> = ({
  pipelineSteps,
  isPipelineRunning,
  onRerunPipeline,
  actionPlan,
  onApproveDispatch,
  onFocusDetection,
  messages,
  onSendCommanderQuery,
}) => {
  const [expandedStepId, setExpandedStepId] = useState<string>('agent-commander');
  const [queryInput, setQueryInput] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = queryInput.trim();
    if (!trimmed) return;
    onSendCommanderQuery(trimmed);
    setQueryInput('');
  };

  return (
    <section
      aria-label="Agentic AI Orchestration and Explainable Response Console"
      className="flex flex-col bg-[#0B0F17] border border-slate-800 rounded-md overflow-hidden h-full min-h-[540px]"
    >
      {/* Pane Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-[#0E1420] shrink-0">
        <div className="min-w-0">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-200 truncate">
            Agentic AI Orchestration & Response Console
          </h2>
          <p className="text-[11px] font-mono text-slate-400 truncate">
            4-Agent Reasoning Pipeline · Explainable Dispatch
          </p>
        </div>

        <button
          type="button"
          onClick={onRerunPipeline}
          disabled={isPipelineRunning}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#162032] hover:bg-slate-800 disabled:opacity-50 border border-slate-700 text-cyan-300 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Play className="w-3 h-3" />
          <span>{isPipelineRunning ? 'Running...' : 'Re-run Agents'}</span>
        </button>
      </div>

      {/* Scrollable Body: Pipeline + Action Plan */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* 4-Agent Pipeline Tracker */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              Live 4-Agent Pipeline Tracker
            </h3>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {pipelineSteps.filter((s) => s.status === 'completed').length}/
              {pipelineSteps.length} Complete
            </span>
          </div>

          <div className="space-y-1.5">
            {pipelineSteps.map((step) => {
              const isExpanded = expandedStepId === step.id;
              return (
                <div
                  key={step.id}
                  className="bg-[#090D14] border border-slate-800 rounded overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedStepId(isExpanded ? '' : step.id)
                    }
                    className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-900/70 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <span className="text-[11px] font-mono text-cyan-400 shrink-0">
                        0{step.order}.
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-slate-100 truncate">
                          {step.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {step.subtitle}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 font-mono text-[10px] tabular-nums">
                      <span className="text-slate-400">
                        {step.durationMs.toFixed(1)} ms
                      </span>
                      {step.status === 'completed' ? (
                        <span className="text-emerald-400 font-semibold">
                          DONE
                        </span>
                      ) : step.status === 'running' ? (
                        <span className="text-amber-300 font-semibold">
                          ACTIVE
                        </span>
                      ) : (
                        <span className="text-slate-500">WAIT</span>
                      )}
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-3 pb-2.5 pt-1 border-t border-slate-800/80 bg-[#070A10] space-y-1">
                      {step.logs.map((line, i) => (
                        <div
                          key={i}
                          className="text-[11px] font-mono text-slate-300 leading-snug flex gap-1.5"
                        >
                          <span className="text-cyan-500 shrink-0">›</span>
                          <span>{line}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Ranked Explainable Action Plan Cards */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              Explainable Action Plan
            </h3>
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {actionPlan.filter((a) => a.dispatched).length}/
              {actionPlan.length} Dispatched
            </span>
          </div>

          <div className="space-y-2.5">
            {actionPlan.map((item) => {
              const pStyle = PRIORITY_STYLES[item.priority];
              return (
                <article
                  key={item.id}
                  className={`bg-[#0E1420] border rounded p-3 space-y-2 ${
                    item.dispatched
                      ? 'border-emerald-600/50'
                      : pStyle.border
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 ${pStyle.badge}`}
                      >
                        {item.priority}
                      </span>
                      <h4 className="text-xs font-semibold text-slate-100 leading-snug">
                        {item.targetSummary}
                      </h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => onFocusDetection(item.targetDetectionId)}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-mono text-cyan-300 shrink-0 cursor-pointer"
                      title="Inspect target on GIS Map"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>{item.targetDetectionId}</span>
                    </button>
                  </div>

                  {/* Spatial Reasoning */}
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {item.spatialReasoning}
                  </p>

                  {/* Metrics Line */}
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] font-mono text-slate-400 tabular-nums pt-0.5">
                    <span className="text-sky-300">
                      Depth: {item.waterDepthM.toFixed(2)}m
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.nearestFacility} ({item.nearestDistanceM}m)
                    </span>
                  </div>

                  {/* Recommended Unit & Dispatch Action */}
                  <div className="pt-2 border-t border-slate-800/90 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-medium text-cyan-200 flex items-center gap-1.5 min-w-0">
                      <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span className="truncate">{item.recommendedUnit}</span>
                    </div>

                    {item.dispatched ? (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-950/70 border border-emerald-600/60 text-emerald-300 text-[11px] font-mono font-semibold shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>DISPATCHED</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onApproveDispatch(item.id)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 active:bg-cyan-700 text-slate-950 text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
                      >
                        <Navigation className="w-3 h-3" />
                        <span>Approve & Dispatch</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Ask Commander Agent Console */}
      <div className="border-t border-slate-800 bg-[#090D14] p-3 space-y-2 shrink-0">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            Ask Commander Agent
          </span>
          <span className="text-[10px] font-mono text-slate-400">
            Dynamic Re-Tasking Ready
          </span>
        </div>

        {/* Conversation Log */}
        <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded px-2.5 py-1.5 text-[11px] leading-relaxed ${
                msg.sender === 'operator'
                  ? 'bg-[#162032] text-slate-100 ml-4'
                  : 'bg-[#0E1624] border border-slate-800 text-slate-200 mr-2'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-0.5 text-[10px] font-mono text-slate-400">
                <span
                  className={
                    msg.sender === 'commander'
                      ? 'text-cyan-400 font-semibold'
                      : 'text-slate-300'
                  }
                >
                  {msg.sender === 'commander'
                    ? 'COMMANDER AGENT'
                    : 'OPERATOR'}
                </span>
                <span>{msg.timestamp}</span>
              </div>
              <p>{msg.text}</p>
              {msg.appliedAction && (
                <div className="mt-1 text-[10px] font-mono text-emerald-400">
                  Plan Updated: {msg.appliedAction}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Quick Simulation Suggestions */}
        <div className="flex flex-wrap gap-1.5">
          {QUICK_QUERIES.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onSendCommanderQuery(q)}
              className="px-2 py-0.5 rounded bg-[#111827] hover:bg-slate-800 border border-slate-800 text-[10px] font-mono text-cyan-300 transition-colors cursor-pointer truncate max-w-full"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Command Input */}
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="e.g., Re-prioritize if Boat #2 is unavailable"
            aria-label="Ask Commander Agent"
            className="flex-1 min-w-0 bg-[#0F1623] border border-slate-700 focus:border-cyan-400 rounded px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-slate-950 text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </section>
  );
};
