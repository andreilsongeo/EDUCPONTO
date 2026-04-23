import { useState, useEffect } from 'react';
import { AppState, Professor, Turma, MatrixCell, Period, AcademicCalendar, InstitutionSettings } from '../types';

export function useAppState(): AppState {
  const [calendars, setCalendars] = useState<AcademicCalendar[]>([]);
  const [activeCalendarId, setActiveCalendarId] = useState<string | null>(null);
  const [professors, setProfessors] = useState<Professor[]>([]);
  const [institutionSettings, setInstitutionSettings] = useState<InstitutionSettings | null>(null);

  useEffect(() => {
    const load = (key: string, setter: any, defaultValue: any) => {
      const val = localStorage.getItem(key);
      if (val) {
        try { setter(JSON.parse(val)); } catch (e) { setter(defaultValue); }
      } else {
        setter(defaultValue);
      }
    };
    
    // Migrate old data if exists
    const oldMarks = localStorage.getItem('ac_marks');
    if (oldMarks && !localStorage.getItem('ac_calendars')) {
      const defaultCal: AcademicCalendar = {
        id: 'cal_default',
        name: 'Calendário Padrão',
        year: 2025,
        marks: JSON.parse(oldMarks || '{}'),
        saturdayEquivs: JSON.parse(localStorage.getItem('ac_saturdayEquivs') || '{}'),
        periodConfigs: JSON.parse(localStorage.getItem('ac_periodConfigs') || '{}'),
        turmas: JSON.parse(localStorage.getItem('ac_turmas') || '[]'),
        matrices: JSON.parse(localStorage.getItem('ac_matrices') || '{}')
      };
      setCalendars([defaultCal]);
      setActiveCalendarId('cal_default');
      localStorage.setItem('ac_calendars', JSON.stringify([defaultCal]));
      localStorage.setItem('ac_activeCalendarId', JSON.stringify('cal_default'));
      
      // Clean up old keys
      ['ac_marks', 'ac_saturdayEquivs', 'ac_turmas', 'ac_matrices', 'ac_periodConfigs'].forEach(k => localStorage.removeItem(k));
    } else {
      load('ac_calendars', setCalendars, []);
      load('ac_activeCalendarId', setActiveCalendarId, null);
    }
    
    load('ac_professors', setProfessors, []);
    load('ac_institution', setInstitutionSettings, null);
  }, []);

  const saveCalendars = (newCals: AcademicCalendar[]) => {
    setCalendars(newCals);
    localStorage.setItem('ac_calendars', JSON.stringify(newCals));
  };

  const handleSetActiveCalendarId = (id: string | null) => {
    setActiveCalendarId(id);
    if (id) localStorage.setItem('ac_activeCalendarId', JSON.stringify(id));
    else localStorage.removeItem('ac_activeCalendarId');
  };

  const addCalendar = (c: AcademicCalendar) => {
    saveCalendars([...calendars, c]);
    handleSetActiveCalendarId(c.id);
  };

  const updateCalendar = (id: string, updates: Partial<AcademicCalendar>) => {
    saveCalendars(calendars.map(c => c.id === id ? { ...c, ...updates } : c));
  };

  const deleteCalendar = (id: string) => {
    const newCals = calendars.filter(c => c.id !== id);
    saveCalendars(newCals);
    if (activeCalendarId === id) {
      handleSetActiveCalendarId(newCals.length > 0 ? newCals[0].id : null);
    }
  };

  const activeCalendar = calendars.find(c => c.id === activeCalendarId) || null;

  const updateActive = (updates: Partial<AcademicCalendar>) => {
    if (activeCalendarId) updateCalendar(activeCalendarId, updates);
  };

  const saveProfessors = (newProfs: Professor[]) => { setProfessors(newProfs); localStorage.setItem('ac_professors', JSON.stringify(newProfs)); };

  const saveInstitutionSettings = (s: InstitutionSettings) => {
    setInstitutionSettings(s);
    localStorage.setItem('ac_institution', JSON.stringify(s));
  };


  let activeTurmas = activeCalendar?.turmas || [];
  if (activeCalendarId) {
    const required = [
      { id: 't_ape', nome: 'Turma APE (Atividade Pedagógica Especial)', turno: 'Extraclasse', tempos: 5 },
      { id: 't_pca', nome: 'Turma PCA (Professor Coordenador de Área)', turno: 'Extraclasse', tempos: 5 },
      { id: 't_plan', nome: 'Turma Planejamento (Hora-Atividade)', turno: 'Extraclasse', tempos: 5 }
    ];
    let changed = false;
    required.forEach(req => {
      if (!activeTurmas.find(t => t.nome === req.nome || t.id === req.id)) {
        activeTurmas = [...activeTurmas, req];
        changed = true;
      }
    });
  }

  return {
    calendars, activeCalendarId, activeCalendar,
    setActiveCalendarId: handleSetActiveCalendarId,
    addCalendar, updateCalendar, deleteCalendar,

    marks: activeCalendar?.marks || {},
    saveMarks: (m) => updateActive({ marks: m }),
    saturdayEquivs: activeCalendar?.saturdayEquivs || {},
    saveSaturdayEquivs: (s) => updateActive({ saturdayEquivs: s }),
    professors, saveProfessors,
    turmas: activeTurmas,
    saveTurmas: (t) => updateActive({ turmas: t }),
    matrices: activeCalendar?.matrices || {},
    saveMatrices: (m) => updateActive({ matrices: m }),
    periodConfigs: activeCalendar?.periodConfigs || {},
    savePeriodConfigs: (p) => updateActive({ periodConfigs: p }),
    institutionSettings,
    saveInstitutionSettings
  };

}
