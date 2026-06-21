/**
 * Grade mapper — converts a numerical score (0-100) to a letter grade (A+ ~ F).
 */

import type { Grade } from '@/types/evaluation';
import { GRADE_THRESHOLDS } from '@/lib/constants';

export function scoreToGrade(total: number): Grade {
  for (const { grade, min } of GRADE_THRESHOLDS) {
    if (total >= min) return grade;
  }
  return 'F';
}

export function gradeToColor(grade: Grade): string {
  switch (grade) {
    case 'A+':
      return '#22C55E';
    case 'A':
      return '#4ADE80';
    case 'B':
      return '#60A5FA';
    case 'C':
      return '#FACC15';
    case 'D':
      return '#FB923C';
    case 'F':
      return '#EF4444';
  }
}

export function gradeToLabel(grade: Grade): string {
  switch (grade) {
    case 'A+':
      return '典范级';
    case 'A':
      return '优秀';
    case 'B':
      return '良好';
    case 'C':
      return '一般';
    case 'D':
      return '较差';
    case 'F':
      return '差';
  }
}
