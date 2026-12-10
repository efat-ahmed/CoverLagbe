/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CoverPageData, StudentInfo, TemplateId } from '../types/coverPage';
import { getDefaultSemester, INITIAL_COVER_PAGE_DATA } from '../config/constants';

// Note: Do NOT rename covercraft_* keys to preserve existing users' saved drafts in localStorage.
const DRAFT_STORAGE_KEY = 'covercraft_assignment_draft_v3';
const DRAFT_SAVED_AT_KEY = 'covercraft_draft_saved_at_v3';
const LEGACY_DRAFT_KEYS = [
  { draft: 'covercraft_assignment_draft_v2', savedAt: 'covercraft_draft_saved_at_v2' },
  { draft: 'covercraft_assignment_draft_v1', savedAt: 'covercraft_draft_saved_at_v1' },
];

const VALID_TEMPLATES: TemplateId[] = [
  'classic-academic',
  'modern-blue',
  'minimal-professional',
  'editorial-style',
  'geometric-blue',
  'premium-formal',
];

let lastSavedSerialized: string | null = null;
let lastSavedAtCache: string | null = null;

export function saveDraft(data: CoverPageData): {
  success: boolean;
  savedAt: string;
  skipped?: boolean;
} {
  try {
    const serialized = JSON.stringify(data);
    if (lastSavedSerialized === null) {
      lastSavedSerialized = localStorage.getItem(DRAFT_STORAGE_KEY);
      lastSavedAtCache = localStorage.getItem(DRAFT_SAVED_AT_KEY);
    }

    if (serialized === lastSavedSerialized) {
      return {
        success: true,
        savedAt: lastSavedAtCache || '',
        skipped: true,
      };
    }

    const timestamp = new Date().toISOString();
    localStorage.setItem(DRAFT_STORAGE_KEY, serialized);
    localStorage.setItem(DRAFT_SAVED_AT_KEY, timestamp);
    lastSavedSerialized = serialized;
    lastSavedAtCache = timestamp;
    return { success: true, savedAt: timestamp };
  } catch (err) {
    console.error('Failed to save draft to localStorage', err);
    return { success: false, savedAt: '' };
  }
}

export function loadSavedDraft(): { data: CoverPageData | null; savedAt: string | null } {
  try {
    let raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    let savedAt = localStorage.getItem(DRAFT_SAVED_AT_KEY);
    let migratedFromLegacy = false;

    if (!raw) {
      for (const legacy of LEGACY_DRAFT_KEYS) {
        const legacyRaw = localStorage.getItem(legacy.draft);
        if (legacyRaw) {
          raw = legacyRaw;
          savedAt = savedAt || localStorage.getItem(legacy.savedAt);
          migratedFromLegacy = true;
          break;
        }
      }
    }

    if (!raw) return { data: null, savedAt: null };

    const parsed = JSON.parse(raw);

    // Sanitize template & migrate older names
    let validTemplate: TemplateId = 'modern-blue';
    if (parsed.template === 'modern-brac') {
      validTemplate = 'modern-blue';
    } else if (parsed.template === 'geometric-accent') {
      validTemplate = 'geometric-blue';
    } else if (parsed.template && VALID_TEMPLATES.includes(parsed.template)) {
      validTemplate = parsed.template;
    }

    // Sanitize accent color (convert old red accents to brac-blue)
    let validAccentId = parsed.accentColorId || 'brac-blue';
    if (validAccentId === 'brac-crimson' || validAccentId === 'burgundy' || validAccentId === 'crimson') {
      validAccentId = 'brac-blue';
    }

    // Clean students list: remove any legacy batch or regNo properties
    const cleanStudents = (Array.isArray(parsed.students) ? parsed.students : INITIAL_COVER_PAGE_DATA.students).map(
      (s: Partial<StudentInfo> & Record<string, unknown>, idx: number) => ({
        id: s.id || `student-${idx + 1}`,
        name: s.name || '',
        studentId: s.studentId || '',
        section: s.section || '',
      })
    );

    const rawObj = parsed as Partial<CoverPageData>;
    const normalizedData: CoverPageData = {
      universityName: rawObj.universityName ?? INITIAL_COVER_PAGE_DATA.universityName,
      departmentName: rawObj.departmentName ?? INITIAL_COVER_PAGE_DATA.departmentName,
      assignmentTitle: rawObj.assignmentTitle ?? INITIAL_COVER_PAGE_DATA.assignmentTitle,
      assignmentNumber: rawObj.assignmentNumber ?? INITIAL_COVER_PAGE_DATA.assignmentNumber,
      courseTitle: rawObj.courseTitle ?? INITIAL_COVER_PAGE_DATA.courseTitle,
      courseCode: rawObj.courseCode ?? INITIAL_COVER_PAGE_DATA.courseCode,
      semester: rawObj.semester || getDefaultSemester(),
      students: cleanStudents,
      teacherName: rawObj.teacherName ?? INITIAL_COVER_PAGE_DATA.teacherName,
      teacherDesignation: rawObj.teacherDesignation ?? INITIAL_COVER_PAGE_DATA.teacherDesignation,
      submissionDate: rawObj.submissionDate ?? INITIAL_COVER_PAGE_DATA.submissionDate,
      customFields: Array.isArray(rawObj.customFields)
        ? rawObj.customFields
        : INITIAL_COVER_PAGE_DATA.customFields,
      template: validTemplate,
      accentColorId: validAccentId,
      fontChoice: rawObj.fontChoice ?? INITIAL_COVER_PAGE_DATA.fontChoice,
      borderStyle: rawObj.borderStyle ?? INITIAL_COVER_PAGE_DATA.borderStyle,
      logoSize: rawObj.logoSize ?? INITIAL_COVER_PAGE_DATA.logoSize,
      visibility: {
        ...INITIAL_COVER_PAGE_DATA.visibility,
        ...(rawObj.visibility || {}),
        showSemester: rawObj.visibility?.showSemester ?? true,
      },
    };

    const normalizedSerialized = JSON.stringify(normalizedData);

    // Migrate legacy v1/v2 drafts to current v3 key once and clean up old keys
    if (migratedFromLegacy) {
      const migratedTimestamp = savedAt || new Date().toISOString();
      localStorage.setItem(DRAFT_STORAGE_KEY, normalizedSerialized);
      localStorage.setItem(DRAFT_SAVED_AT_KEY, migratedTimestamp);
      for (const legacy of LEGACY_DRAFT_KEYS) {
        localStorage.removeItem(legacy.draft);
        localStorage.removeItem(legacy.savedAt);
      }
      savedAt = migratedTimestamp;
    }

    lastSavedSerialized = normalizedSerialized;
    lastSavedAtCache = savedAt;

    return {
      data: normalizedData,
      savedAt,
    };
  } catch (err) {
    console.error('Failed to load draft from localStorage', err);
    return { data: null, savedAt: null };
  }
}

export function clearSavedDraft(): void {
  try {
    lastSavedSerialized = null;
    lastSavedAtCache = null;
    localStorage.removeItem(DRAFT_STORAGE_KEY);
    localStorage.removeItem(DRAFT_SAVED_AT_KEY);
    for (const legacy of LEGACY_DRAFT_KEYS) {
      localStorage.removeItem(legacy.draft);
      localStorage.removeItem(legacy.savedAt);
    }
  } catch (err) {
    console.error('Failed to clear draft', err);
  }
}
