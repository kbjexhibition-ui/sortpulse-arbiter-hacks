import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Moon,
  Plus,
  Search,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { classifyWasteLine, SAMPLE_BATCHES, type WasteItem, type WasteStream } from './lib/wasteEngine';

const STREAMS: Array<'All' | WasteStream> = ['All', 'Recycle', 'Compost', 'Donate', 'E-Waste', 'Landfill'];

export default function App() {
  const [dark, setDark] = useState(false);
  const [activeStream, setActiveStream] = useState<'All' | WasteStream>('All');
  const [search, setSearch] = useState('');
  const [batchText, setBatchText] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [items, setItems] = useState<WasteItem[]>(() =>
    SAMPLE_BATCHES['Campus Lab & Event']
      .map((line) => classifyWasteLine(line, 'campus_event_audit.csv'))
      .filter((x): x is WasteItem => Boolean(x))
  );

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const okStream = activeStream === 'All' || item.stream === activeStream;
      const okSearch =
        !search.trim() ||
        `${item.name} ${item.material} ${item.stream}`.toLowerCase().includes(search.toLowerCase());
      return okStream && okSearch;
    });
  }, [items, activeStream, search]);

  const metrics = useMemo(() => {
    const totalKg = items.reduce((s, i) => s + i.weightKg, 0);
    const divertedKg = items.filter((i) => i.stream !== 'Landfill').reduce((s, i) => s + i.weightKg, 0);
    const co2Kg = items.reduce((s, i) => s + i.co2SavedKg, 0);
    const highContam = items.filter((i) => i.contaminationRisk === 'High').length;
    const rate = totalKg > 0 ? Math.round((divertedKg / totalKg) * 100) : 0;

    const byStream: Record<WasteStream, number> = {
      Recycle: 0,
      Compost: 0,
      Donate: 0,
      'E-Waste': 0,
      Landfill: 0,
    };
    items.forEach((i) => {
      byStream[i.stream] += i.weightKg;
    });

    return {
      totalKg: Number(totalKg.toFixed(2)),
      divertedKg: Number(divertedKg.toFixed(2)),
      co2Kg: Number(co2Kg.toFixed(2)),
      rate,
      highContam,
      byStream,
    };
  }, [items]);

  const selected = useMemo(
    () => items.find((i) => i.id === selectedId) ?? filtered[0] ?? null,
    [items, selectedId, filtered]
  );

  const handleAddLines = (raw: string, source = 'Manual Batch') => {
    const parsed = raw
      .split(/\r?\n|,/)
      .map((line) => classifyWasteLine(line, source))
      .filter((x): x is WasteItem => Boolean(x));
    if (parsed.length === 0) return;
    setItems((prev) => [...parsed, ...prev]);
    setSelectedId(parsed[0].id);
    setBatchText('');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    handleAddLines(text, file.name);
    e.target.value = '';
  };

  const toggleCheck = (id: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, checked: !i.checked } : i)));
  };

  const deleteChecked = () => {
    setItems((prev) => prev.filter((i) => !i.checked));
  };

  const exportCsv = () => {
    const header = 'Item,Material,Stream,Weight_kg,CO2e_Saved_kg,Contamination_Risk,Action_Note';
    const rows = items.map(
      (i) =>
        `"${i.name.replace(/"/g, '""')}","${i.material}","${i.stream}",${i.weightKg},${i.co2SavedKg},"${i.contaminationRisk}","${i.actionNote.replace(/"/g, '""')}"`
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([[header, ...rows].join('\n')], { type: 'text/csv' }));
    a.download = 'sortpulse-diversion-audit.csv';
    a.click();
  };

  const checkedCount = items.filter((i) => i.checked).length;

  return (
    <div className={dark ? 'dark' : ''}>
      <div className="min-h-screen flex flex-col bg-white dark:bg-[#0d0d0f] text-neutral-900 dark:text-neutral-100 font-sans">
        {/* 48px Minimal Top Header (Dovetail / Hex Style) */}
        <header className="h-12 border-b border-neutral-200 dark:border-neutral-800 px-4 flex items-center justify-between bg-white dark:bg-[#111113] shrink-0">
          <div className="flex items-center gap-3 text-xs">
            <span className="font-semibold text-sm tracking-tight">SortPulse</span>
            <span className="text-neutral-300 dark:text-neutral-700">/</span>
            <span className="text-neutral-500 dark:text-neutral-400">Waste Diversion Audit</span>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-neutral-500 pl-1">
              <span className="relative inline-flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00E65C] dark:bg-[#00FF66] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00DC5A] dark:bg-[#00FF66]" />
              </span>
              EPA WARM Model
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-600 dark:text-neutral-300 hover:border-neutral-400">
              <Upload className="w-3.5 h-3.5" />
              Import CSV/TXT
              <input type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
            </label>
            <button
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-600 dark:text-neutral-300 hover:border-neutral-400"
            >
              <Download className="w-3.5 h-3.5" />
              Export
            </button>
            <button
              onClick={() => setDark((v) => !v)}
              className="p-1.5 rounded-md border border-neutral-200 dark:border-neutral-800 text-neutral-500"
              aria-label="Toggle theme"
            >
              {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </header>

        {/* Clean 3-Pane Dovetail + Hex Layout */}
        <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh-3rem)]">
          {/* LEFT: Stream Navigation & Presets (Dovetail left sidebar) */}
          <aside className="lg:col-span-2 border-r border-neutral-200 dark:border-neutral-800 p-3 space-y-5 bg-white dark:bg-[#111113]">
            <div>
              <div className="px-2.5 mb-2 text-[11px] font-medium text-neutral-400 uppercase tracking-wider">Streams</div>
              <div className="space-y-0.5">
                {STREAMS.map((st) => {
                  const count = st === 'All' ? items.length : items.filter((i) => i.stream === st).length;
                  const active = activeStream === st;
                  return (
                    <button
                      key={st}
                      onClick={() => setActiveStream(st)}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs transition ${
                        active
                          ? 'bg-[#00E5F5]/20 dark:bg-[#00F0FF]/15 text-[#008C9E] dark:text-[#00F0FF] font-semibold'
                          : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/60'
                      }`}
                    >
                      <span>{st}</span>
                      <span className="font-mono text-[11px] opacity-75">{count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="px-2.5 mb-2 text-[11px] font-medium text-neutral-400 uppercase tracking-wider">Load Batch</div>
              <div className="space-y-1">
                {Object.entries(SAMPLE_BATCHES).map(([label, lines]) => (
                  <button
                    key={label}
                    onClick={() => {
                      const next = lines
                        .map((l) => classifyWasteLine(l, `${label.toLowerCase().replace(/\s+/g, '_')}.csv`))
                        .filter((x): x is WasteItem => Boolean(x));
                      setItems(next);
                      setSelectedId(next[0]?.id ?? null);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-md text-xs border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:border-[#00D4E5] dark:hover:border-[#00F0FF]"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* CENTER: KPI Strip + Bar Breakdown + Classification List (Hex + Dovetail) */}
          <section className="lg:col-span-6 border-r border-neutral-200 dark:border-neutral-800 p-5 flex flex-col gap-5 bg-[#fafafa] dark:bg-[#0d0d0f]">
            {/* Minimal Single-Value KPI Cards (Hex pattern) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Diversion Rate', value: `${metrics.rate}%`, sub: `${metrics.divertedKg} / ${metrics.totalKg} kg` },
                { label: 'CO2e Avoided', value: `${metrics.co2Kg} kg`, sub: 'EPA WARM est.' },
                { label: 'Items Audited', value: `${items.length}`, sub: 'Classified live' },
                { label: 'Contam. Alerts', value: `${metrics.highContam}`, sub: 'Wish-cycling traps' },
              ].map((k) => (
                <div key={k.label} className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141416] p-3.5">
                  <div className="text-[11px] text-neutral-500">{k.label}</div>
                  <div className="text-xl font-semibold tracking-tight mt-1 font-mono">{k.value}</div>
                  <div className="text-[11px] text-neutral-400 mt-0.5">{k.sub}</div>
                </div>
              ))}
            </div>

            {/* Minimal Stream Bar Chart */}
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141416] p-4">
              <div className="flex items-center justify-between text-xs mb-3">
                <span className="font-medium">Mass Distribution by Stream (kg)</span>
                <span className="text-[11px] font-mono text-neutral-400">Total {metrics.totalKg} kg</span>
              </div>
              <div className="space-y-2">
                {(['Donate', 'Recycle', 'Compost', 'E-Waste', 'Landfill'] as WasteStream[]).map((st) => {
                  const val = metrics.byStream[st];
                  const pct = metrics.totalKg > 0 ? Math.max(2, Math.round((val / metrics.totalKg) * 100)) : 0;
                  return (
                    <div key={st} className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-2 text-neutral-500 text-[11px]">{st}</span>
                      <div className="col-span-8 h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${
                            st === 'Landfill' ? 'bg-neutral-400 dark:bg-neutral-600' : 'bg-[#00D4E5] dark:bg-[#00F0FF]'
                          }`}
                          style={{ width: `${val > 0 ? pct : 0}%` }}
                        />
                      </div>
                      <span className="col-span-2 text-right font-mono text-[11px] text-neutral-500">
                        {val.toFixed(2)} kg
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Item Input + Search */}
            <div className="flex flex-col sm:flex-row gap-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddLines(batchText);
                }}
                className="flex-1 flex gap-2"
              >
                <input
                  type="text"
                  value={batchText}
                  onChange={(e) => setBatchText(e.target.value)}
                  placeholder="Add item (e.g., 2x Greasy Pizza Box, Thermal Receipt, Lithium Battery)..."
                  className="flex-1 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141416] px-3 py-2 text-xs focus:outline-none focus:border-[#00D4E5]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#00E5F5] hover:bg-[#00D2E2] dark:bg-[#00F0FF] text-neutral-950 text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Triage
                </button>
              </form>
              <div className="relative sm:w-48">
                <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter..."
                  className="w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141416] pl-8 pr-3 py-2 text-xs focus:outline-none"
                />
              </div>
            </div>

            {/* Clean Classification Checklist (Dovetail pattern) */}
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141416] divide-y divide-neutral-100 dark:divide-neutral-800 overflow-hidden">
              {filtered.map((item) => {
                const isSel = selected?.id === item.id;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`flex items-center justify-between gap-3 px-4 py-3 text-xs cursor-pointer transition ${
                      isSel ? 'bg-neutral-50 dark:bg-neutral-900/80' : 'hover:bg-neutral-50/70 dark:hover:bg-neutral-900/40'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleCheck(item.id);
                        }}
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                          item.checked
                            ? 'bg-[#00E5F5] border-[#00D4E5] text-neutral-950'
                            : 'border-neutral-300 dark:border-neutral-700'
                        }`}
                      >
                        {item.checked && <Check className="w-3 h-3" />}
                      </button>
                      <div className="min-w-0">
                        <div className="font-medium truncate">{item.name}</div>
                        <div className="text-[11px] text-neutral-400 truncate">{item.material}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-[11px] text-neutral-500">{item.weightKg} kg</span>
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                          item.stream === 'Landfill'
                            ? 'border-neutral-200 dark:border-neutral-700 text-neutral-500'
                            : 'border-[#00D4E5]/40 dark:border-[#00F0FF]/40 text-neutral-800 dark:text-neutral-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            item.contaminationRisk === 'High'
                              ? 'bg-neutral-900 dark:bg-white'
                              : item.stream === 'Landfill'
                              ? 'bg-neutral-400'
                              : 'bg-[#00DC5A] dark:bg-[#00FF66]'
                          }`}
                        />
                        {item.stream}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {checkedCount > 0 && (
              <div className="flex items-center justify-between rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#141416] px-3.5 py-2 text-xs">
                <span>{checkedCount} selected</span>
                <button onClick={deleteChecked} className="inline-flex items-center gap-1 text-neutral-600 hover:text-neutral-900 dark:text-neutral-300">
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </button>
              </div>
            )}
          </section>

          {/* RIGHT: Clean Item Detail & Routing Guidance (Dovetail right pane) */}
          <aside className="lg:col-span-4 p-5 bg-white dark:bg-[#111113] flex flex-col gap-4">
            {selected ? (
              <>
                <div className="pb-4 border-b border-neutral-200 dark:border-neutral-800">
                  <div className="text-[11px] font-mono text-neutral-400">{selected.source}</div>
                  <h2 className="text-base font-semibold mt-1">{selected.name}</h2>
                  <div className="mt-2 flex items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded bg-[#00E5F5]/20 dark:bg-[#00F0FF]/15 text-[#008C9E] dark:text-[#00F0FF] font-semibold">
                      {selected.stream}
                    </span>
                    <span className="text-neutral-500">{selected.material}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3">
                    <div className="text-[11px] text-neutral-400">Weight</div>
                    <div className="font-mono font-semibold text-sm mt-0.5">{selected.weightKg} kg</div>
                  </div>
                  <div className="rounded-lg border border-neutral-200 dark:border-neutral-800 p-3">
                    <div className="text-[11px] text-neutral-400">CO2e Saved</div>
                    <div className="font-mono font-semibold text-sm mt-0.5">{selected.co2SavedKg} kg</div>
                  </div>
                </div>

                <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Sorting & Contamination Rule</span>
                    <span className="text-[11px] font-mono text-neutral-500">
                      Risk: {selected.contaminationRisk}
                    </span>
                  </div>
                  <p className="text-neutral-600 dark:text-neutral-300 leading-relaxed">{selected.actionNote}</p>
                </div>

                <div className="mt-auto pt-4 border-t border-neutral-200 dark:border-neutral-800 text-[11px] text-neutral-400 leading-relaxed">
                  SortPulse runs 100% locally in your browser using deterministic EPA WARM diversion factors and wish-cycling contamination detection.
                </div>
              </>
            ) : (
              <div className="text-xs text-neutral-400">Select an item to inspect disposal and diversion rules.</div>
            )}
          </aside>
        </main>
      </div>
    </div>
  );
}
