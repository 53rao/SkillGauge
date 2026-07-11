export type Role = {
  roleId: string;
  company: string;
  role: string;
  skills: { itemId: string; skillName: string }[];
};

export type ItemStatus = "open" | "verified";

export type Target = {
  roleId: string;
  company?: string;
  role?: string;
  customSkills?: { itemId: string; skillName: string }[];
  addedAt: string;           // ISO date
  targetDeadline?: string;   // ISO date
  scheduledDates: Record<string, string>; // itemId -> ISO date
  progress: Record<string, ItemStatus>;   // itemId -> status
};

export type CustomRoleInput = {
  company: string;
  role: string;
  jobLink?: string;
};

export type GeneratedSkill = { skillName: string };

export type GeneratedRoadmap = { skills: GeneratedSkill[] };

export type QuizQuestion = { question: string };
export type QuizResult = { pass: boolean; feedback: string };
