export interface Subject {
  id: string;
  code: string;
  title: string;
  units: number;
}

export interface Semester {
  semester: number; // 1, 2, or 3 (Summer/Intersession); 0 = unscheduled
  subjects: Subject[];
}

export interface YearLevel {
  year: number; // 1..5; 0 = unscheduled
  semesters: Semester[];
}

export interface Program {
  code: string; // e.g. "BS CS", "AB AIS"
  description: string; // e.g. "Bachelor of Science in Computer Science"
  division: string; // e.g. "CS", "HUM", "NSM", "BM", "SOE", "SON"
  years: YearLevel[];
}

export interface CurriculumDataset {
  fetchedAt: string;
  programs: Program[];
}
