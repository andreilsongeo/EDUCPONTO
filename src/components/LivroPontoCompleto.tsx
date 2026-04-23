import React, { useMemo } from 'react';
import { AppState, Period, Professor, Turma } from '../types';

interface LivroPontoProps {
  state: AppState;
  periodType: string;
  mode?: 'completo' | 'extra';
}

const SHORT_DOW = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const MONTHS_PT = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const MARK_TYPES = [
  { id: 'dia_letivo', label: 'Dia Letivo', color: '#6366f1' },
  { id: 'sabado_letivo', label: 'Sábado Letivo', color: '#f59e0b' },
  { id: 'jornada_pedagogica', label: 'Jornada Pedagógica', color: '#8b5cf6' },
  { id: 'feriado', label: 'Feriado', color: '#ef4444' },
  { id: 'recesso', label: 'Recesso', color: '#64748b' },
  { id: 'evento', label: 'Evento', color: '#10b981' }
];

export default function LivroPontoCompleto({ state, periodType, mode = 'completo' }: LivroPontoProps) {
  const currentYear = state.activeCalendar?.year || new Date().getFullYear();
  const instName = state.institutionSettings?.nomeInstituicaoTitulo || 'COLÉGIO ESTADUAL MODELO';

  const dateKey = (y: number, m: number, d: number) => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;


  const yearCounts: Record<string, number> = {};
  Object.entries(state.marks).forEach(([k, v]) => {
    if (k.startsWith(String(currentYear))) yearCounts[v as string] = (yearCounts[v as string] || 0) + 1;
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

  const countDaysInPeriod = (startStr: string, endStr: string) => {
      let count = 0;
      const start = new Date(startStr);
      const end = new Date(endStr);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const k = dateKey(d.getFullYear(), d.getMonth(), d.getDate());
        if (state.marks[k] === 'dia_letivo' || state.marks[k] === 'sabado_letivo') count++;
      }
      return count;
    };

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

  interface ClassRow { date: string, diaSemana: string, aulas: number }
  interface FreqTable { 
    turma: Turma; disc: string; prof: Professor; 
    periodName: string; rows: ClassRow[]; 
  }

  const { standardTables, extraTables } = useMemo(() => {
    const std: FreqTable[] = [];
    const ext: FreqTable[] = [];

    // Sort turmas
    const sortedTurmas = [...state.turmas].sort((a, b) => a.nome.localeCompare(b.nome));

    sortedTurmas.forEach(turma => {
      const isExtra = turma.turno === 'Extraclasse' || turma.nome.toUpperCase().includes('APE') || turma.nome.toUpperCase().includes('PCA') || turma.nome.toUpperCase().includes('PLANEJAMENTO');
      const matrix = state.matrices[turma.id] || {};
      
      const schedByDay: Record<number, { disc: string, profId: string }[]> = {};
      for(const cellKey in matrix) {
         const cell = matrix[cellKey];
         const allAllocations = cell.allocations || (cell.profId ? [{profId: cell.profId, disc: cell.disc}] : []);
         const [di] = cellKey.split('-').map(Number);
         if (!schedByDay[di]) schedByDay[di] = [];
         for (const alloc of allAllocations) {
           if (alloc.profId && (alloc.disc || isExtra)) {
             schedByDay[di].push({ disc: alloc.disc || turma.nome, profId: alloc.profId });
           }
         }
      }

      const profDiscSet = new Set<string>();
      for(const day in schedByDay) {
        schedByDay[day].forEach(item => {
          profDiscSet.add(item.profId + '::::' + (item.disc === '' ? 'SEM DISCIPLINA' : item.disc));
        });
      }

      Array.from(profDiscSet).sort().forEach(pd => {
        const [profId, disc] = pd.split('::::');
        const prof = state.professors.find(p => p.id === profId);
        if (!prof) return;

        periods.forEach(period => {
          const startDate = new Date(period.start);
          startDate.setUTCHours(12);
          const endDate = new Date(period.end);
          endDate.setUTCHours(12);
          const rows: ClassRow[] = [];

          let current = new Date(startDate);
          while (current <= endDate) {
            const m = current.getMonth();
            const d = current.getDate();
            const dow = current.getDay();
            const key = dateKey(currentYear, m, d);
            const mark = state.marks[key];

            let dayIndex = -1;
            if (mark === 'dia_letivo' && dow >= 1 && dow <= 5) {
                dayIndex = dow - 1;
            } else if (mark === 'sabado_letivo' && dow === 6) {
                const equiv = state.saturdayEquivs?.[key];
                if (equiv) {
                   dayIndex = ['segunda', 'terca', 'quarta', 'quinta', 'sexta'].indexOf(equiv);
                }
            }

            if (dayIndex !== -1 && schedByDay[dayIndex]) {
                const dayClasses = schedByDay[dayIndex].filter(x => x.disc === disc && x.profId === profId);
                if (dayClasses.length > 0) {
                  rows.push({
                    date: `${String(d).padStart(2,'0')}/${String(m+1).padStart(2,'0')}/${currentYear}`,
                    diaSemana: SHORT_DOW[dow],
                    aulas: dayClasses.length
                  });
                }
            }
            current.setDate(current.getDate() + 1);
          }

          if (rows.length > 0) {
            const table: FreqTable = {
              turma, disc, prof, periodName: period.name, rows
            };
            if (isExtra) ext.push(table); else std.push(table);
          }
        });
      });
    });

    console.log('STD', std.length, 'EXT', ext.length);
    return { standardTables: std, extraTables: ext };
  }, [state, periods, currentYear]);

  // Page Breaking Constants
  const CAPA_EXTRA = () => (
    <div className="flex flex-col items-center justify-center min-h-[29.7cm] p-10 bg-white max-w-[21cm] mx-auto break-before-page">
      <div className="border-[4px] border-[#0f172a] p-12 w-fit flex flex-col items-center">
        <h1 className="text-[38px] font-black text-[#0f172a] text-center uppercase leading-tight mb-6">
          SESSÃO DE ATIVIDADES<br/>EXTRACLASSE
        </h1>
        <div className="h-[4px] w-20 bg-[#6366f1] mx-auto mb-6"></div>
        <div className="text-[#1e293b] font-bold text-center text-xl tracking-wider uppercase">ANO LETIVO {currentYear}</div>
      </div>
    </div>
  );

  const HEADER_CAPA = () => (
    <div className="flex flex-col items-center justify-center min-h-[29.7cm] p-10 bg-white">
      <div className="flex flex-col items-center">
        {state.institutionSettings?.logoUrl ? <img src={state.institutionSettings.logoUrl} className="h-20 mb-2 object-contain" alt="Logo" /> : <svg className="w-12 h-12 text-[#1e293b]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>}
        <div className="text-[#64748b] text-sm font-bold uppercase tracking-widest mt-4 text-center">{state.institutionSettings?.nomeRedeTitulo || "SECRETARIA DE EDUCAÇÃO"}{state.institutionSettings?.nomeRedeSubtitulo && <><br/><span className="text-xs">{state.institutionSettings.nomeRedeSubtitulo}</span></>}</div>
        <div className="text-[32px] font-black text-[#0f172a] mt-2 tracking-tight">{instName}</div>
        <div className="text-[#475569] text-sm font-medium mt-1">{state.institutionSettings?.nomeInstituicaoSubtitulo || "Educação Infantil, Ensino Fundamental e Médio"}</div>
      </div>

      <div className="border-[4px] border-[#0f172a] p-12 mt-20 w-fit">
        <h1 className="text-[38px] font-black text-[#0f172a] text-center uppercase leading-tight mb-6">
          LIVRO DE PONTO<br/>COMPLETO
        </h1>
        <div className="h-[4px] w-20 bg-[#6366f1] mx-auto mb-6"></div>
        <div className="text-[#1e293b] font-bold text-center text-xl tracking-wider uppercase">ANO LETIVO {currentYear}</div>
      </div>

      <div className="mt-auto text-center flex flex-col items-center">
        <div className="text-[#64748b] font-bold text-sm tracking-widest uppercase text-center max-w-sm">{state.institutionSettings?.endereco || "CENTRO, MOSSORÓ/RN"}</div>
        <div className="text-[#64748b] font-bold text-sm tracking-widest uppercase">{currentYear}</div>
      </div>
    </div>
  );

  const TERMO_ABERTURA = () => (
    <div className="min-h-[29.7cm] p-10 bg-white flex flex-col justify-center max-w-[21cm] mx-auto break-before-page">
      <h2 className="text-2xl font-black text-[#0f172a] text-center mb-8 uppercase tracking-widest border-b-2 border-[#1e293b] pb-4">Termo de Abertura</h2>
      <p className="text-justify text-[#1e293b] leading-loose text-lg mb-6">
        Contém este <strong>LIVRO DE PONTO COMPLETO</strong> as páginas que servirão para o registro obrigatório de frequência, acompanhamento do conteúdo programático, ocorrências, desenvolvimento das atividades extraclasse e jornadas pedagógicas dos corpos discente e docente referentes ao Ano Letivo de {currentYear}.
      </p>
      <p className="text-justify text-[#1e293b] leading-loose text-lg mb-12">
        Os registros constantes nestes documentos possuem valor administrativo e oficial perante esta unidade de ensino, regida sob o nome de <strong>{instName}</strong>, certificando-se a fidedignidade dos dados neles apostos pelas assinaturas dos servidores e docentes responsáveis.
      </p>

      <div className="text-right text-[#1e293b] text-lg date-line mb-32">
        Município/Estado, ____/____/________.
      </div>
      
      <div className="flex justify-between w-full px-4 mt-20 text-center">
        <div className="w-[45%] flex flex-col items-center">
          <div className="border-t-2 border-[#0f172a] w-full pt-2 text-xs font-bold text-[#0f172a] uppercase">{state.institutionSettings?.nomeSecretario || "_________________________________"}</div>
          <div className="text-[10px] text-slate-600 font-bold uppercase mt-1">Secretário(a) Escolar</div>
          <div className="text-[10px] text-slate-500">Matrícula: {state.institutionSettings?.matSecretario || "______________"}</div>
        </div>
        <div className="w-[45%] flex flex-col items-center">
          <div className="border-t-2 border-[#0f172a] w-full pt-2 text-xs font-bold text-[#0f172a] uppercase">{state.institutionSettings?.nomeDiretor || "_________________________________"}</div>
          <div className="text-[10px] text-slate-600 font-bold uppercase mt-1">Diretor / Gestor Escolar</div>
          <div className="text-[10px] text-slate-500">Matrícula: {state.institutionSettings?.matDiretor || "______________"}</div>
        </div>
      </div>
    </div>
  );

  const DADOS_INSTITUCIONAIS = () => (
    <div className="min-h-[29.7cm] p-8 pb-10 bg-white max-w-[21cm] mx-auto break-before-page text-[#0f172a]">
      <div className="flex justify-between items-start border-b-2 border-slate-200 pb-4 mb-6">
        <div>
          <h2 className="text-xl font-bold uppercase">{instName}</h2>
          <div className="text-sm font-medium text-slate-600 mt-1">{state.institutionSettings?.nomeInstituicaoSubtitulo || "Educação Infantil, Ensino Fundamental e Médio"}</div>
        </div>
        <div className="bg-slate-100 rounded border border-slate-200 p-2 px-4 shadow-sm">
           <div className="text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Identificação Institucional</div>
           <div className="text-indigo-600 font-black text-right mt-1">ANO LETIVO {currentYear}</div>
        </div>
      </div>

      <h3 className="text-lg font-black uppercase border-b-2 border-[#0f172a] pb-2 mb-4">Identificação da Escola</h3>
      <div className="grid grid-cols-2 gap-4 mb-4">
         <div className="bg-slate-50 p-4 border border-slate-200">
            <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Unidade Escolar</div>
            <div className="font-medium">{instName}</div>
         </div>
      </div>
      <div className="bg-slate-50 p-4 border border-slate-200 mb-8">
         <div className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Endereço Completo</div>
         <div className="font-medium mb-1">{state.institutionSettings?.endereco || "Rua das Flores, 123 - Centro, Mossoró/RN"}</div><div className="text-xs text-slate-500 font-semibold">Tel: {state.institutionSettings?.telefone || "N/A"} &nbsp;|&nbsp; Email: {state.institutionSettings?.email || "N/A"} &nbsp;|&nbsp; CNPJ: {state.institutionSettings?.cnpj || "N/A"}</div>
      </div>

      <h3 className="text-lg font-black uppercase border-b-2 border-[#0f172a] pb-2 mb-4 mt-8">Composição da Equipe Gestora e Pedagógica</h3>
      <table className="w-full text-sm border-collapse border border-slate-300">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 p-3 text-left w-1/2 font-bold uppercase text-xs tracking-wider">Cargo / Função Administrativa</th>
            <th className="border border-slate-300 p-3 text-left w-1/2 font-bold uppercase text-xs tracking-wider">Nome do Servidor</th>
          </tr>
        </thead>
        <tbody>
           <tr className="bg-slate-50">
             <td className="border border-slate-300 p-3 font-medium text-slate-800">Diretor / Gestor Escolar</td>
             <td className="border border-slate-300 p-3 font-bold">{state.institutionSettings?.nomeDiretor || ""} {state.institutionSettings?.matDiretor ? `(Mat. ${state.institutionSettings.matDiretor})` : ""}</td>
           </tr>
           <tr>
             <td className="border border-slate-300 p-3 font-medium text-slate-800">Vice-Gestor(a)</td>
             <td className="border border-slate-300 p-3 font-bold">{state.institutionSettings?.nomeViceDiretor || ""} {state.institutionSettings?.matViceDiretor ? `(Mat. ${state.institutionSettings.matViceDiretor})` : ""}</td>
           </tr>
           <tr className="bg-slate-50">
             <td className="border border-slate-300 p-3 font-medium text-slate-800">Secretário(a) Geral</td>
             <td className="border border-slate-300 p-3 font-bold">{state.institutionSettings?.nomeSecretario || ""} {state.institutionSettings?.matSecretario ? `(Mat. ${state.institutionSettings.matSecretario})` : ""}</td>
           </tr>
           <tr>
             <td className="border border-slate-300 p-3 font-medium text-slate-800">Coordenação Pedagógica</td>
             <td className="border border-slate-300 p-3 font-bold">{state.institutionSettings?.nomeCoordenacao || ""} {state.institutionSettings?.matCoordenacao ? `(Mat. ${state.institutionSettings.matCoordenacao})` : ""}</td>
           </tr>
        </tbody>
      </table>
      
      {state.institutionSettings?.equipeGestora && (
        <div className="mt-4 p-4 border border-slate-300 bg-slate-50 text-sm">
           <div className="font-bold uppercase text-[10px] tracking-widest text-slate-500 mb-1">Equipe Gestora (Outros Membros)</div>
           <div className="whitespace-pre-wrap font-medium">{state.institutionSettings.equipeGestora}</div>
        </div>
      )}
      {state.institutionSettings?.equipePedagogica && (
        <div className="mt-4 p-4 border border-slate-300 bg-slate-50 text-sm">
           <div className="font-bold uppercase text-[10px] tracking-widest text-slate-500 mb-1">Equipe Pedagógica</div>
           <div className="whitespace-pre-wrap font-medium">{state.institutionSettings.equipePedagogica}</div>
        </div>
      )}
      {state.institutionSettings?.equipeTecnica && (
        <div className="mt-4 p-4 border border-slate-300 bg-slate-50 text-sm">
           <div className="font-bold uppercase text-[10px] tracking-widest text-slate-500 mb-1">Equipe Técnica</div>
           <div className="whitespace-pre-wrap font-medium">{state.institutionSettings.equipeTecnica}</div>
        </div>
      )}
    </div>
  );

  const renderCalendarMonth = (monthIndex: number) => {
    const firstDay = new Date(currentYear, monthIndex, 1).getDay();
    const daysInMonth = new Date(currentYear, monthIndex + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDay; i++) days.push(<div key={`empty-${i}`} className="h-6"></div>);
    for (let d = 1; d <= daysInMonth; d++) {
      const key = dateKey(currentYear, monthIndex, d);
      const markId = state.marks[key];
      const markType = MARK_TYPES.find(m => m.id === markId);
      days.push(
        <div key={d} className="h-6 flex items-center justify-center text-[10px] rounded-sm font-medium"
             style={{ backgroundColor: markType ? `${markType.color}30` : 'transparent', color: markType ? markType.color : '#334155' }}>
          {d}
        </div>
      );
    }
    return (
      <div key={monthIndex} className="border border-slate-300 bg-white p-2 break-inside-avoid">
        <h4 className="text-center font-bold text-xs uppercase mb-2 tracking-widest text-slate-700">{MONTHS_PT[monthIndex]}</h4>
        <div className="grid grid-cols-7 gap-1 text-center mb-1">
          {['D','S','T','Q','Q','S','S'].map((d, i) => <div key={i} className="text-[10px] font-bold text-slate-400">{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">{days}</div>
      </div>
    );
  };

  const CALENDARIO_ANUAL = () => (
    <div className="min-h-[29.7cm] p-8 pb-10 bg-white max-w-[21cm] mx-auto break-before-page text-[#0f172a]">
      <div className="flex justify-between items-center border-b-2 border-slate-200 pb-4 mb-6">
        <div>
          <h2 className="text-xl font-bold uppercase">{instName}</h2>
          <div className="text-sm font-medium text-slate-600 mt-1">Educação Infantil, Ensino Fundamental e Médio</div>
        </div>
        <div className="bg-slate-100 rounded border border-slate-200 p-2 px-4 shadow-sm text-right">
           <div className="text-xs font-bold text-slate-500 uppercase tracking-widest text-right">Calendário Anual e Estatísticas</div>
           <div className="text-indigo-600 font-black text-right mt-1">ANO LETIVO {currentYear}</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 mb-6">
         {Array.from({ length: 12 }).map((_, i) => renderCalendarMonth(i))}
      </div>
      <div className="border-t-2 border-slate-200 pt-4 mt-6 flex gap-6 break-inside-avoid">
        <div className="flex-[1.5]">
          <h4 className="font-bold text-xs mb-3 text-slate-700 uppercase tracking-widest">Legenda / Resumo</h4>
          <div className="flex flex-wrap gap-x-4 gap-y-2 mb-4">
            {MARK_TYPES.map(m => (
              <div key={m.id} className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-sm border" style={{ backgroundColor: '' + m.color + '40', borderColor: m.color }}></div>
                <span className="text-[10px] uppercase font-bold text-slate-600">{m.label}: {yearCounts[m.id] || 0}</span>
              </div>
            ))}
          </div>
          <div className="text-xs font-bold text-indigo-700 uppercase tracking-widest bg-indigo-50 inline-block p-2 rounded">
             Total de Dias Letivos no Ano: {totalLetivos}
          </div>
        </div>
        <div className="flex-1">
          <h4 className="font-bold text-xs mb-3 text-slate-700 uppercase tracking-widest">Dias da Semana</h4>
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <div className="bg-slate-50 p-1.5 rounded border border-slate-200 flex justify-between"><span>Seg</span> <strong>{dayCounts.segunda}</strong></div>
            <div className="bg-slate-50 p-1.5 rounded border border-slate-200 flex justify-between"><span>Ter</span> <strong>{dayCounts.terca}</strong></div>
            <div className="bg-slate-50 p-1.5 rounded border border-slate-200 flex justify-between"><span>Qua</span> <strong>{dayCounts.quarta}</strong></div>
            <div className="bg-slate-50 p-1.5 rounded border border-slate-200 flex justify-between"><span>Qui</span> <strong>{dayCounts.quinta}</strong></div>
            <div className="bg-slate-50 p-1.5 rounded border border-slate-200 flex justify-between"><span>Sex</span> <strong>{dayCounts.sexta}</strong></div>
            <div className="bg-slate-50 p-1.5 rounded border border-slate-200 flex justify-between"><span>Sáb</span> <strong>{dayCounts.sabado}</strong></div>
          </div>
        </div>
        <div className="flex-1">
          <h4 className="font-bold text-xs mb-3 text-slate-700 uppercase tracking-widest">Períodos Letivos</h4>
          <div className="text-[10px] space-y-1">
            {periods.map((p, i) => (
              <div key={i} className="flex justify-between border-b border-slate-100 pb-1">
                <span className="text-slate-600">{p.name}</span>
                <span className="font-bold text-slate-800">{countDaysInPeriod(p.start, p.end)} dias</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const QUADRO_TURMAS = () => (
    <div className="min-h-[29.7cm] p-8 pb-10 bg-white max-w-[21cm] mx-auto break-before-page text-[#0f172a]">
      <div className="flex justify-between items-center border-b-2 border-slate-200 pb-4 mb-6">
        <div>
          <h2 className="text-xl font-bold uppercase">{instName}</h2>
        </div>
        <div className="bg-slate-100 rounded border border-slate-200 p-2 px-4 shadow-sm text-right">
           <div className="text-xs font-bold text-slate-500 uppercase tracking-widest">Relação de Turmas e Professores</div>
           <div className="text-indigo-600 font-black mt-1">ANO LETIVO {currentYear}</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-10">
        <div className="w-full">
           <h3 className="text-lg font-black uppercase border-b-2 border-[#0f172a] pb-2 mb-4">Quadro de Turmas</h3>
           <table className="w-full text-sm border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 p-2 text-left font-bold text-xs uppercase tracking-wider">Turma / Nomenclatura</th>
                  <th className="border border-slate-300 p-2 text-center font-bold text-xs uppercase tracking-wider">Turno</th>
                  <th className="border border-slate-300 p-2 text-center font-bold text-xs uppercase tracking-wider">Aulas/Dia</th>
                </tr>
              </thead>
              <tbody>
                {state.turmas.map(t => (
                  <tr key={t.id} className="even:bg-slate-50">
                    <td className="border border-slate-300 p-2 font-medium">{t.nome}</td>
                    <td className="border border-slate-300 p-2 text-center">{t.turno}</td>
                    <td className="border border-slate-300 p-2 text-center">{t.tempos}</td>
                  </tr>
                ))}
              </tbody>
           </table>
        </div>
        
        <div className="w-full">
           <h3 className="text-lg font-black uppercase border-b-2 border-[#0f172a] pb-2 mb-4">Corpo Docente</h3>
           <table className="w-full text-sm border-collapse border border-slate-300">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 p-2 text-left font-bold text-xs uppercase tracking-wider">Nome do Docente</th>
                  <th className="border border-slate-300 p-2 text-left font-bold text-xs uppercase tracking-wider">Disciplinas/Atividades</th>
                </tr>
              </thead>
              <tbody>
                {state.professors.map(p => (
                  <tr key={p.id} className="even:bg-slate-50">
                    <td className="border border-slate-300 p-2 font-medium">{p.nome}</td>
                    <td className="border border-slate-300 p-2">{p.disciplinas}</td>
                  </tr>
                ))}
              </tbody>
           </table>
        </div>
      </div>
    </div>
  );

  const ROWS_PER_PAGE = 30;

  const renderTablePages = (table: FreqTable, isExtra: boolean) => {
    const pages = [];
    let remaining = [...table.rows];
    let pageNum = 1;

    while(remaining.length > 0) {
      const chunk = remaining.slice(0, ROWS_PER_PAGE);
      remaining = remaining.slice(ROWS_PER_PAGE);
      const isContinuation = pageNum > 1;

      pages.push(
        <div key={`${table.turma.id}-${table.disc}-${table.prof.id}-${table.periodName}-${pageNum}`} className="min-h-[29.7cm] p-8 pb-10 bg-white max-w-[21cm] mx-auto break-before-page text-[#0f172a] flex flex-col">
          <div className="flex justify-between items-center border-b-2 border-slate-200 pb-4 mb-4 shrink-0">
            <div>
              <h2 className="text-xl font-bold uppercase">{instName}</h2>
              <div className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mt-1">{state.institutionSettings?.nomeInstituicaoSubtitulo || "Educação Infantil, Ensino Fundamental e Médio"}</div>
            </div>
            <div className="bg-slate-50 rounded border border-slate-200 p-2 px-4 shadow-sm text-right">
              <div className="text-xs font-bold text-slate-600 uppercase tracking-widest">
                {isExtra ? 'FOLHA DE PONTO E ATIVIDADES EXTRACLASSE' : 'REGISTRO DE PONTO E CONTEÚDO'}
              </div>
              <div className="text-indigo-600 font-black text-right mt-1">ANO LETIVO {currentYear}</div>
            </div>
          </div>

          {!isContinuation ? (
            <div className="border border-slate-300 rounded p-4 mb-4 bg-slate-50 flex gap-6 shrink-0">
              <div className="flex-1">
                <div className="text-[9px] uppercase font-bold text-slate-500 tracking-widest mb-1">{isExtra ? 'ATIVIDADE / FUNÇÃO' : 'TURMA REG. / TURNO'}</div>
                <div className="font-black text-sm uppercase">{table.turma.nome} {table.turma.turno !== 'Extraclasse' ? `(${table.turma.turno})` : ''}</div>
              </div>
              {!isExtra && (
                <div className="flex-1">
                  <div className="text-[9px] uppercase font-bold text-slate-500 tracking-widest mb-1">DISCIPLINA</div>
                  <div className="font-black text-sm uppercase">{table.disc}</div>
                </div>
              )}
              <div className="flex-1">
                <div className="text-[9px] uppercase font-bold text-slate-500 tracking-widest mb-1">DOCENTE ENVOLVIDO</div>
                <div className="font-black text-sm uppercase">{table.prof.nome}</div>
              </div>
              <div className="flex-1">
                <div className="text-[9px] uppercase font-bold text-slate-500 tracking-widest mb-1">PERÍODO</div>
                <div className="font-black text-sm uppercase">{table.periodName}</div>
              </div>
            </div>
          ) : (
             <div className="text-xs font-bold text-slate-600 uppercase tracking-widest italic mb-4 shrink-0">
                (CONTINUAÇÃO: {table.turma.nome} - {table.disc} - {table.periodName})
             </div>
          )}

          
          <table className="w-full text-[11px] border-collapse border border-[#0f172a] table-fixed">
            <thead>
              <tr className="bg-slate-100 border-b border-[#0f172a]">
                <th className="border-r border-[#0f172a] py-1.5 px-2 w-[8%]">Nº</th>
                <th className="border-r border-[#0f172a] py-1.5 px-2 w-[12%]">DATA</th>
                <th className="border-r border-[#0f172a] py-1.5 px-2 w-[15%]">DIA DA SEM.</th>
                {isExtra ? (
                   <>
                     <th className="border-r border-[#0f172a] py-1.5 px-2 w-[25%] text-left">TIPO DE ATIVIDADE</th>
                     <th className="border-r border-[#0f172a] py-1.5 px-2 w-[20%] text-left">ASSINATURA</th>
                   </>
                ) : (
                   <>
                     <th className="border-r border-[#0f172a] py-1.5 px-2 w-[10%] text-center">AULAS</th>
                     <th className="border-r border-[#0f172a] py-1.5 px-2 w-[35%] text-left">ASSINATURA</th>
                   </>
                )}
                <th className="py-1.5 px-2 w-[20%] text-left">OBSERVAÇÃO</th>
              </tr>
            </thead>
            <tbody>
              {chunk.map((r, i) => {
                const globalIndex = (pageNum - 1) * ROWS_PER_PAGE + i + 1;
                return (
                  <tr key={i} className="border-b border-[#0f172a] last:border-b-0">
                    <td className="border-r border-[#0f172a] py-1.5 px-2 text-center font-bold text-slate-500">{globalIndex}</td>
                    <td className="border-r border-[#0f172a] py-1.5 px-2 text-center font-bold">{r.date}</td>
                    <td className="border-r border-[#0f172a] py-1.5 px-2 text-center">{r.diaSemana}</td>
                    {isExtra ? (
                       <>
                         <td className="border-r border-[#0f172a] py-1.5 px-2 text-center font-bold">{table.disc}</td>
                         <td className="border-r border-[#0f172a] py-1.5 px-2"></td>
                       </>
                    ) : (
                       <>
                         <td className="border-r border-[#0f172a] py-1.5 px-2 text-center font-bold">{r.aulas}</td>
                         <td className="border-r border-[#0f172a] py-1.5 px-2"></td>
                       </>
                    )}
                    <td className="py-1.5 px-2"></td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          
          {remaining.length === 0 && (
            <div className="flex border border-[#0f172a] border-t-0 bg-slate-50 mt-0">
              <div className="w-[45%] border-r border-[#0f172a] py-1.5 px-2 text-xs font-bold text-slate-700">TOTAL DE AULAS NO PERÍODO</div>
              <div className="w-[10%] border-r border-[#0f172a] py-1.5 px-2 text-center font-black">{table.rows.reduce((sum, r) => sum + r.aulas, 0)}</div>
              <div className="flex-1"></div>
            </div>
          )}

          {remaining.length === 0 && (
            <div className="mt-auto border-t-2 border-[#0f172a] w-[60%] mx-auto text-center pt-2 shrink-0" style={{ marginTop: 'auto', paddingTop: '8px' }}>
               <div className="text-xs font-bold uppercase">{state.institutionSettings?.nomeCoordenacao || "_________________________________"}</div>
               <div className="text-[10px] text-slate-500 uppercase font-bold mt-1">Coordenação Pedagógica</div>
               <div className="text-[9px] text-slate-400">Visto para Homologação do Período</div>
            </div>
          )}
        </div>
      );
      pageNum++;
    }

    return pages;
  };

  const TERMO_ENCERRAMENTO = () => (
    <div className="min-h-[29.7cm] p-10 bg-white flex flex-col justify-center max-w-[21cm] mx-auto break-before-page">
      <h2 className="text-2xl font-black text-[#0f172a] text-center mb-8 uppercase tracking-widest border-b-2 border-[#1e293b] pb-4">Termo de Encerramento</h2>
      <p className="text-justify text-[#1e293b] leading-loose text-lg mb-6">
        Encerra-se este <strong>LIVRO DE PONTO COMPLETO</strong>, contendo os registros consolidados de assiduidade, conteúdo ministrado e horas-atividade dos docentes vinculados à instituição escolar <strong>{instName}</strong>, para o Ano Letivo concluído de {currentYear}.
      </p>
      <p className="text-justify text-[#1e293b] leading-loose text-lg mb-12">
        Declaramos que todas as páginas foram devidamente vistadas e chanceladas pela coordenação pedagógica e gestão administrativa ao longo de sua execução, conforme regimento e normativas da Secretaria de Educação.
      </p>

      <div className="text-right text-[#1e293b] text-lg date-line mb-32">
        Município/Estado, ____/____/________.
      </div>
      
      <div className="flex justify-between w-full px-4 mt-20 text-center">
        <div className="w-[45%] flex flex-col items-center">
          <div className="border-t-2 border-[#0f172a] w-full pt-2 text-xs font-bold text-[#0f172a] uppercase">{state.institutionSettings?.nomeSecretario || "_________________________________"}</div>
          <div className="text-[10px] text-slate-600 font-bold uppercase mt-1">Secretário(a) Escolar</div>
          <div className="text-[10px] text-slate-500">Matrícula: {state.institutionSettings?.matSecretario || "______________"}</div>
        </div>
        <div className="w-[45%] flex flex-col items-center">
          <div className="border-t-2 border-[#0f172a] w-full pt-2 text-xs font-bold text-[#0f172a] uppercase">{state.institutionSettings?.nomeDiretor || "_________________________________"}</div>
          <div className="text-[10px] text-slate-600 font-bold uppercase mt-1">Diretor / Gestor Escolar</div>
          <div className="text-[10px] text-slate-500">Matrícula: {state.institutionSettings?.matDiretor || "______________"}</div>
        </div>
      </div>
    </div>
  );

  const handlePrint = () => {
    const content = document.getElementById('livro-ponto-content-to-print');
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
    printWindow.document.write('<title>Livro de Ponto - Impressão</title>');
    printWindow.document.write(styles);
    printWindow.document.write('<style>');
    printWindow.document.write('@page { size: A4 portrait; margin: 0; }');
    printWindow.document.write('body { background-color: white !important; color: black !important; margin: 0; padding: 0; }');
    printWindow.document.write('table, th, td { border-color: #0f172a !important; color: #0f172a !important; }');
    printWindow.document.write('.print\\:hidden { display: none !important; }');
    printWindow.document.write('</style>');
    printWindow.document.write('</head>');
    printWindow.document.write('<body class="bg-white text-black m-0 p-0">');
    printWindow.document.write(content.innerHTML);
    printWindow.document.write('</body>');
    printWindow.document.write('</html>');

    printWindow.document.close();
    setTimeout(() => { printWindow.focus(); printWindow.print(); }, 500);
  };

  return (
    <div className="print:m-0 print:p-0 print:bg-white bg-slate-900 w-full min-h-screen">
      <div className="print:hidden p-4 bg-indigo-600 text-white text-center flex items-center justify-between shadow-xl mb-4 rounded-xl">
         <div>
           <h3 className="font-bold">Modo de Impressão</h3>
           <p className="text-xs text-indigo-200">Recomendado: Salvar como PDF mantendo Margens Nulas (Sem Margens).</p>
         </div>

<button onClick={handlePrint} className="bg-white text-indigo-700 px-6 py-2 rounded font-bold shadow hover:bg-slate-100 transition">
Imprimir / Salvar PDF
</button>
</div>
<div id="livro-ponto-content-to-print" className="print:mt-0">{mode === 'completo' && <HEADER_CAPA />}
        {mode === 'completo' && <TERMO_ABERTURA />}
        {mode === 'completo' && <DADOS_INSTITUCIONAIS />}
        {mode === 'completo' && <CALENDARIO_ANUAL />}
        {mode === 'completo' && <QUADRO_TURMAS />}
        
        {/* Tabelas Regulares */}
        {mode === 'completo' && standardTables.map(t => renderTablePages(t, false))}

        {/* Tabelas Extra (Planejamentos, etc) */}
        {(mode === 'extra' || (mode === 'completo' && extraTables.length > 0)) && <CAPA_EXTRA />}
        {extraTables.map(t => renderTablePages(t, true))}

        {mode === 'completo' && <TERMO_ENCERRAMENTO />}
      </div>
      
      <style>{`
        @media print {
          html, body {
            margin: 0;
            padding: 0;
            background: white !important;
          }
          @page {
            size: A4 portrait;
            margin: 0;
          }
          .break-before-page {
            page-break-before: always;
          }
        }
      `}</style>
    </div>
  );
}
