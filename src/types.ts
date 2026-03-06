export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export interface Student {
  id: string;
  name: string;
  level: Level;
  notes: string;
  progress: number;
}

export interface LessonMaterial {
  id: string;
  title: string;
  type: 'plan' | 'exercises' | 'activities' | 'reading' | 'vocabulary';
  content: string;
  date: string;
}

export interface ClassSession {
  id: string;
  studentId: string;
  date: string;
  time: string;
  topic: string;
}
