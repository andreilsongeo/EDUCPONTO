import { useState, useEffect } from 'react';
import { Save } from 'lucide-react';
import { AppState, MatrixCell } from '../types';

export default function MatrixPage({ state }: { state: AppState }) {
  const [turmaId, setTurmaId] = useState('');
  const [matrix, setMatrix] = useState<Record<string, MatrixCell>>({});

  useEffect(() => {
    if (turmaId) {
      setMatrix(state.matrices[turmaId] || {});
    } else {
      setMatrix({});
    }
  }, [turmaId, state.matrices]);

  const handleSave = () => {
    if (!turmaId) return;
    state.saveMatrices({ ...state.matrices, [turmaId]: matrix });
    alert('Matriz salva com sucesso!');
  };

  const updateCell = (cellKey: string, field: 'profId' | 'disc', value: string) => {
    setMatrix(prev => ({
      ...prev,
      [cellKey]: {
        ...(prev[cellKey] || { profId: '', disc: '' }),
        [field]: value
      }
    }));
  };

  const turma = state.turmas.find(t => t.id === turmaId);
  const dias = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'];
  const allDiscs = Array.from(new Set(state.professors.flatMap(p => p.disciplinas.split(',').map(d => d.trim()).filter(Boolean))));

  return (
    <div className="p-5 fade-in">
      <div className="flex items-center gap-3 mb-4">
        <h2 className="text-xl font-bold text-white">Matriz de Alocação</h2>
        <select value={turmaId} onChange={e => setTurmaId(e.target.value)} className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-indigo-500 text-white">
          <option value="">Selecione uma turma</option>
          {state.turmas.map(t => (
            <option key={t.id} value={t.id}>{t.nome} ({t.turno})</option>
          ))}
        </select>
        <button onClick={handleSave} className="ml-auto px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium transition flex items-center gap-1.5 text-white">
          <Save className="w-4 h-4" /> Salvar Matriz
        </button>
      </div>

      {turma ? (
        <div className="overflow-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr>
                <th className="p-2 text-left text-slate-500 border-b border-slate-800">Tempo</th>
                {dias.map(d => <th key={d} className="p-2 text-center text-slate-500 border-b border-slate-800 min-w-[120px]">{d}</th>)}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: turma.tempos }).map((_, tIdx) => {
                const t = tIdx + 1;
                return (
                  <tr key={t}>
                    <td className="p-2 text-slate-400 border-b border-slate-800 font-mono">{t}º</td>
                    {dias.map((_, di) => {
                      const cellKey = `${di}-${t}`;
                      const cell = matrix[cellKey] || { profId: '', disc: '' };
                      
                      const isSpecial = turma.nome.includes('APE') || turma.nome.includes('PCA') || turma.nome.includes('Planejamento');
                      const allocations = cell.allocations || (cell.profId ? [{profId: cell.profId, disc: cell.disc}] : []);
                      
                      const updateAlloc = (idx, field, val) => {
                         const newAllocs = [...allocations];
                         newAllocs[idx] = { ...newAllocs[idx], [field]: val };
                         setMatrix(prev => ({ ...prev, [cellKey]: { ...cell, allocations: newAllocs } }));
                      };
                      const addAlloc = () => {
                         setMatrix(prev => ({ ...prev, [cellKey]: { ...cell, allocations: [...allocations, {profId: '', disc: ''}] } }));
                      };
                      const removeAlloc = (idx) => {
                         const newAllocs = allocations.filter((_, i) => i !== idx);
                         setMatrix(prev => ({ ...prev, [cellKey]: { ...cell, allocations: newAllocs } }));
                      };

                      return (
                        <td key={di} className="p-1 border-b border-slate-800 min-w-[120px] align-top">
                          {isSpecial ? (
                            <div className="space-y-2">
                              {allocations.map((alloc, idx) => (
                                <div key={idx} className="flex flex-col gap-1 relative bg-slate-800/50 p-1 rounded">
                                  <select value={alloc.profId} onChange={e => updateAlloc(idx, 'profId', e.target.value)} className="w-full bg-slate-900 text-slate-200 border border-slate-700 rounded px-1 py-1 focus:outline-none focus:border-indigo-500">
                                    <option value="">Professor</option>
                                    {state.professors.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                                  </select>
                                  <input type="text" placeholder="Atividade / Função" value={alloc.disc || ''} onChange={e => updateAlloc(idx, 'disc', e.target.value)} className="w-full bg-slate-800 text-slate-200 border border-slate-700 rounded px-1 py-1 text-[10px] focus:outline-none focus:border-indigo-500" />
                                  <div className="flex justify-end">
                                    <button onClick={() => removeAlloc(idx)} className="text-red-400 hover:bg-red-400/20 px-2 py-0.5 rounded text-xs">Remover</button>
                                  </div>
                                </div>
                              ))}
                              <button onClick={addAlloc} className="text-[10px] text-indigo-400 hover:text-indigo-300 w-full text-center py-1">+ Adicionar</button>
                            </div>
                          ) : (
                            <>
                              <select value={cell.profId} onChange={e => updateCell(cellKey, 'profId', e.target.value)} className="w-full bg-slate-900 text-slate-200 border border-slate-700 rounded px-1 py-1 mb-1 focus:outline-none focus:border-indigo-500">
                                <option value="">Professor</option>
                                {state.professors.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
                              </select>
                              <select value={cell.disc} onChange={e => updateCell(cellKey, 'disc', e.target.value)} className="w-full bg-slate-900 text-slate-200 border border-slate-700 rounded px-1 py-1 focus:outline-none focus:border-indigo-500">
                                <option value="">Disciplina</option>
                                {allDiscs.map(d => <option key={d} value={d}>{d}</option>)}
                              </select>
                            </>
                          )}
                        </td>
                      );

                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-slate-500 text-sm text-center py-8">Selecione uma turma para configurar a matriz curricular.</p>
      )}
    </div>
  );
}
