/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { normalizeCourseCode } from './courseData';

/**
 * Curated BRAC University department presets for the Department Name combobox.
 * Note: Verify this list and the prefix mapping below against BRAC University's
 * current official department and school names.
 */
export const DEPARTMENT_PRESETS: string[] = [
  'Department of Computer Science and Engineering',
  'Department of Electrical and Electronic Engineering',
  'Department of Mathematics and Natural Sciences',
  'Department of English and Humanities',
  'Department of Architecture',
  'Department of Law',
  'Department of Economics and Social Sciences',
  'BRAC Business School',
  'Department of Civil and Environmental Engineering',
];

/**
 * Best-effort mapping from BRAC University course code prefixes to official
 * department names. Verify against BRAC University's current course catalog.
 */
export const COURSE_PREFIX_TO_DEPARTMENT: Record<string, string> = {
  CSE: 'Department of Computer Science and Engineering',
  EEE: 'Department of Electrical and Electronic Engineering',
  ECE: 'Department of Electrical and Electronic Engineering',
  MAT: 'Department of Mathematics and Natural Sciences',
  PHY: 'Department of Mathematics and Natural Sciences',
  CHE: 'Department of Mathematics and Natural Sciences',
  STA: 'Department of Mathematics and Natural Sciences',
  BTE: 'Department of Mathematics and Natural Sciences',
  MIC: 'Department of Mathematics and Natural Sciences',
  BCH: 'Department of Mathematics and Natural Sciences',
  BIO: 'Department of Mathematics and Natural Sciences',
  ENG: 'Department of English and Humanities',
  HUM: 'Department of English and Humanities',
  CHN: 'Department of English and Humanities',
  FRN: 'Department of English and Humanities',
  SPN: 'Department of English and Humanities',
  JPN: 'Department of English and Humanities',
  ARC: 'Department of Architecture',
  LAW: 'Department of Law',
  ECO: 'Department of Economics and Social Sciences',
  PSY: 'Department of Economics and Social Sciences',
  POL: 'Department of Economics and Social Sciences',
  SOC: 'Department of Economics and Social Sciences',
  ANT: 'Department of Economics and Social Sciences',
  HST: 'Department of Economics and Social Sciences',
  DEV: 'Department of Economics and Social Sciences',
  BUS: 'BRAC Business School',
  FIN: 'BRAC Business School',
  MGT: 'BRAC Business School',
  MKT: 'BRAC Business School',
  ACT: 'BRAC Business School',
  MIS: 'BRAC Business School',
  EMB: 'BRAC Business School',
  CEE: 'Department of Civil and Environmental Engineering',
};

/**
 * Extracts the leading alphabetical prefix from a course code (e.g. "cse 110l" -> "CSE").
 */
export function extractCoursePrefix(courseCode: string): string {
  const normalized = normalizeCourseCode(courseCode);
  if (!normalized) return '';
  const match = normalized.match(/^[A-Za-z]+/);
  return match ? match[0].toUpperCase() : '';
}

/**
 * Looks up a department name from a course code prefix (handles lab suffixes such as CSE110L).
 * Returns null when the prefix is empty or not listed in COURSE_PREFIX_TO_DEPARTMENT.
 */
export function getDepartmentFromCourseCode(courseCode: string): string | null {
  const prefix = extractCoursePrefix(courseCode);
  if (!prefix) return null;
  return COURSE_PREFIX_TO_DEPARTMENT[prefix] ?? null;
}
