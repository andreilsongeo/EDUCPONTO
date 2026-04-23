/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Calendar, User, Users, Grid3X3, FileText, Plus, Trash2, Edit, Database, Settings } from 'lucide-react';
import { useAppState } from './hooks/useAppState';
import CalendarPage from './components/CalendarPage';
import ProfessorsPage from './components/ProfessorsPage';
import TurmasPage from './components/TurmasPage';
import MatrixPage from './components/MatrixPage';
import ReportsPage from './components/ReportsPage';
import BackupPage from './components/BackupPage';

export default function App() {
  const [currentPage, setCurrentPage] = useState('calendario');
  const [showNewCalModal, setShowNewCalModal] = useState(false);
  const [showEditCalModal, setShowEditCalModal] = useState(false);
  const state = useAppState();

  const navItems = [
    { id: 'calendario', label: 'Calendário', icon: Calendar, section: 'Planejamento' },
    { id: 'professores', label: 'Professores', icon: User, section: 'Acadêmico' },
    { id: 'turmas', label: 'Turmas', icon: Users, section: 'Acadêmico' },
    { id: 'matriz', label: 'Matriz de Alocação', icon: Grid3X3, section: 'Horários' },
    { id: 'relatorios', label: 'Relatórios', icon: FileText, section: 'Relatórios' },
    { id: 'backup', label: 'Configurações', icon: Settings, section: 'Sistema' },
  ];

  const handleDeleteCalendar = () => {
    if (state.activeCalendarId && confirm('Tem certeza que deseja excluir este calendário? Todas as turmas, matrizes e datas serão perdidas.')) {
      state.deleteCalendar(state.activeCalendarId);
    }
  };

  const handleEditCalendarSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (state.activeCalendarId) {
      state.updateCalendar(state.activeCalendarId, {
        name: fd.get('name') as string,
        year: parseInt(fd.get('year') as string),
      });
    }
    setShowEditCalModal(false);
  };

  return (
    <div className="h-full flex bg-slate-950 text-slate-200 overflow-hidden font-sans">
      <nav className="w-56 bg-slate-900 border-r border-slate-800 flex flex-col h-full shrink-0 print:hidden">
        <div className="p-4 border-b border-slate-800">
          <h1 className="text-lg font-bold text-indigo-400 truncate">Calendário Acadêmico</h1>
          <p className="text-xs text-slate-500 mt-0.5 truncate">Minha Escola</p>
        </div>
        
        <div className="p-4 border-b border-slate-800 bg-slate-900/50">
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">Calendário Letivo</label>
            {state.activeCalendarId && (
              <div className="flex items-center gap-2">
                <button onClick={() => setShowEditCalModal(true)} className="text-slate-400 hover:text-indigo-300 transition" title="Editar Calendário">
                  <Edit className="w-3.5 h-3.5" />
                </button>
                <button onClick={handleDeleteCalendar} className="text-slate-400 hover:text-red-300 transition" title="Excluir Calendário">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
          <select 
            value={state.activeCalendarId || ''} 
            onChange={e => state.setActiveCalendarId(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:border-indigo-500 text-white mb-2"
          >
            <option value="" disabled>Selecione um calendário</option>
            {state.calendars.map(c => (
              <option key={c.id} value={c.id}>{c.name} ({c.year})</option>
            ))}
          </select>
          <button onClick={() => setShowNewCalModal(true)} className="w-full py-1.5 rounded-lg bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 text-xs font-medium transition flex items-center justify-center gap-1.5">
            <Plus className="w-3 h-3" /> Novo Calendário
          </button>
        </div>

        <div className="flex-1 overflow-auto py-2">
          {navItems.map((item, index) => {
            const showSection = index === 0 || navItems[index - 1].section !== item.section;
            return (
              <div key={item.id}>
                {showSection && (
                  <div className="px-3 mt-3 mb-1 text-[10px] font-semibold text-slate-600 uppercase tracking-wider">
                    {item.section}
                  </div>
                )}
                <button
                  onClick={() => setCurrentPage(item.id)}
                  className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2.5 transition-all ${
                    currentPage === item.id ? 'bg-indigo-500/20 border-l-4 border-indigo-400' : 'hover:bg-indigo-500/10 border-l-4 border-transparent'
                  }`}
                >
                  <item.icon className={`w-4 h-4 ${currentPage === item.id ? 'text-indigo-400' : 'text-slate-400'}`} />
                  {item.label}
                </button>
              </div>
            );
          })}
        </div>
      </nav>
      <main className="flex-1 h-full overflow-auto relative">
        {!state.activeCalendarId && currentPage !== 'professores' && currentPage !== 'backup' ? (
          <div className="flex items-center justify-center h-full text-slate-500 flex-col gap-3 fade-in">
            <Calendar className="w-12 h-12 opacity-20" />
            <p>Selecione ou crie um calendário letivo para começar.</p>
            <button onClick={() => setShowNewCalModal(true)} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium transition text-white">
              Criar Calendário
            </button>
          </div>
        ) : (
          <>
            {currentPage === 'calendario' && <CalendarPage state={state} />}
            {currentPage === 'professores' && <ProfessorsPage state={state} />}
            {currentPage === 'turmas' && <TurmasPage state={state} />}
            {currentPage === 'matriz' && <MatrixPage state={state} />}
            {currentPage === 'relatorios' && <ReportsPage state={state} />}
            {currentPage === 'backup' && <BackupPage state={state} />}
          </>
        )}
      </main>

      {showNewCalModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 fade-in">
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 w-96 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">Novo Calendário Letivo</h3>
            <form onSubmit={(e) => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              state.addCalendar({
                id: 'cal_' + Date.now(),
                name: fd.get('name') as string,
                year: parseInt(fd.get('year') as string),
                marks: {},
                saturdayEquivs: {},
                periodConfigs: {},
                turmas: [],
                matrices: {}
              });
              setShowNewCalModal(false);
            }}>
              <div className="space-y-3 mb-6">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nome do Calendário</label>
                  <input name="name" required placeholder="Ex: Ensino Médio 2025" className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Ano Letivo</label>
                  <input name="year" type="number" required defaultValue={new Date().getFullYear()} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium transition text-white">Criar</button>
                <button type="button" onClick={() => setShowNewCalModal(false)} className="flex-1 px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm transition text-white">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showEditCalModal && state.activeCalendar && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 fade-in">
          <div className="bg-slate-900 rounded-xl border border-slate-800 p-6 w-96 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">Editar Calendário Letivo</h3>
            <form onSubmit={handleEditCalendarSubmit}>
              <div className="space-y-3 mb-6">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nome do Calendário</label>
                  <input name="name" required defaultValue={state.activeCalendar.name} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Ano Letivo</label>
                  <input name="year" type="number" required defaultValue={state.activeCalendar.year} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" className="flex-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium transition text-white">Salvar</button>
                <button type="button" onClick={() => setShowEditCalModal(false)} className="flex-1 px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm transition text-white">Cancelar</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
