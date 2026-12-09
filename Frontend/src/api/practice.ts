import client from './client';

export interface PracticeExamSummary { number: number; title: string; questionCount: number }
export interface PracticeQuestion { text: string; options: string[] }
export interface PracticeStart { token: string; title: string; questions: PracticeQuestion[] }
export interface PracticeAnswerResult { chosen: number; correct: number; isCorrect: boolean; explanations: string[] }
export interface PracticeFinish { score: number; total: number; durationSeconds: number; rank: number; nickname: string }
export interface PracticeRow { nickname: string; score: number; total: number; durationSeconds: number; exam: number }

export const practiceApi = {
  exams: () => client.get<PracticeExamSummary[]>('/practice/exams').then(r => r.data),
  progress: (nickname: string) => client.get<number[]>('/practice/progress', { params: { nickname } }).then(r => r.data),
  start: (nickname: string, exam: number) => client.post<PracticeStart>('/practice/start', { nickname, exam }).then(r => r.data),
  answer: (token: string, question: number, option: number) =>
    client.post<PracticeAnswerResult>('/practice/answer', { token, question, option }).then(r => r.data),
  finish: (token: string) => client.post<PracticeFinish>('/practice/finish', { token }).then(r => r.data),
  leaderboard: (exam: number, period: 'week' | 'all') =>
    client.get<PracticeRow[]>('/practice/leaderboard', { params: { exam, period } }).then(r => r.data),
};
