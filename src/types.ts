export type MarkType = 'dia_letivo' | 'sabado_letivo' | 'jornada_pedagogica' | 'feriado' | 'recesso' | 'evento';

export interface InstitutionSettings {
  nomeRedeTitulo: string;
  nomeRedeSubtitulo: string;
  logoUrl: string;
  nomeInstituicaoTitulo: string;
  nomeInstituicaoSubtitulo: string;
  email: string;
  telefone: string;
  endereco: string;
  cnpj: string;
  nomeDiretor: string;
  matDiretor: string;
  nomeViceDiretor: string;
  matViceDiretor: string;
  nomeCoordenacao: string;
  matCoordenacao: string;
  equipeGestora: string;
  equipePedagogica: string;
  equipeTecnica: string;
  nomeSecretario: string;
  matSecretario: string;
}

export interface Professor {
  id: string;
  nome: string;
  disciplinas: string;
}

export interface Turma {
  id: string;
  nome: string;
  turno: string;
  tempos: number;
}

export interface MatrixCell {
  profId: string;
  disc: string;
  allocations?: { profId: string; disc: string }[];
}

export interface Period {
  name: string;
  start: string; // ISO string
  end: string; // ISO string
}

export interface AcademicCalendar {
  id: string;
  name: string;
  year: number;
  marks: Record<string, string>;
  saturdayEquivs: Record<string, string>;
  periodConfigs: Record<string, Period[]>;
  turmas: Turma[];
  matrices: Record<string, Record<string, MatrixCell>>;
}

export interface AppState {
  calendars: AcademicCalendar[];
  activeCalendarId: string | null;
  activeCalendar: AcademicCalendar | null;
  setActiveCalendarId: (id: string | null) => void;
  addCalendar: (c: AcademicCalendar) => void;
  updateCalendar: (id: string, c: Partial<AcademicCalendar>) => void;
  deleteCalendar: (id: string) => void;

  marks: Record<string, string>;
  saveMarks: (m: Record<string, string>) => void;
  saturdayEquivs: Record<string, string>;
  saveSaturdayEquivs: (e: Record<string, string>) => void;
  professors: Professor[];
  saveProfessors: (p: Professor[]) => void;
  turmas: Turma[];
  saveTurmas: (t: Turma[]) => void;
  matrices: Record<string, Record<string, MatrixCell>>;
  saveMatrices: (m: Record<string, Record<string, MatrixCell>>) => void;
  periodConfigs: Record<string, Period[]>;
  savePeriodConfigs: (p: Record<string, Period[]>) => void;
  institutionSettings: InstitutionSettings | null;
  saveInstitutionSettings: (s: InstitutionSettings) => void;
}
