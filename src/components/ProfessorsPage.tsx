import { useState } from 'react';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { AppState, Professor } from '../types';

export default function ProfessorsPage({ state }: { state: AppState }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [disciplinas, setDisciplinas] = useState('');

  const handleAdd = () => {
    setIsEditing(true);
    setEditingId(null);
    setNome('');
    setDisciplinas('');
  };

  const handleEdit = (p: Professor) => {
    setIsEditing(true);
    setEditingId(p.id);
    setNome(p.nome);
    setDisciplinas(p.disciplinas);
  };

  const handleDelete = (id: string) => {
    state.saveProfessors(state.professors.filter(p => p.id !== id));
  };

  const handleSave = () => {
    if (!nome.trim()) return;
    if (editingId) {
      state.saveProfessors(state.professors.map(p => p.id === editingId ? { ...p, nome, disciplinas } : p));
    } else {
      state.saveProfessors([...state.professors, { id: 'prof_' + Date.now(), nome, disciplinas }]);
    }
    setIsEditing(false);
  };

  return (
    <div className="p-5 max-w-3xl mx-auto fade-in">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-white">Professores</h2>
        <button onClick={handleAdd} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium transition flex items-center gap-1.5 text-white">
          <Plus className="w-4 h-4" /> Novo Professor
        </button>
      </div>

      {isEditing && (
        <div className="bg-slate-900 rounded-xl p-4 mb-4 border border-slate-800">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Nome</label>
              <input value={nome} onChange={e => setNome(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" placeholder="Nome do professor" />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Disciplinas</label>
              <input value={disciplinas} onChange={e => setDisciplinas(e.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" placeholder="Ex: Matemática, Física" />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={handleSave} className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm transition text-white">Salvar</button>
            <button onClick={() => setIsEditing(false)} className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-sm transition text-white">Cancelar</button>
          </div>
        </div>
      )}

      <div className="space-y-2">
        {state.professors.map(p => (
          <div key={p.id} className="flex items-center justify-between bg-slate-900 rounded-xl px-4 py-3 border border-slate-800">
            <div>
              <div className="text-sm font-medium text-white">{p.nome}</div>
              <div className="text-xs text-slate-400">{p.disciplinas}</div>
            </div>
            <div className="flex gap-1.5">
              <button onClick={() => handleEdit(p)} className="p-1.5 rounded-lg hover:bg-slate-700 transition"><Edit className="w-4 h-4 text-slate-400" /></button>
              <button onClick={() => handleDelete(p.id)} className="p-1.5 rounded-lg hover:bg-red-900/30 transition"><Trash2 className="w-4 h-4 text-red-400" /></button>
            </div>
          </div>
        ))}
        {state.professors.length === 0 && !isEditing && (
          <p className="text-slate-500 text-sm text-center py-8">Nenhum professor cadastrado.</p>
        )}
      </div>
    </div>
  );
}
