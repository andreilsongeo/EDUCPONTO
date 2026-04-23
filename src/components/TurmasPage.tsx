import { useState } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { AppState, Turma } from '../types';

export default function TurmasPage({ state }: { state: AppState }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [turno, setTurno] = useState('Matutino');
  const [tempos, setTempos] = useState(5);

  const handleAdd = () => {
    setIsEditing(true);
    setEditingId(null);
    setNome('');
    setTurno('Matutino');
    setTempos(5);
  };

  const handleEdit = (t: Turma) => {
    setIsEditing(true);
    setEditingId(t.id);
    setNome(t.nome);
    setTurno(t.turno);
    setTempos(t.tempos);
  };

  const handleDelete = (id: string) => {
    state.saveTurmas(state.turmas.filter(t => t.id !== id));
  };

  const handleSave = () => {
    if (!nome.trim()) return;
    if (editingId) {
      state.saveTurmas(state.turmas.map(t => t.id === editingId ? { ...t, nome, turno, tempos } : t));
    } else {
      state.saveTurmas([...state.turmas, { id: 'turma_' + Date.now(), nome, turno, tempos }]);
    }
    setIsEditing(false);
  };

  return (
    <div className="p-5 max-w-3xl mx-auto fade-in">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-white">Turmas</h2>
        <button onClick={handleAdd} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium transition flex items-center gap-1.5 text-white">
          <Plus className="w-4 h-4" /> Nova Turma
        </button>
      </div>

      {isEditing && (
        <div className="bg-slate-900 rounded-xl p-4 mb-4 border border-slate-800">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Nome da Turma</label>
              <input value={nome} onChange={e => setNome(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" placeholder="Ex: 6º A" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Turno</label>
              <select value={turno} onChange={e => setTurno(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white">
                <option value="Matutino">Matutino</option>
                <option value="Vespertino">Vespertino</option>
                <option value="Noturno">Noturno</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Tempos de Aula</label>
              <input type="number" min="1" max="10" value={tempos} onChange={e => setTempos(parseInt(e.target.value) || 5)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleSave} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm transition text-white">Salvar</button>
            <button onClick={() => setIsEditing(false)} className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm transition text-white">Cancelar</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {state.turmas.map(t => (
          <div key={t.id} className="flex items-center justify-between bg-slate-900 rounded-xl px-4 py-3 border border-slate-800">
            <div>
              <div className="text-sm font-medium text-white">{t.nome}</div>
              <div className="text-xs text-slate-400">{t.turno} • {t.tempos} tempos</div>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => handleEdit(t)} className="p-1.5 rounded-lg hover:bg-slate-700 transition"><Edit className="w-4 h-4 text-slate-400" /></button>
              <button onClick={() => handleDelete(t.id)} className="p-1.5 rounded-lg hover:bg-red-900/30 transition"><Trash2 className="w-4 h-4 text-red-400" /></button>
            </div>
          </div>
        ))}
        {state.turmas.length === 0 && !isEditing && (
          <p className="text-slate-500 text-sm text-center py-8">Nenhuma turma cadastrada.</p>
        )}
      </div>
    </div>
  );
}
