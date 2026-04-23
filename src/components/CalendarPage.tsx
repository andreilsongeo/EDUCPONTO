import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, CheckSquare, Square, Edit2 } from 'lucide-react';
import { AppState, Period } from '../types';

const MARK_TYPES = [
  { id: 'dia_letivo', label: 'Dia Letivo', color: '#6366f1' },
  { id: 'sabado_letivo', label: 'Sábado Letivo', color: '#f59e0b' },
  { id: 'jornada_pedagogica', label: 'Jornada Pedagógica', color: '#8b5cf6' },
  { id: 'feriado', label: 'Feriado', color: '#ef4444' },
  { id: 'recesso', label: 'Recesso', color: '#64748b' },
  { id: 'evento', label: 'Evento', color: '#10b981' }
];

const MONTHS_PT = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const DAYS_OF_WEEK = ['DOM','SEG','TER','QUA','QUI','SEX','SÁB'];

export default function CalendarPage({ state }: { state: AppState }) {
  const [currentYear, setCurrentYear] = useState(state.activeCalendar?.year || 2025);
  const [currentMonth, setCurrentMonth] = useState(0);
  const [activeMarkType, setActiveMarkType] = useState('dia_letivo');
  const [saturdayModal, setSaturdayModal] = useState<{key: string, markType: string} | null>(null);
  const [periodType, setPeriodType] = useState('bimestre');
  const [editingPeriod, setEditingPeriod] = useState<{idx: number, period: Period} | null>(null);

  useEffect(() => {
    if (state.activeCalendar) {
      setCurrentYear(state.activeCalendar.year);
    }
  }, [state.activeCalendar?.id]);

  const dateKey = (y: number, m: number, d: number) => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;

  const firstDay = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const handleDayClick = (key: string, currentMark?: string) => {
    if (currentMark === activeMarkType) {
      const newMarks = { ...state.marks };
      delete newMarks[key];
      state.saveMarks(newMarks);
      if (activeMarkType === 'sabado_letivo') {
        const newEq = { ...state.saturdayEquivs };
        delete newEq[key];
        state.saveSaturdayEquivs(newEq);
      }
    } else {
      if (activeMarkType === 'sabado_letivo') {
        setSaturdayModal({ key, markType: activeMarkType });
      } else {
        state.saveMarks({ ...state.marks, [key]: activeMarkType });
      }
    }
  };

  const setSaturdayEquiv = (dayName: string) => {
    if (saturdayModal) {
      state.saveMarks({ ...state.marks, [saturdayModal.key]: saturdayModal.markType });
      state.saveSaturdayEquivs({ ...state.saturdayEquivs, [saturdayModal.key]: dayName });
      setSaturdayModal(null);
    }
  };

  const selectWeekdays = () => {
    const newMarks = { ...state.marks };
    for (let d = 1; d <= daysInMonth; d++) {
      const dow = new Date(currentYear, currentMonth, d).getDay();
      if (dow >= 1 && dow <= 5) {
        const key = dateKey(currentYear, currentMonth, d);
        if (!newMarks[key]) newMarks[key] = 'dia_letivo';
      }
    }
    state.saveMarks(newMarks);
  };

  const deselectWeekdays = () => {
    const newMarks = { ...state.marks };
    for (let d = 1; d <= daysInMonth; d++) {
      const dow = new Date(currentYear, currentMonth, d).getDay();
      if (dow >= 1 && dow <= 5) {
        const key = dateKey(currentYear, currentMonth, d);
        delete newMarks[key];
      }
    }
    state.saveMarks(newMarks);
  };

  // Stats
  const monthMarkCount: Record<string, number> = {};
  for (let d = 1; d <= daysInMonth; d++) {
    const mark = state.marks[dateKey(currentYear, currentMonth, d)];
    if (mark) monthMarkCount[mark] = (monthMarkCount[mark] || 0) + 1;
  }
  const diasLetivos = (monthMarkCount['dia_letivo'] || 0) + (monthMarkCount['sabado_letivo'] || 0);

  const yearCounts: Record<string, number> = {};
  Object.entries(state.marks).forEach(([k, v]) => {
    if (k.startsWith(String(currentYear))) yearCounts[v] = (yearCounts[v] || 0) + 1;
  });
  const totalLetivos = (yearCounts['dia_letivo'] || 0) + (yearCounts['sabado_letivo'] || 0);

  const dayCounts = { segunda: 0, terca: 0, quarta: 0, quinta: 0, sexta: 0, sabado: 0 };
  const dayNameMap: Record<number, keyof typeof dayCounts> = { 1: 'segunda', 2: 'terca', 3: 'quarta', 4: 'quinta', 5: 'sexta', 6: 'sabado' };
  
  for (let m = 0; m < 12; m++) {
    const dim = new Date(currentYear, m + 1, 0).getDate();
    for (let d = 1; d <= dim; d++) {
      const key = dateKey(currentYear, m, d);
      const mark = state.marks[key];
      const dow = new Date(currentYear, m, d).getDay();
      if (mark === 'dia_letivo' && dow >= 1 && dow <= 5) {
        dayCounts[dayNameMap[dow]]++;
      } else if (mark === 'sabado_letivo' && dow === 6) {
        dayCounts['sabado']++;
        const refDay = state.saturdayEquivs[key] as keyof typeof dayCounts;
        if (refDay && dayCounts[refDay] !== undefined) dayCounts[refDay]++;
      }
    }
  }

  // Periods
  const getDefaultPeriodDates = (type: string): Period[] => {
    const y = state.activeCalendar?.year || currentYear;
    if (type === 'bimestre') return [
      { name: '1º Bimestre', start: `${y}-01-01T00:00:00.000Z`, end: `${y}-02-28T00:00:00.000Z` },
      { name: '2º Bimestre', start: `${y}-03-01T00:00:00.000Z`, end: `${y}-04-30T00:00:00.000Z` },
      { name: '3º Bimestre', start: `${y}-05-01T00:00:00.000Z`, end: `${y}-06-30T00:00:00.000Z` },
      { name: '4º Bimestre', start: `${y}-07-01T00:00:00.000Z`, end: `${y}-08-31T00:00:00.000Z` },
    ];
    if (type === 'trimestre') return [
      { name: '1º Trimestre', start: `${y}-01-01T00:00:00.000Z`, end: `${y}-03-31T00:00:00.000Z` },
      { name: '2º Trimestre', start: `${y}-04-01T00:00:00.000Z`, end: `${y}-06-30T00:00:00.000Z` },
      { name: '3º Trimestre', start: `${y}-07-01T00:00:00.000Z`, end: `${y}-09-30T00:00:00.000Z` },
    ];
    if (type === 'semestre') return [
      { name: '1º Semestre', start: `${y}-01-01T00:00:00.000Z`, end: `${y}-06-30T00:00:00.000Z` },
      { name: '2º Semestre', start: `${y}-07-01T00:00:00.000Z`, end: `${y}-12-31T00:00:00.000Z` },
    ];
    return [{ name: 'Ano Letivo', start: `${y}-01-01T00:00:00.000Z`, end: `${y}-12-31T00:00:00.000Z` }];
  };

  const getPeriodDates = () => {
    const key = `periods_${periodType}_${state.activeCalendar?.year || currentYear}`;
    return state.periodConfigs[key] || getDefaultPeriodDates(periodType);
  };

  const periods = getPeriodDates();

  const countDaysInPeriod = (start: string, end: string) => {
    let count = 0;
    const current = new Date(start);
    const endDate = new Date(end);
    while (current <= endDate) {
      const key = dateKey(current.getFullYear(), current.getMonth(), current.getDate());
      const mark = state.marks[key];
      if (mark === 'dia_letivo' || mark === 'sabado_letivo') count++;
      current.setDate(current.getDate() + 1);
    }
    return count;
  };

  const savePeriod = (idx: number, start: string, end: string) => {
    const newPeriods = [...periods];
    newPeriods[idx] = { ...newPeriods[idx], start: new Date(start + 'T00:00:00').toISOString(), end: new Date(end + 'T00:00:00').toISOString() };
    const key = `periods_${periodType}_${currentYear}`;
    state.savePeriodConfigs({ ...state.periodConfigs, [key]: newPeriods });
    setEditingPeriod(null);
  };

  return (
    <div className="h-full flex fade-in">
      {/* Left: Calendar */}
      <div className="flex-1 p-5 overflow-auto">
        <div className="flex flex-wrap gap-2 mb-4">
          {MARK_TYPES.map(mt => (
            <button
              key={mt.id}
              onClick={() => setActiveMarkType(mt.id)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all border-2"
              style={{
                borderColor: mt.id === activeMarkType ? mt.color : 'transparent',
                backgroundColor: mt.id === activeMarkType ? mt.color + '30' : 'rgba(51,65,85,0.5)',
                color: mt.id === activeMarkType ? mt.color : '#94a3b8'
              }}
            >
              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: mt.color }}></span>
              {mt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between mb-3">
          <button onClick={() => {
            if (currentMonth === 0) { setCurrentMonth(11); setCurrentYear(y => y - 1); }
            else setCurrentMonth(m => m - 1);
          }} className="p-1.5 rounded-lg hover:bg-slate-800 transition">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-center">
            <h2 className="text-xl font-bold text-white">{MONTHS_PT[currentMonth]} {currentYear}</h2>
            <div className="text-xs text-slate-400 mt-0.5 font-mono">
              {diasLetivos} dias letivos • {monthMarkCount['feriado'] || 0} feriados • {monthMarkCount['evento'] || 0} eventos
            </div>
          </div>
          <button onClick={() => {
            if (currentMonth === 11) { setCurrentMonth(0); setCurrentYear(y => y + 1); }
            else setCurrentMonth(m => m + 1);
          }} className="p-1.5 rounded-lg hover:bg-slate-800 transition">
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 mb-1">
          {DAYS_OF_WEEK.map(d => (
            <div key={d} className="text-center text-[10px] font-semibold text-slate-500 py-1">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} className="pointer-events-none opacity-0 min-h-[48px]"></div>
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const d = i + 1;
            const key = dateKey(currentYear, currentMonth, d);
            const dow = new Date(currentYear, currentMonth, d).getDay();
            const markType = state.marks[key];
            const mt = MARK_TYPES.find(m => m.id === markType);

            return (
              <div
                key={d}
                onClick={() => handleDayClick(key, markType)}
                className="rounded-lg flex flex-col items-center justify-center py-2 cursor-pointer transition-all hover:scale-105 hover:z-10"
                style={{
                  minHeight: '48px',
                  backgroundColor: mt ? mt.color + '35' : (dow === 0 ? 'rgba(51,65,85,0.3)' : 'rgba(30,41,59,0.5)'),
                  borderLeft: mt ? `3px solid ${mt.color}` : ''
                }}
              >
                <span className={`text-sm font-medium ${dow === 0 ? 'text-slate-500' : 'text-slate-200'}`}>{d}</span>
                {mt && <span className="text-[8px] mt-0.5 truncate max-w-full px-1" style={{ color: mt.color }}>{mt.label.split(' ')[0]}</span>}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-slate-800">
          <button onClick={selectWeekdays} className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition flex items-center gap-1.5">
            <CheckSquare className="w-3 h-3" /> Selecionar Dias Úteis
          </button>
          <button onClick={deselectWeekdays} className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition flex items-center gap-1.5">
            <Square className="w-3 h-3" /> Limpar Dias Úteis
          </button>
        </div>

        <div className="mt-4 pt-3 border-t border-slate-800">
          <h3 className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wider">Contagem de Dias — {currentYear}</h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {Object.entries(dayCounts).map(([day, count]) => (
              <div key={day} className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-slate-800/50 border border-slate-700/50">
                <span className="text-slate-400 capitalize">{day.replace('terca', 'Terça').replace('sabado', 'Sábado')}</span>
                <span className="font-mono font-semibold text-indigo-400">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Stats + Agenda */}
      <div className="w-72 border-l border-slate-800 bg-slate-900/50 p-4 overflow-auto shrink-0">
        <h3 className="text-sm font-semibold text-slate-400 mb-3">Resumo do Ano</h3>
        <div className="space-y-2 mb-5">
          {MARK_TYPES.map(mt => (
            <div key={mt.id} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ backgroundColor: mt.color }}></span>
                <span className="text-xs text-slate-300">{mt.label}</span>
              </div>
              <span className="font-mono text-xs font-semibold" style={{ color: mt.color }}>{yearCounts[mt.id] || 0}</span>
            </div>
          ))}
          <div className="pt-2 mt-2 border-t border-slate-700 flex justify-between">
            <span className="text-xs font-semibold text-slate-300">Total Dias Letivos</span>
            <span className="font-mono text-xs font-bold text-indigo-400">{totalLetivos}</span>
          </div>
        </div>

        <h3 className="text-sm font-semibold text-slate-400 mb-3">Períodos</h3>
        <div className="mb-4">
          <label className="block text-xs text-slate-500 mb-2">Tipo de Período</label>
          <select value={periodType} onChange={e => setPeriodType(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-500 text-slate-200">
            <option value="bimestre">Bimestres</option>
            <option value="trimestre">Trimestres</option>
            <option value="semestre">Semestres</option>
            <option value="ano">Ano</option>
          </select>
        </div>
        <div className="space-y-2 mb-5 text-xs">
          {periods.map((p, idx) => {
            const start = new Date(p.start);
            const end = new Date(p.end);
            const startStr = `${String(start.getDate()).padStart(2,'0')}/${String(start.getMonth() + 1).padStart(2,'0')}`;
            const endStr = `${String(end.getDate()).padStart(2,'0')}/${String(end.getMonth() + 1).padStart(2,'0')}`;
            return (
              <div key={idx} className="bg-slate-800/50 rounded-lg p-2.5 border border-slate-700/50">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-300">{p.name}</span>
                  <span className="font-mono text-xs font-bold text-indigo-400">{countDaysInPeriod(p.start, p.end)}</span>
                </div>
                <div className="text-[10px] text-slate-500 flex items-center gap-1 cursor-pointer hover:text-slate-300 transition" onClick={() => setEditingPeriod({idx, period: p})}>
                  <Edit2 className="w-2.5 h-2.5" />
                  <span>{startStr} a {endStr}</span>
                </div>
              </div>
            );
          })}
        </div>

        <h3 className="text-sm font-semibold text-slate-400 mb-3">Agenda do Mês</h3>
        <div className="space-y-1.5 text-xs">
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const d = i + 1;
            const key = dateKey(currentYear, currentMonth, d);
            const mark = state.marks[key];
            if (mark && mark !== 'dia_letivo') {
              const mt = MARK_TYPES.find(m => m.id === mark);
              return mt && (
                <div key={d} className="flex items-center gap-2 px-2 py-1.5 rounded-lg" style={{ backgroundColor: mt.color + '15' }}>
                  <span className="font-mono text-xs font-medium" style={{ color: mt.color }}>{String(d).padStart(2,'0')}</span>
                  <span className="text-xs text-slate-300">{mt.label}</span>
                </div>
              );
            }
            return null;
          })}
        </div>
      </div>

      {/* Modals */}
      {saturdayModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 w-96 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">Equivalência de Dia Letivo</h3>
            <p className="text-sm text-slate-400 mb-4">Este sábado será contabilizado como qual dia da semana?</p>
            <div className="space-y-2 mb-6">
              {['segunda', 'terca', 'quarta', 'quinta', 'sexta'].map(day => (
                <button key={day} onClick={() => setSaturdayEquiv(day)} className="w-full text-left px-4 py-2.5 rounded-lg hover:bg-slate-800 transition text-slate-300 capitalize">
                  <span className="font-medium">{day.replace('terca', 'Terça')}</span>
                </button>
              ))}
            </div>
            <button onClick={() => setSaturdayModal(null)} className="w-full px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm transition text-white">Cancelar</button>
          </div>
        </div>
      )}

      {editingPeriod && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 w-80 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">{editingPeriod.period.name}</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              savePeriod(editingPeriod.idx, fd.get('start') as string, fd.get('end') as string);
            }}>
              <div className="space-y-3 mb-6">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Data de Início</label>
                  <input name="start" type="date" defaultValue={editingPeriod.period.start.split('T')[0]} required className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Data de Fim</label>
                  <input name="end" type="date" defaultValue={editingPeriod.period.end.split('T')[0]} required className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium transition text-white">Salvar</button>
                <button type="button" onClick={() => setEditingPeriod(null)} className="flex-1 px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm transition text-white">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
