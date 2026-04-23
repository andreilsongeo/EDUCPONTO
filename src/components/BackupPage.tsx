import React, { useState, useRef, useEffect } from 'react';
import { Download, Upload, AlertTriangle, CheckCircle2, Database, Settings, Save, Building2 } from 'lucide-react';
import { AppState, InstitutionSettings } from '../types';

export default function BackupPage({ state }: { state: AppState }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{type: 'success'|'error', msg: string} | null>(null);

  const [instSettings, setInstSettings] = useState<InstitutionSettings>({
    nomeRedeTitulo: '',
    nomeRedeSubtitulo: '',
    logoUrl: '',
    nomeInstituicaoTitulo: '',
    nomeInstituicaoSubtitulo: '',
    email: '',
    telefone: '',
    endereco: '',
    cnpj: '',
    nomeDiretor: '',
    matDiretor: '',
    nomeViceDiretor: '',
    matViceDiretor: '',
    nomeCoordenacao: '',
    matCoordenacao: '',
    equipeGestora: '',
    equipePedagogica: '',
    equipeTecnica: '',
    nomeSecretario: '',
    matSecretario: ''
  });

  useEffect(() => {
    if (state.institutionSettings) {
      setInstSettings(state.institutionSettings);
    }
  }, [state.institutionSettings]);

  const handleSaveInstitution = () => {
    state.saveInstitutionSettings(instSettings);
    setStatus({ type: 'success', msg: 'Configurações institucionais salvas com sucesso!' });
    setTimeout(() => setStatus(null), 3000);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setInstSettings(prev => ({ ...prev, logoUrl: event.target?.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleExport = () => {
    try {
      const data = {
        ac_calendars: localStorage.getItem('ac_calendars'),
        ac_activeCalendarId: localStorage.getItem('ac_activeCalendarId'),
        ac_professors: localStorage.getItem('ac_professors'),
        ac_turmas: localStorage.getItem('ac_turmas'),
        ac_matrices: localStorage.getItem('ac_matrices'),
        ac_marks: localStorage.getItem('ac_marks'),
        ac_periodConfigs: localStorage.getItem('ac_periodConfigs'),
        ac_saturdayEquivs: localStorage.getItem('ac_saturdayEquivs'),
        ac_institution: localStorage.getItem('ac_institution'),
      };
      
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `backup_calendario_${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      setStatus({ type: 'success', msg: 'Backup exportado com sucesso!' });
    } catch (err) {
      setStatus({ type: 'error', msg: 'Erro ao exportar o backup.' });
    }
  };

  
  const handleLoadTestData = () => {
    try {
      const professors = [
        { id: 'p1', nome: 'Alan Turing', disciplinas: 'Matemática, Lógica' },
        { id: 'p2', nome: 'Marie Curie', disciplinas: 'Física, Química' },
        { id: 'p3', nome: 'Machado de Assis', disciplinas: 'Literatura, Gramática' },
        { id: 'p4', nome: 'Paulo Freire', disciplinas: 'Pedagogia, Filosofia' },
        { id: 'p5', nome: 'Carl Sagan', disciplinas: 'Astronomia, Ciências' },
        { id: 'p6', nome: 'Ada Lovelace', disciplinas: 'Programação, Robótica'}
      ];

      const turmas = [
        { id: 't1', nome: '1º Ano A', turno: 'Manhã', tempos: 5 },
        { id: 't2', nome: '2º Ano A', turno: 'Manhã', tempos: 5 },
        { id: 't3', nome: '3º Ano B', turno: 'Tarde', tempos: 5 }
      ];

      const matrices = {
        't1': {
          '1-0': { profId: 'p1', disc: 'Matemática' },
          '1-1': { profId: 'p1', disc: 'Matemática' },
          '1-2': { profId: 'p2', disc: 'Física' },
          '2-0': { profId: 'p3', disc: 'Literatura' },
          '2-1': { profId: 'p6', disc: 'Programação' }
        },
        't2': {
          '1-0': { profId: 'p2', disc: 'Física' },
          '3-1': { profId: 'p5', disc: 'Ciências' }
        }
      };

      const calendars = [
        {
          id: 'cal_test_2025',
          name: 'Calendário de Testes 2025',
          year: 2025,
          marks: Object.assign({
            '2025-02-10': 'inicio_aulas',
            '2025-03-03': 'feriado',
            '2025-03-04': 'feriado'
          }, Array.from({length: 120}).reduce((acc: Record<string, string>, _, i) => {
              const d = new Date(2025, 1, 11 + i);
              if (d.getDay() !== 0 && d.getDay() !== 6 && d.getMonth() < 7) {
                 const key = d.toISOString().split('T')[0];
                 acc[key] = 'dia_letivo';
              }
              return acc;
          }, {}), {
            '2025-04-18': 'feriado',
            '2025-04-21': 'feriado',
            '2025-05-01': 'feriado',
            '2025-05-17': 'sabado_letivo'
          }),
          saturdayEquivs: {
            '2025-05-17': 'terca'
          },
          periodConfigs: {
            'Bimestre 1': { start: '2025-02-10', end: '2025-04-20', type: 'bimestre' }
          },
          turmas: turmas,
          matrices: matrices
        }
      ];

      localStorage.setItem('ac_calendars', JSON.stringify(calendars));
      localStorage.setItem('ac_activeCalendarId', JSON.stringify('cal_test_2025'));
      localStorage.setItem('ac_professors', JSON.stringify(professors));

      setStatus({ type: 'success', msg: 'Dados de teste injetados com sucesso! Recarregando...' });
      setTimeout(() => window.location.reload(), 1500);
    } catch (err) {
      setStatus({ type: 'error', msg: 'Erro ao injetar dados de teste.' });
    }
  };


  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result as string;
        const data = JSON.parse(content);
        
        if (data.ac_calendars !== undefined || data.ac_professors !== undefined) {
          if (data.ac_calendars) localStorage.setItem('ac_calendars', data.ac_calendars);
          if (data.ac_activeCalendarId) localStorage.setItem('ac_activeCalendarId', data.ac_activeCalendarId);
          if (data.ac_professors) localStorage.setItem('ac_professors', data.ac_professors);
          if (data.ac_turmas) localStorage.setItem('ac_turmas', data.ac_turmas);
          if (data.ac_matrices) localStorage.setItem('ac_matrices', data.ac_matrices);
          if (data.ac_marks) localStorage.setItem('ac_marks', data.ac_marks);
          if (data.ac_periodConfigs) localStorage.setItem('ac_periodConfigs', data.ac_periodConfigs);
          if (data.ac_saturdayEquivs) localStorage.setItem('ac_saturdayEquivs', data.ac_saturdayEquivs);
          if (data.ac_institution) localStorage.setItem('ac_institution', data.ac_institution);
          
          setStatus({ type: 'success', msg: 'Dados importados com sucesso! Recarregando a aplicação...' });
          setTimeout(() => window.location.reload(), 1500);
        } else {
          setStatus({ type: 'error', msg: 'Arquivo de backup inválido ou incompatível.' });
        }
      } catch (err) {
        setStatus({ type: 'error', msg: 'Erro ao ler o arquivo. Certifique-se de que é um JSON válido.' });
      }
    };
    reader.readAsText(file);
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="p-5 max-w-4xl mx-auto fade-in h-full overflow-auto">
      <div className="flex items-center gap-3 mb-6">
        <Settings className="w-6 h-6 text-indigo-400" />
        <h2 className="text-2xl font-bold text-white">Configurações</h2>
      </div>

      {status && (
        <div className={`p-4 mb-6 rounded-lg flex items-center gap-3 text-sm ${status.type === 'success' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-red-500/10 text-red-400 border border-red-500/20'}`}>
          {status.type === 'success' ? <CheckCircle2 className="w-5 h-5 cursor-pointer" onClick={() => setStatus(null)} /> : <AlertTriangle className="w-5 h-5 cursor-pointer" onClick={() => setStatus(null)} />}
          {status.msg}
        </div>
      )}

      {/* DADOS INSTITUCIONAIS */}
      <div className="bg-slate-900 rounded-xl p-6 border border-slate-800 space-y-6 mb-8">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-4">
          <Building2 className="w-5 h-5 text-indigo-400" />
          <h3 className="text-lg font-semibold text-white">Dados Institucionais do Calendário Acadêmico</h3>
        </div>
        <p className="text-sm text-slate-400">
          Cadastro centralizado de informações da escola para padronizar cabeçalhos e timbres de todos os documentos gerados pelo sistema.
        </p>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-widest border-b border-slate-800 pb-2">Identidade Visual e Rede</h4>
            
            <div className="bg-slate-800/30 p-4 rounded-xl border border-slate-700/50 flex flex-col items-center">
              {instSettings.logoUrl ? (
                <img src={instSettings.logoUrl} alt="Logo" className="h-24 object-contain mb-3" />
              ) : (
                <div className="w-24 h-24 bg-slate-800 rounded-lg flex items-center justify-center border-2 border-dashed border-slate-600 mb-3 text-xs text-slate-500 text-center p-2">Sem Logo</div>
              )}
              <label className="bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 px-3 py-1.5 rounded text-xs font-medium cursor-pointer transition">
                Fazer Upload do Logo
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Nome da Rede (Título)</label>
              <input value={instSettings.nomeRedeTitulo} onChange={e => setInstSettings({...instSettings, nomeRedeTitulo: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" placeholder="Ex: SECRETARIA DE ESTADO DA EDUCAÇÃO" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Nome da Rede (Subtítulo)</label>
              <input value={instSettings.nomeRedeSubtitulo} onChange={e => setInstSettings({...instSettings, nomeRedeSubtitulo: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" placeholder="Ex: Secretaria Adjunta de Avaliação" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Nome da Instituição (Título)</label>
              <input value={instSettings.nomeInstituicaoTitulo} onChange={e => setInstSettings({...instSettings, nomeInstituicaoTitulo: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" placeholder="Ex: ESCOLA ESTADUAL DE TEMPO INTEGRAL" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Nome da Instituição (Subtítulo)</label>
              <input value={instSettings.nomeInstituicaoSubtitulo} onChange={e => setInstSettings({...instSettings, nomeInstituicaoSubtitulo: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" placeholder="Ex: PROFESSOR JOÃO DA SILVA" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">CNPJ</label>
                <input value={instSettings.cnpj} onChange={e => setInstSettings({...instSettings, cnpj: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Telefone</label>
                <input value={instSettings.telefone} onChange={e => setInstSettings({...instSettings, telefone: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">E-mail de Contato</label>
              <input value={instSettings.email} onChange={e => setInstSettings({...instSettings, email: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Endereço Completo</label>
              <input value={instSettings.endereco} onChange={e => setInstSettings({...instSettings, endereco: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-slate-300 uppercase tracking-widest border-b border-slate-800 pb-2">Equipe e Gestão</h4>
            
            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-400 mb-1">Nome do(a) Diretor(a)</label>
                <input value={instSettings.nomeDiretor} onChange={e => setInstSettings({...instSettings, nomeDiretor: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Matrícula</label>
                <input value={instSettings.matDiretor} onChange={e => setInstSettings({...instSettings, matDiretor: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-400 mb-1">Nome do(a) Vice</label>
                <input value={instSettings.nomeViceDiretor} onChange={e => setInstSettings({...instSettings, nomeViceDiretor: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Matrícula</label>
                <input value={instSettings.matViceDiretor} onChange={e => setInstSettings({...instSettings, matViceDiretor: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-400 mb-1">Coordenação Pedagógica</label>
                <input value={instSettings.nomeCoordenacao} onChange={e => setInstSettings({...instSettings, nomeCoordenacao: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Matrícula</label>
                <input value={instSettings.matCoordenacao} onChange={e => setInstSettings({...instSettings, matCoordenacao: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-400 mb-1">Secretário(a) Escolar</label>
                <input value={instSettings.nomeSecretario} onChange={e => setInstSettings({...instSettings, nomeSecretario: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Matrícula</label>
                <input value={instSettings.matSecretario} onChange={e => setInstSettings({...instSettings, matSecretario: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white" />
              </div>
            </div>

            <div className="pt-2">
              <label className="block text-xs font-medium text-slate-400 mb-1">Equipe Gestora (Nominativa - Ex: João (Diretor), Maria (Vice))</label>
              <textarea value={instSettings.equipeGestora} onChange={e => setInstSettings({...instSettings, equipeGestora: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white h-20 resize-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Equipe Pedagógica (Nominativa)</label>
              <textarea value={instSettings.equipePedagogica} onChange={e => setInstSettings({...instSettings, equipePedagogica: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white h-20 resize-none" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Equipe Técnica (Nominativa)</label>
              <textarea value={instSettings.equipeTecnica} onChange={e => setInstSettings({...instSettings, equipeTecnica: e.target.value})} className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-indigo-500 text-white h-20 resize-none" />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-slate-800">
          <button onClick={handleSaveInstitution} className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-bold transition flex items-center gap-2 text-white shadow-lg">
            <Save className="w-4 h-4" /> Salvar Dados Institucionais
          </button>
        </div>
      </div>

      {/* BACKUP E DADOS DE SISTEMA */}
      <h3 className="text-xl font-bold text-white mb-4 mt-12 flex items-center gap-2">
        <Database className="w-5 h-5 text-indigo-400" /> Backup e Manutenção do Sistema
      </h3>
      <div className="bg-slate-900 rounded-xl p-6 border border-slate-800 space-y-6">
        <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-lg p-4 flex gap-3 text-indigo-200 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 text-indigo-400" />
          <p>
            Esta aplicação funciona 100% offline. Todos os seus dados são salvos localmente no seu navegador. 
            Para não perder seus dados ao limpar o histórico ou trocar de dispositivo, faça backups regulares.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <div className="border border-slate-800 rounded-xl p-5 bg-slate-800/30">
            <h3 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
              <Download className="w-4 h-4 text-emerald-400" /> Exportar Dados
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Baixe um arquivo contendo todos os seus calendários, turmas, professores e configurações.
            </p>
            <button 
              onClick={handleExport}
              className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-sm font-medium transition flex items-center justify-center gap-2 text-white"
            >
              <Download className="w-4 h-4" /> Fazer Backup Agora
            </button>
          </div>

          <div className="border border-slate-800 rounded-xl p-5 bg-slate-800/30">
            <h3 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
              <Upload className="w-4 h-4 text-blue-400" /> Importar Dados
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Restaure seus dados a partir de um arquivo de backup (.json). <strong className="text-red-400">Atenção: isso substituirá os dados atuais.</strong>
            </p>
            <input 
              type="file" 
              accept=".json" 
              className="hidden" 
              ref={fileInputRef}
              onChange={handleImport}
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium transition flex items-center justify-center gap-2 text-white"
            >
              <Upload className="w-4 h-4" /> Selecionar Arquivo de Backup
            </button>
          </div>
        </div>

        <div className="border border-slate-800 rounded-xl p-5 bg-slate-800/30 mt-6">
          <h3 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
            <Database className="w-4 h-4 text-purple-400" /> Baixar Aplicativo Completo (HTML)
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Baixe o código-fonte completo da aplicação em um único arquivo HTML. Você pode abrir este arquivo em qualquer navegador ou salvá-lo no bloco de notas.
          </p>
          
        <div className="border border-slate-800 rounded-xl p-5 bg-slate-800/30 mt-6">
          <h3 className="text-lg font-semibold text-white mb-2 flex items-center gap-2">
            <Database className="w-4 h-4 text-orange-400" /> Injetar Dados de Teste
          </h3>
          <p className="text-xs text-slate-400 mb-4">
            Preenche o sistema automaticamente com calendários, professores, turmas e grade de horários para você testar todas as funcionalidades. <strong className="text-orange-400">Isso apagará seus dados atuais.</strong>
          </p>
          <button 
            onClick={handleLoadTestData}
            className="w-full py-2.5 rounded-lg bg-orange-600 hover:bg-orange-500 text-sm font-medium transition flex items-center justify-center gap-2 text-white block text-center"
          >
            <Database className="w-4 h-4" /> Injetar Dados de Teste Agora
          </button>
        </div>

          <a 
            href="/download-html" 
            download="calendario-app.html"
            className="w-full py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-sm font-medium transition flex items-center justify-center gap-2 text-white block text-center"
          >
            <Download className="w-4 h-4" /> Baixar Arquivo HTML
          </a>
        </div>
      </div>
    </div>
  );
}
