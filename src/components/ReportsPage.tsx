import { useState, useMemo } from 'react';
import { FileText, Printer, Download, LayoutGrid, Users, Calendar as CalendarIcon, Clock } from 'lucide-react';
import { AppState, Period } from '../types';
import LivroPontoCompleto from './LivroPontoCompleto';
import { BookOpen } from 'lucide-react';

const DAYS_OF_WEEK = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const WEEKDAYS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MONTHS_PT = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

const MARK_TYPES = [
  { id: 'dia_letivo', label: 'Dia Letivo', color: '#6366f1' },
  { id: 'sabado_letivo', label: 'Sábado Letivo', color: '#f59e0b' },
  { id: 'jornada_pedagogica', label: 'Jornada Pedagógica', color: '#8b5cf6' },
  { id: 'feriado', label: 'Feriado', color: '#ef4444' },
  { id: 'recesso', label: 'Recesso', color: '#64748b' },
  { id: 'evento', label: 'Evento', color: '#10b981' }
];

export default function ReportsPage({ state }: { state: AppState }) {
  const [reportType, setReportType] = useState('folha_ponto');
  const [profId, setProfId] = useState('');
  const [turmaId, setTurmaId] = useState('');
  const [periodType, setPeriodType] = useState('bimestre');
  const [periodoIniIdx, setPeriodoIniIdx] = useState(0);
  const [periodoFimIdx, setPeriodoFimIdx] = useState(0);
  const [reportData, setReportData] = useState<any>(null);

  const currentYear = state.activeCalendar?.year || 2025;

  const periods = useMemo(() => {
    const key = `periods_${periodType}_${currentYear}`;
    if (state.periodConfigs[key]) return state.periodConfigs[key];
    const y = currentYear;
    if (periodType === 'bimestre') return [
      { name: '1º Bimestre', start: `${y}-01-01T00:00:00.000Z`, end: `${y}-02-28T00:00:00.000Z` },
      { name: '2º Bimestre', start: `${y}-03-01T00:00:00.000Z`, end: `${y}-04-30T00:00:00.000Z` },
      { name: '3º Bimestre', start: `${y}-05-01T00:00:00.000Z`, end: `${y}-06-30T00:00:00.000Z` },
      { name: '4º Bimestre', start: `${y}-07-01T00:00:00.000Z`, end: `${y}-08-31T00:00:00.000Z` },
    ];
    if (periodType === 'trimestre') return [
      { name: '1º Trimestre', start: `${y}-01-01T00:00:00.000Z`, end: `${y}-03-31T00:00:00.000Z` },
      { name: '2º Trimestre', start: `${y}-04-01T00:00:00.000Z`, end: `${y}-06-30T00:00:00.000Z` },
      { name: '3º Trimestre', start: `${y}-07-01T00:00:00.000Z`, end: `${y}-09-30T00:00:00.000Z` },
    ];
    if (periodType === 'semestre') return [
      { name: '1º Semestre', start: `${y}-01-01T00:00:00.000Z`, end: `${y}-06-30T00:00:00.000Z` },
      { name: '2º Semestre', start: `${y}-07-01T00:00:00.000Z`, end: `${y}-12-31T00:00:00.000Z` },
    ];
    return [{ name: 'Ano Letivo', start: `${y}-01-01T00:00:00.000Z`, end: `${y}-12-31T00:00:00.000Z` }];
  }, [periodType, state.periodConfigs, currentYear]);

  const dateKey = (y: number, m: number, d: number) => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;

  const yearCounts: Record<string, number> = {}; Object.entries(state.marks).forEach(([k, v]) => { if (k.startsWith(String(currentYear))) yearCounts[v as string] = (yearCounts[v as string] || 0) + 1; }); const totalLetivos = (yearCounts['dia_letivo'] || 0) + (yearCounts['sabado_letivo'] || 0); const dayCounts = { segunda: 0, terca: 0, quarta: 0, quinta: 0, sexta: 0, sabado: 0 }; const dayNameMap: Record<number, keyof typeof dayCounts> = { 1: 'segunda', 2: 'terca', 3: 'quarta', 4: 'quinta', 5: 'sexta', 6: 'sabado' }; for (let m = 0; m < 12; m++) { const dim = new Date(currentYear, m + 1, 0).getDate(); for (let d = 1; d <= dim; d++) { const key = dateKey(currentYear, m, d); const mark = state.marks[key] as string; const dow = new Date(currentYear, m, d).getDay(); if (mark === 'dia_letivo' && dow >= 1 && dow <= 5) { dayCounts[dayNameMap[dow]]++; } else if (mark === 'sabado_letivo' && dow === 6) { dayCounts['sabado']++; const refDay = state.saturdayEquivs[key] as keyof typeof dayCounts; if (refDay && dayCounts[refDay] !== undefined) dayCounts[refDay]++; } } } const countDaysInPeriod = (startStr: string, endStr: string) => { let count = 0; const start = new Date(startStr); const end = new Date(endStr); for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) { const k = dateKey(d.getFullYear(), d.getMonth(), d.getDate()); if (state.marks[k] === 'dia_letivo' || state.marks[k] === 'sabado_letivo') count++; } return count; };

  const generateReport = () => {
    if (reportType === 'folha_ponto') {
      if (!profId || !turmaId) {
        alert('Selecione professor e turma');
        return;
      }
      if (periodoIniIdx > periodoFimIdx) {
        alert('Selecione períodos válidos');
        return;
      }

      const prof = state.professors.find(p => p.id === profId);
      const turma = state.turmas.find(t => t.id === turmaId);
      const matrix = state.matrices[turmaId] || {};

      const isExtra = turma ? (turma.turno === 'Extraclasse' || turma.nome.toUpperCase().includes('APE') || turma.nome.toUpperCase().includes('PCA') || turma.nome.toUpperCase().includes('PLANEJAMENTO')) : false;
      const profSlots: {dayIndex: number, tempo: number, disc: string}[] = [];
      for (const [cellKey, cell] of Object.entries(matrix)) {
        const allocs = cell.allocations || (cell.profId ? [{profId: cell.profId, disc: cell.disc}] : []);
        const [di, t] = cellKey.split('-').map(Number);
        allocs.forEach((a: any) => {
           if (a.profId === profId) {
             profSlots.push({ dayIndex: di, tempo: t, disc: a.disc || (isExtra ? turma?.nome || '' : '') });
           }
        });
      }

      if (profSlots.length === 0) {
        setReportData({ type: 'folha_ponto', empty: true });
        return;
      }

      const rows: any[] = [];
      for (let pIdx = periodoIniIdx; pIdx <= periodoFimIdx; pIdx++) {
        const period = periods[pIdx];
        const startDate = new Date(period.start);
        startDate.setUTCHours(12);
        const endDate = new Date(period.end);
        endDate.setUTCHours(12);

        let current = new Date(startDate);
        while (current <= endDate) {
          const m = current.getMonth();
          const d = current.getDate();
          const key = dateKey(currentYear, m, d);
          const mark = state.marks[key];
          const dow = current.getDay();

          if (mark === 'dia_letivo' && dow >= 1 && dow <= 5) {
            const dayIdx = dow - 1;
            const slots = profSlots.filter(s => s.dayIndex === dayIdx);
            slots.forEach(s => {
              rows.push({ date: `${String(d).padStart(2,'0')}/${String(m+1).padStart(2,'0')}/${currentYear}`, day: DAYS_OF_WEEK[dow], tempo: s.tempo, disc: s.disc });
            });
          } else if (mark === 'sabado_letivo' && dow === 6) {
            profSlots.forEach(s => {
              rows.push({ date: `${String(d).padStart(2,'0')}/${String(m+1).padStart(2,'0')}/${currentYear}`, day: 'Sábado Letivo', tempo: s.tempo, disc: s.disc });
            });
          }
          current.setDate(current.getDate() + 1);
        }
      }

      setReportData({
        type: 'folha_ponto',
        prof, turma, rows,
        periodoIniName: periods[periodoIniIdx]?.name,
        periodoFimName: periods[periodoFimIdx]?.name
      });
    } else if (reportType === 'alocacao_turma') {
      if (!turmaId) {
        alert('Selecione uma turma');
        return;
      }
      const turma = state.turmas.find(t => t.id === turmaId);
      const matrix = state.matrices[turmaId] || {};
      
      const isExtra = turma ? (turma.turno === 'Extraclasse' || turma.nome.toUpperCase().includes('APE') || turma.nome.toUpperCase().includes('PCA') || turma.nome.toUpperCase().includes('PLANEJAMENTO')) : false;
      const grid: any[][] = Array(10).fill(null).map(() => Array(6).fill(null));
      for (const [cellKey, cell] of Object.entries(matrix)) {
        const [di, t] = cellKey.split('-').map(Number);
        const allocs = (cell as any).allocations || ((cell as any).profId ? [{profId: (cell as any).profId, disc: (cell as any).disc}] : []);
        if (allocs.length > 0 && t >= 1 && t <= 10 && di >= 0 && di <= 5) {
          const profNames = allocs.map((a: any) => state.professors.find(p => p.id === a.profId)?.nome || 'Sem Carga').join(' / ');
          const discs = allocs.map((a: any) => a.disc).filter(Boolean).join(' / ');
          grid[t-1][di] = { prof: profNames, disc: discs || (isExtra ? turma?.nome || '' : '') };
        }
      }

      setReportData({
        type: 'alocacao_turma',
        turma,
        grid
      });
    } else if (reportType === 'horario_professor') {
      if (!profId) {
        alert('Selecione um professor');
        return;
      }
      const prof = state.professors.find(p => p.id === profId);
      
      const grid: any[][] = Array(10).fill(null).map(() => Array(6).fill(null));
      
      state.turmas.forEach(turma => {
        const isExtra = turma.turno === 'Extraclasse' || turma.nome.toUpperCase().includes('APE') || turma.nome.toUpperCase().includes('PCA') || turma.nome.toUpperCase().includes('PLANEJAMENTO');
        const matrix = state.matrices[turma.id] || {};
        for (const [cellKey, cell] of Object.entries(matrix)) {
          const allocs = (cell as any).allocations || ((cell as any).profId ? [{profId: (cell as any).profId, disc: (cell as any).disc}] : []);
          allocs.forEach((a: any) => {
            if (a.profId === profId) {
              const [di, t] = cellKey.split('-').map(Number);
              if (t >= 1 && t <= 10 && di >= 0 && di <= 5) {
                const existing = grid[t-1][di];
                const content = { turma: turma.nome, disc: a.disc || (isExtra ? turma.nome : '') };
                grid[t-1][di] = existing ? { turma: existing.turma + ' / ' + content.turma, disc: existing.disc + ' / ' + content.disc } : content;
              }
            }
          });
        }
      });

      setReportData({
        type: 'horario_professor',
        prof,
        grid
      });
    } else if (reportType === 'lista_turmas') {
      const turmasData = state.turmas.map(turma => {
        const matrix = state.matrices[turma.id] || {};
        const disciplinasMap = new Map<string, Set<string>>();
        
        for (const cell of Object.values(matrix)) {
          if (cell.disc && cell.profId) {
            const prof = state.professors.find(p => p.id === cell.profId);
            if (!disciplinasMap.has(cell.disc)) {
              disciplinasMap.set(cell.disc, new Set());
            }
            if (prof) {
              disciplinasMap.get(cell.disc)?.add(prof.nome);
            }
          }
        }

        const disciplinas = Array.from(disciplinasMap.entries()).map(([disc, profs]) => ({
          disc,
          profs: Array.from(profs).join(', ')
        }));

        return { ...turma, disciplinas };
      });

      setReportData({
        type: 'lista_turmas',
        turmas: turmasData
      });
    } else if (reportType === 'calendario_anual') {
      setReportData({
        type: 'calendario_anual',
        year: currentYear,
        marks: state.marks
      });
    }
  };

    const handlePrint = () => {
    const isLandscape = (reportData && reportData.type === 'alocacao_turma') || reportType === 'alocacao_turma';
    const content = document.getElementById('report-content-to-print');
    if (!content) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Permita pop-ups para visualizar a impressão.');
      return;
    }

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map(s => s.outerHTML)
      .join('\n');

    printWindow.document.write('<html lang="pt-BR">');
    printWindow.document.write('<head>');
    printWindow.document.write('<title>Impressão</title>');
    printWindow.document.write(styles);
    printWindow.document.write('<style>');
    printWindow.document.write('@page { size: A4 ' + (isLandscape ? 'landscape' : 'portrait') + '; margin: 1cm; }');
    printWindow.document.write('body { background-color: white !important; color: black !important; }');
    printWindow.document.write('table, th, td { border-color: #0f172a !important; color: #0f172a !important; }');
    printWindow.document.write('.print\\:hidden { display: none !important; }');
    printWindow.document.write('</style>');
    printWindow.document.write('</head>');
    printWindow.document.write('<body class="bg-white text-black m-0 p-8">');
    printWindow.document.write('<div class="flex justify-between items-center border-b-2 border-slate-200 pb-4 mb-6 shrink-0">');
    printWindow.document.write('<div>');
    printWindow.document.write('<h2 class="text-xl font-bold uppercase">COLÉGIO ESTADUAL MODELO</h2>');
    printWindow.document.write('<div class="text-[10px] uppercase font-bold text-slate-500 tracking-widest mt-1">Educação Infantil, Ensino Fundamental e Médio</div>');
    printWindow.document.write('</div>');
    printWindow.document.write('<div class="bg-slate-50 rounded border border-slate-200 p-2 px-4 shadow-sm text-right">');
    printWindow.document.write('<div class="text-xs font-bold text-slate-600 uppercase tracking-widest">RELATÓRIO INDIVIDUAL</div>');
    printWindow.document.write('<div class="text-indigo-600 font-black text-right mt-1">ANO LETIVO ' + currentYear + '</div>');
    printWindow.document.write('</div>');
    printWindow.document.write('</div>');
    printWindow.document.write(content.innerHTML);
    printWindow.document.write('</body>');
    printWindow.document.write('</html>');

    printWindow.document.close();
    setTimeout(() => { printWindow.focus(); printWindow.print(); }, 500);
  };

  const handleDownload = () => {
    if (!reportData || reportData.empty) return;
    
    if (reportData.type === 'folha_ponto') {
      const d = reportData;
      let txt = `FOLHA DE PONTO — ${d.prof.nome}\n`;
      txt += `Turma: ${d.turma.nome} • ${d.periodoIniName} a ${d.periodoFimName}\n`;
      txt += '='.repeat(60) + '\n\n';
      txt += 'DATA        DIA              TEMPO  DISCIPLINA\n';
      txt += '-'.repeat(60) + '\n';
      d.rows.forEach((r: any) => {
        txt += `${r.date}   ${r.day.padEnd(16)} ${String(r.tempo).padStart(2)}º    ${r.disc}\n`;
      });
      txt += '-'.repeat(60) + '\n';
      txt += `Total: ${d.rows.length} aulas\n`;

      const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `folha_ponto_${d.prof.nome.replace(/\s+/g,'_')}_${d.turma.nome.replace(/\s+/g,'_')}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      alert('Download TXT disponível apenas para Folha de Ponto. Use a opção Imprimir para salvar em PDF.');
    }
  };

  const renderCalendarMonth = (monthIndex: number) => {
    const firstDay = new Date(currentYear, monthIndex, 1).getDay();
    const daysInMonth = new Date(currentYear, monthIndex + 1, 0).getDate();
    const days = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(<div key={`empty-${i}`} className="h-6"></div>);
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const key = dateKey(currentYear, monthIndex, d);
      const markId = state.marks[key];
      const markType = MARK_TYPES.find(m => m.id === markId);
      
      days.push(
        <div 
          key={d} 
          className="h-6 flex items-center justify-center text-[10px] rounded-sm font-medium"
          style={{
            backgroundColor: markType ? `${markType.color}20` : 'transparent',
            color: markType ? markType.color : 'inherit',
            border: markType ? `1px solid ${markType.color}40` : '1px solid transparent'
          }}
        >
          {d}
        </div>
      );
    }

    return (
      <div key={monthIndex} className="border border-slate-200 print:border-black rounded-lg p-2 break-inside-avoid">
        <h4 className="text-center font-bold text-sm mb-2">{MONTHS_PT[monthIndex]}</h4>
        <div className="grid grid-cols-7 gap-1 text-center mb-1">
          {['D','S','T','Q','Q','S','S'].map((d, i) => (
            <div key={i} className="text-[10px] font-bold text-slate-500">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days}
        </div>
      </div>
    );
  };

  return (
    <div className="p-5 max-w-5xl mx-auto fade-in">
      <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2 print:hidden">
        <FileText className="w-5 h-5 text-indigo-400" /> Relatórios
      </h2>
      
      <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 space-y-4 print:hidden">
        <div>
          <label className="block text-xs text-slate-400 mb-2">Tipo de Relatório</label>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
            <button onClick={() => setReportType('folha_ponto')} className={`p-3 rounded-lg border text-left flex flex-col gap-2 transition ${reportType === 'folha_ponto' ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}>
              <FileText className="w-5 h-5" />
              <span className="text-xs font-medium">Folha de Ponto</span>
            </button>
            <button onClick={() => setReportType('alocacao_turma')} className={`p-3 rounded-lg border text-left flex flex-col gap-2 transition ${reportType === 'alocacao_turma' ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}>
              <LayoutGrid className="w-5 h-5" />
              <span className="text-xs font-medium">Alocação da Turma</span>
            </button>
            <button onClick={() => setReportType('horario_professor')} className={`p-3 rounded-lg border text-left flex flex-col gap-2 transition ${reportType === 'horario_professor' ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}>
              <Clock className="w-5 h-5" />
              <span className="text-xs font-medium">Horário do Professor</span>
            </button>
            <button onClick={() => setReportType('lista_turmas')} className={`p-3 rounded-lg border text-left flex flex-col gap-2 transition ${reportType === 'lista_turmas' ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}>
              <Users className="w-5 h-5" />
              <span className="text-xs font-medium">Lista de Turmas</span>
            </button>
            
            <button onClick={() => setReportType('calendario_anual')} className={`p-3 rounded-lg border text-left flex flex-col gap-2 transition ${reportType === 'calendario_anual' ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}>
              <CalendarIcon className="w-5 h-5" />
              <span className="text-xs font-medium">Calendário Anual</span>
            </button>
            <button onClick={() => setReportType('livro_ponto_completo')} className={`p-3 rounded-lg border text-left flex flex-col gap-2 transition ${reportType === 'livro_ponto_completo' ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300' : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'}`}>
              <BookOpen className="w-5 h-5" />
              <span className="text-xs font-medium">Livro de Ponto</span>
            </button>
            

          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
          {(reportType === 'folha_ponto' || reportType === 'horario_professor') && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">Professor</label>
              <select value={profId} onChange={e => setProfId(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white">
                <option value="">Selecione</option>
                {state.professors.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
              </select>
            </div>
          )}
          {(reportType === 'folha_ponto' || reportType === 'alocacao_turma') && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">Turma</label>
              <select value={turmaId} onChange={e => setTurmaId(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white">
                <option value="">Selecione</option>
                {state.turmas.map(t => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
            </div>
          )}
        </div>

        {reportType === 'folha_ponto' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Período Inicial</label>
              <select value={periodoIniIdx} onChange={e => setPeriodoIniIdx(Number(e.target.value))} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white">
                {periods.map((p, i) => <option key={i} value={i}>{p.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Período Final</label>
              <select value={periodoFimIdx} onChange={e => setPeriodoFimIdx(Number(e.target.value))} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white">
                {periods.map((p, i) => <option key={i} value={i}>{p.name}</option>)}
              </select>
            </div>
          </div>
        )}

        <button onClick={generateReport} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium transition flex items-center gap-2 text-white">
          <FileText className="w-4 h-4" /> Gerar Relatório
        </button>
      </div>

      
      {reportType === 'livro_ponto_completo' ? (
        <LivroPontoCompleto state={state} periodType={periodType} mode="completo" />
            ) : reportData && (

        <div className={`mt-4 print:mt-0 ${reportData.type === 'alocacao_turma'  ? 'print:landscape' : ''}`}>
          {reportData.empty ? (
            <div className="bg-slate-900 rounded-xl p-4 border border-slate-800 text-sm text-slate-400 print:hidden">
              Nenhum dado encontrado para os filtros selecionados.
            </div>
          ) : (
            <div id="report-content-to-print" className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden print:border-none print:bg-white print:text-black">
              {/* HEADER DE TIMBRE (APENAS IMPRESSÃO) */}
              <div className="hidden print:flex items-center gap-4 mb-4 pb-4 border-b-2 border-black">
                {state.institutionSettings?.logoUrl ? (
                  <img src={state.institutionSettings.logoUrl} className="h-16 w-16 object-contain" alt="Logo" />
                ) : (
                  <div className="w-16 h-16 border-2 border-dashed border-gray-300 flex items-center justify-center text-[10px] text-gray-400">Logo</div>
                )}
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-gray-500">{state.institutionSettings?.nomeRedeTitulo || "SECRETARIA DE EDUCAÇÃO"} {state.institutionSettings?.nomeRedeSubtitulo ? ` - ` + state.institutionSettings.nomeRedeSubtitulo : ""}</div>
                  <div className="text-xl font-black uppercase text-black leading-tight">{state.institutionSettings?.nomeInstituicaoTitulo || "NOME DA ESCOLA"}</div>
                  <div className="text-[10px] font-medium text-gray-600">{state.institutionSettings?.nomeInstituicaoSubtitulo || "Educação Infantil, Ensino Fundamental e Médio"}</div>
                </div>
              </div>
              <div className="p-4 border-b border-slate-800 flex items-center justify-between print:border-b-2 print:border-black">
                <div>
                  {reportData.type === 'folha_ponto' && (
                    <>
                      <div className="text-sm font-semibold text-white print:text-black print:text-lg">Folha de Ponto — {reportData.prof.nome}</div>
                      <div className="text-xs text-slate-400 print:text-gray-600">Turma: {reportData.turma.nome} • {reportData.periodoIniName} a {reportData.periodoFimName}</div>
                    </>
                  )}
                  {reportData.type === 'alocacao_turma' && (
                    <>
                      <div className="text-sm font-semibold text-white print:text-black print:text-xl">Horário Semanal — Turma {reportData.turma.nome}</div>
                      <div className="text-xs text-slate-400 print:text-gray-600">Calendário Letivo {currentYear}</div>
                    </>
                  )}
                  {reportData.type === 'horario_professor' && (
                    <>
                      <div className="text-sm font-semibold text-white print:text-black print:text-xl">Horário Semanal — Prof. {reportData.prof.nome}</div>
                      <div className="text-xs text-slate-400 print:text-gray-600">Calendário Letivo {currentYear}</div>
                    </>
                  )}
                  {reportData.type === 'lista_turmas' && (
                    <>
                      <div className="text-sm font-semibold text-white print:text-black print:text-xl">Relação de Turmas e Professores</div>
                      <div className="text-xs text-slate-400 print:text-gray-600">Calendário Letivo {currentYear}</div>
                    </>
                  )}
                  {reportData.type === 'calendario_anual' && (
                    <>
                      <div className="text-sm font-semibold text-white print:text-black print:text-xl">Calendário Acadêmico {currentYear}</div>
                      <div className="text-xs text-slate-400 print:text-gray-600">{state.activeCalendar?.name}</div>
                    </>
                  )}
                </div>
                <div className="flex gap-2 print:hidden">
                  <button onClick={handlePrint} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs transition flex items-center gap-1.5 text-white">
                    <Printer className="w-3 h-3" /> Imprimir
                  </button>
                  {reportData.type === 'folha_ponto' && (
                    <button onClick={handleDownload} className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs transition flex items-center gap-1.5 text-white">
                      <Download className="w-3 h-3" /> Baixar TXT
                    </button>
                  )}
                </div>
              </div>

              {/* FOLHA DE PONTO */}
              {reportData.type === 'folha_ponto' && (
                <>
                  {reportData.rows.length === 0 ? (
                    <div className="p-4 text-sm text-slate-500 print:hidden">Nenhuma aula encontrada no período.</div>
                  ) : (
                    <>
                      <table className="w-full text-xs print:text-sm">
                        <thead>
                          <tr className="border-b border-slate-800 text-slate-500 print:border-black print:text-black">
                            <th className="p-2 text-left">Data</th>
                            <th className="p-2 text-left">Dia</th>
                            <th className="p-2 text-center">Tempo</th>
                            <th className="p-2 text-left">Disciplina</th>
                            <th className="p-2 text-center">Assinatura</th>
                          </tr>
                        </thead>
                        <tbody>
                          {reportData.rows.map((r: any, i: number) => (
                            <tr key={i} className={`border-b border-slate-800/50 print:border-gray-300 ${i % 2 ? 'bg-slate-800/20 print:bg-gray-100' : ''}`}>
                              <td className="py-1.5 px-2 font-mono print:text-black">{r.date}</td>
                              <td className="py-1.5 px-2 print:text-black">{r.day}</td>
                              <td className="py-1.5 px-2 text-center print:text-black">{r.tempo}º</td>
                              <td className="py-1.5 px-2 print:text-black">{r.disc}</td>
                              <td className="py-1.5 px-2 text-center text-slate-600 print:text-black">________</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div className="p-3 border-t border-slate-800 text-xs text-slate-400 print:border-black print:text-black">
                        Total: {reportData.rows.length} aulas
                      </div>
                    </>
                  )}
                </>
              )}

              {/* ALOCAÇÃO DA TURMA & HORÁRIO DO PROFESSOR */}
              {(reportData.type === 'alocacao_turma' || reportData.type === 'horario_professor') && (
                <div className="p-4">
                  <table className="w-full text-sm border-collapse border border-slate-700 print:border-black print:text-black">
                    <thead>
                      <tr className="bg-slate-800 print:bg-gray-200">
                        <th className="border border-slate-700 print:border-black p-2 w-16 text-center">Tempo</th>
                        {WEEKDAYS.map(day => (
                          <th key={day} className="border border-slate-700 print:border-black p-2 text-center">{day}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {reportData.grid.map((row: any[], tempoIdx: number) => {
                        const hasAnyClass = row.some(cell => cell !== null);
                        if (!hasAnyClass) return null; // Hide empty rows
                        return (
                          <tr key={tempoIdx}>
                            <td className="border border-slate-700 print:border-black p-2 text-center font-bold bg-slate-800/50 print:bg-gray-100">{tempoIdx + 1}º</td>
                            {row.map((cell, dayIdx) => (
                              <td key={dayIdx} className="border border-slate-700 print:border-black p-2 text-center align-middle h-16">
                                {cell ? (
                                  <div className="flex flex-col items-center justify-center">
                                    <span className="font-bold text-indigo-400 print:text-black">{cell.disc}</span>
                                    <span className="text-xs text-slate-400 print:text-gray-700 mt-1">
                                      {reportData.type === 'alocacao_turma' ? cell.prof : cell.turma}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="text-slate-700 print:text-gray-300">-</span>
                                )}
                              </td>
                            ))}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* LISTA DE TURMAS */}
              {reportData.type === 'lista_turmas' && (
                <div className="p-4">
                  <div className="space-y-6">
                    {reportData.turmas.map((turma: any) => (
                      <div key={turma.id} className="border border-slate-700 print:border-black rounded-lg overflow-hidden">
                        <div className="bg-slate-800 print:bg-gray-200 p-3 border-b border-slate-700 print:border-black">
                          <h3 className="font-bold text-white print:text-black text-lg">{turma.nome}</h3>
                          <p className="text-xs text-slate-400 print:text-gray-700">{turma.turno} • {turma.disciplinas.length} disciplinas alocadas</p>
                        </div>
                        {turma.disciplinas.length > 0 ? (
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-slate-700 print:border-black bg-slate-800/30 print:bg-gray-50">
                                <th className="p-2 text-left w-1/3">Disciplina</th>
                                <th className="p-2 text-left">Professor(es) Responsável(is)</th>
                              </tr>
                            </thead>
                            <tbody>
                              {turma.disciplinas.map((d: any, i: number) => (
                                <tr key={i} className="border-b border-slate-700/50 print:border-gray-300 last:border-0">
                                  <td className="p-2 font-medium print:text-black">{d.disc}</td>
                                  <td className="p-2 text-slate-300 print:text-gray-800">{d.profs}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        ) : (
                          <div className="p-4 text-sm text-slate-500 print:text-gray-500">Nenhuma disciplina alocada para esta turma.</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CALENDÁRIO ANUAL */}
              {reportData.type === 'calendario_anual' && (
                <div className="p-4">
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    {Array.from({ length: 12 }).map((_, i) => renderCalendarMonth(i))}
                  </div>
                  
                  <div className="border-t border-slate-800 print:border-black pt-4 mt-6 flex gap-6 break-inside-avoid">
                    <div className="flex-[1.5]">
                      <h4 className="font-bold text-xs mb-3 text-slate-700 uppercase tracking-widest print:text-black">Legenda / Resumo Anual</h4>
                      <div className="flex flex-wrap gap-x-4 gap-y-2 mb-4">
                        {MARK_TYPES.map(m => (
                          <div key={m.id} className="flex items-center gap-2">
                            <div className="w-4 h-4 rounded-sm border" style={{ backgroundColor: '' + m.color + '40', borderColor: m.color }}></div>
                            <span className="text-[10px] uppercase font-bold text-slate-600 print:text-black">{m.label}: {yearCounts[m.id] || 0}</span>
                          </div>
                        ))}
                      </div>
                      <div className="text-xs font-bold text-indigo-700 uppercase tracking-widest bg-indigo-50 inline-block p-2 rounded print:text-black print:bg-gray-100">
                         Total de Dias Letivos no Ano: {totalLetivos}
                      </div>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-xs mb-3 text-slate-700 uppercase tracking-widest print:text-black">Dias da Semana</h4>
                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <div className="bg-slate-50 print:bg-gray-50 p-1.5 rounded border border-slate-200 print:border-black flex justify-between"><span className="print:text-black">Seg</span> <strong className="print:text-black">{dayCounts.segunda}</strong></div>
                        <div className="bg-slate-50 print:bg-gray-50 p-1.5 rounded border border-slate-200 print:border-black flex justify-between"><span className="print:text-black">Ter</span> <strong className="print:text-black">{dayCounts.terca}</strong></div>
                        <div className="bg-slate-50 print:bg-gray-50 p-1.5 rounded border border-slate-200 print:border-black flex justify-between"><span className="print:text-black">Qua</span> <strong className="print:text-black">{dayCounts.quarta}</strong></div>
                        <div className="bg-slate-50 print:bg-gray-50 p-1.5 rounded border border-slate-200 print:border-black flex justify-between"><span className="print:text-black">Qui</span> <strong className="print:text-black">{dayCounts.quinta}</strong></div>
                        <div className="bg-slate-50 print:bg-gray-50 p-1.5 rounded border border-slate-200 print:border-black flex justify-between"><span className="print:text-black">Sex</span> <strong className="print:text-black">{dayCounts.sexta}</strong></div>
                        <div className="bg-slate-50 print:bg-gray-50 p-1.5 rounded border border-slate-200 print:border-black flex justify-between"><span className="print:text-black">Sáb</span> <strong className="print:text-black">{dayCounts.sabado}</strong></div>
                      </div>
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-xs mb-3 text-slate-700 uppercase tracking-widest print:text-black">Períodos Letivos</h4>
                      <div className="text-[10px] space-y-1">
                        {periods.map((p, i) => (
                          <div key={i} className="flex justify-between border-b border-slate-100 print:border-gray-200 pb-1">
                            <span className="text-slate-600 print:text-black">{p.name}</span>
                            <span className="font-bold text-slate-800 print:text-black">{countDaysInPeriod(p.start, p.end)} dias</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}
        </div>
      )}
    </div>
  );
}
