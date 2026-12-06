/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const LIVE_PROXY_URL = '/api/connect.json';
const SLIM_SNAPSHOT_URL = '/connect-slim.json';

// New localStorage key for connect.json so legacy usisdump cache is never mixed in
const COURSE_DATA_CACHE_KEY = 'coverlagbe_usis_connect_v1';
const CACHE_SCHEMA_VERSION = 1;
const CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const FETCH_TIMEOUT_MS = 8000;

export type CourseDataSource = 'live' | 'cache' | 'snapshot' | null;

export interface RawConnectSectionRecord {
  sectionId?: number;
  courseId?: number;
  courseCode?: string;
  courseName?: string;
  sectionName?: string;
  faculties?: string | null;
  semesterSessionId?: number;
  sectionType?: string;
  courseType?: string;
  labCourseCode?: string | null;
  labName?: string | null;
  labFaculties?: string | null;
}

interface NormalizedCourseCache {
  version: number;
  fetchedAt: number; // Unix timestamp in ms
  sessionIds: number[];
  /** Normalized courseCode (e.g. "CSE110", "CSE110L") -> Title Case courseName */
  courses: Record<string, string>;
  /** Normalized courseCode -> { normalizedSection -> resolved faculty string } */
  faculty: Record<string, Record<string, string>>;
}

/**
 * Unambiguous faculty initials -> full name map extracted from usisdump.json
 * (empShortName -> empName, 202 entries, 0 collisions).
 */
const INITIALS_TO_FULL_NAME: Record<string, string> = {
  AAC: 'Mr. Ahmed Abir Choudhury',
  AAJ: 'Ahmed Abdullah Jamal',
  AAK: 'Ms. Afsana Akhtar',
  AAL: 'Anusheh Shiham Ali',
  AAR: 'Annajiat Alim Rasel',
  ABD: 'Dr. Syed far Abid Hossain',
  ABM: 'Dr. Abu Saad Md. Masnun al Mahi',
  ABW: 'Avijit Biswas',
  ACH: 'Dr. Amitabha Chakrabarty',
  ADR: 'Muhammad Abdur Rahman Adnan',
  ADU: 'Ahmed Mahir Ruhan',
  AFZ: 'Md Arif H Mazumder',
  AHU: 'Md. Ahasanul Alam',
  AIB: 'Md. Abu Ibrahim',
  AJA: 'Abid Jahan Apon',
  ALA: 'Md. Al Amin',
  ALM: 'Aftab Alam',
  AMK: 'Abu Mohammad Khan',
  ANK: 'Abdullah Al Nakib',
  APM: 'Anika Priodorshinee Mrittika',
  AQR: 'Dr. Muhammed Atiqur Rahman',
  AQU: 'Md. Aquib Azmain',
  ARF: 'Arif Shakil',
  ASA: 'Dr. Md. Ashraful Alam',
  ASL: 'Asifa Sultana',
  ATF: 'Atiya Tafannum',
  ATU: 'Atiarul Islam',
  ATY: 'Ateya Ahmed Subarna',
  AVB: 'Avinandan Banerjee',
  AYO: 'Ariyan Hossain',
  AZU: 'Dr. MUHOMMAD AZIZUR RAHMAN',
  BDH: 'Mohammad Badrul Hossain',
  DFD: 'Dibyo Fabian Dofadar',
  DHN: 'Dina Hossain',
  DMA: 'Dr. Md. Abdul Hoque',
  DMH: 'Dr. Md. Haider Ali',
  DPU: 'Shoaib Ahmed Dipu',
  DRKR: 'Dr. Ratan Kumar Roy',
  DSD: 'Dr. Sams Uddin Ahmed',
  DZK: 'Dewan Ziaul Karim',
  EHD: 'Muhammad Ehsanul Kader',
  EHO: 'Dr. Mohammad Enamul Hoque',
  EKR: 'Dr. Ekramul Islam',
  EUA: 'Ms. Evita Umama Amin',
  FAZ: 'Prof. Firdous Azim',
  FDC: 'Dr. Farida Chowdhury',
  FEA: 'Mr. Feihan Ahsan',
  FEK: 'Farden Ehsan Khan',
  FGZ: 'MD. Fakhruddin Gazzali',
  FHR: 'Fahmida Rahman',
  FHZ: 'Farhan Feroz',
  FIC: 'Fatiha Ishrar Chowdhury',
  FMR: 'Fairuza Mehreen',
  FMU: 'Dr. Farzana Munshi',
  FYS: 'Farig Yousuf Sadeque',
  FZN: 'Kh.Fardin Zubair Nafis',
  FZS: 'Dr. Syeda Farzana Sultana',
  GMR: 'Gazi Md. Mizanur Rahman',
  GRA: 'MD. GOLAM RABIUL ALAM',
  HDR: 'Dr. A S M Shakil Haider',
  HMC: 'Md. Hasan Maksud Chowdhury',
  HMF: 'Dr. H. M. ARIF',
  HSF: 'Hafiz Shahriar Faisal',
  IBU: 'Ipshita Bonhi Upoma',
  JHR: 'Jahin Kaiissar',
  JMA: 'Jawaril Munshad Abedin',
  JNM: 'Jannatun Noor Mukta',
  KHR: 'Dr Md Khalilur Rahman',
  KKP: 'Kabbya Kantam Patwary',
  KMF: 'Dr. K M Arefin Kamal',
  KNI: 'Khondoker Nazia Iqbal',
  KSD: 'Khondker Shahad Muktadir',
  KSM: 'Professor. K. Shamsuddin Mahmood',
  KUR: 'Dr. Md. Kausar Alam',
  LSK: 'Larry Sau Kei Leung',
  LUS: 'Lubaba Sanjana',
  MDF: 'Mohammad Fahim',
  MDM: 'Md. Mostafa Hosain',
  MET: 'Ms. Meheri Tamanna',
  MFE: 'Ms. Fabiha Enam',
  MFH: 'Dr. Muhammad Shafiullah',
  MGK: 'Md. Golam Kibria',
  MHF: 'S M Mahfuzur Rahman',
  MIBA: 'Md. Imran Bin Azad',
  MIH: 'Muhammad Iqbal Hossain',
  MKT: 'Mr. Mukit Anis',
  MMM: 'Moin Mostakim',
  MNW: 'Mohammad Nuwaisir Rahman',
  MNY: 'Dr. Muhammad Nur Yanhaona',
  MOZR: 'Mr. Monzur Murshed Muhammad',
  MRW: 'Mohammad Zaki Rezwan',
  MSI: 'Md. Saiful Islam',
  MSMA: 'Md. Shamim Mia',
  MTF: 'Mahrin Tasfe',
  MTM: 'Dr Mahruba Tasneem Mowtushi',
  MTS: 'Mr. Tanvir Sobhan',
  MTT: 'Mr. Md. Tanvir Arafat',
  MUNR: 'A.B.M. Muntasir Rahman',
  MZC: 'Dr. Moiyen Zalal Chowdhury',
  MZI: 'Dr. Mozammel Mia',
  MZN: 'Dr. Md. Mizanur Rahman',
  NAC: 'Noshin Anjum Chaiti',
  NAK: 'Dr. Nahid Afrose Kabir',
  NAMD: 'Dr.M. Nazmul Amin Majumdar',
  NAN: 'Sumonta Nandy Amit',
  NAR: 'Ms. NADIA AFROZE DISHA',
  NBD: 'Nazia Binte Mahmud',
  NCD: 'Dr. Nitai Chandra Debnath',
  NFH: 'Nazah Farhat',
  NFP: 'Nishat Farhana Purbasha',
  NHF: 'Nusrat Hafiz',
  NJL: 'Dr. Najmul Hasan',
  NLY: 'Niloy Irtisam',
  NNC: 'Najeefa Nikhat Choudhury',
  NNZ: 'Naima Zaman',
  NSB: 'Nahian Salsabil',
  NSE: 'Dr. Nasrin Siraj Annie',
  NTR: 'NARZU TARANNUM',
  NZM: 'Dr. M. Nazmul Islam',
  NZS: 'Nazia Sharmin',
  PBK: 'Partha Bhoumik',
  PNP: 'Prantik Paul',
  RAD: 'Riad Ahmed',
  RAK: 'Rubayat Ahmed Khan',
  RBB: 'Dr. Mohammad Rabiul Basher Rubel',
  RBR: 'Rakin Bin Rabbani',
  RDW: 'Redowanul Akbar',
  RFU: 'Ms. Rafiu Ibrahim',
  RHD: 'Imran Zahid',
  RHU: 'Roohi Huda',
  RKN: 'Md.Raisul Kabir News',
  RMI: 'Dr. ABU REZA MOHAMMAD ISLAM',
  RRC: 'Rukhsana Rahim Chowdhury',
  RRH: 'Rafeed Rahman',
  RSS: 'Rafiad Sadat Shahir',
  RUA: 'Dr. Rubana Ahmed',
  RYA: 'RIYASHAD AHMED',
  SAA: 'Sabreena Ahmed',
  SADF: 'Saadat Rafid Ahmed',
  SBB: 'Md. Sabbir Ahmed',
  SBDK: 'Sk. Sabit Bin Mosaddek',
  SBG: 'Dr. Salma Begum',
  SBHN: 'Md. Sabbir Hossain',
  SDF: 'Dr. Md Sadek Ferdous',
  SDI: 'Dr. Mohammad Shahidul Islam',
  SDO: 'Dr. Saad Md Maroof Hossain',
  SED: 'Dr. Syed Abdulla Al Mamun',
  SEG: 'Dr. Sebastian Groh',
  SEQ: 'Mr. Shamim Ehsanul Haque',
  SES: 'Dr. Seuty Sabur',
  SFQ: 'Shafqat Hasan',
  SFT: 'Mr. Safarath Ahmed',
  SHAH: 'Asif Shahriar',
  SHB: 'Shoeb Mohammad Shahriar',
  SHO: 'Mr. Saif Hossain',
  SHR: 'Dr. Shahidur Rahman',
  SHRR: 'Md. Shahriar Rahman',
  SHV: 'Shihab shuvo',
  SIF: 'Sifat Islam Ishty',
  SKH: 'Ms. Salma Khan',
  SKK: 'Shakika Rubaiat',
  SKK2: 'Shakika Rubaiat',
  SKZ: 'Sadia Hamid Kazi',
  SMN: 'Abu Sayeed Mohammad Noman',
  SMU: 'Dr. Md Shamimul Islam',
  SNN: 'Sanjida Sultana',
  SPC: 'Suman Paul Chowdhury',
  SRD: 'Shami Suhrid',
  SRG: 'Sharmistha Ghosh',
  SRJ: 'Mehnaz Seraj',
  SRK: 'Dr. Saira Rahman Khan',
  SRL: 'Md. Saimum Reza Talukder',
  SRP: 'Sadman Rizwan Apurbo',
  SRU: 'Shakir Rouf',
  SSU: 'Ms. Sarah Salauddin',
  SULT: 'Md. Sultanul Arifin',
  SWG: 'Swattic Ghose',
  SWK: 'Swakkhar Shatabda',
  SWS: 'Dr. Sayla Sowat Siddiqui',
  SZT: 'Sazeeda Johora Thakur',
  TAP: 'Ms. Tasnim Ahsan Prome',
  TAW: 'Md. Tawhid Anwar',
  TAY: 'Sumaiya Tasnim',
  TBR: 'Tausif Bari',
  TIK: 'Taufiqul Islam Khan',
  TLQ: 'Dr. Taiabul Haque',
  TMD: 'Tamkin Mahmud Tan',
  TNV: 'Md Tanvir Hasan',
  TRZ: 'Md. Tanzim Reza',
  TSD: 'Md. Tawsif Shahriar Dipto',
  TTB: 'Takmilla Tabassum',
  TWA: 'Dr. Tarnima Warda Andalib',
  TZK: 'Ms. Tanzin Khan',
  TZS: 'Tabassum Zaman',
  UJT: 'Umme Jannat Taposhi',
  UPL: 'Upal Aditya Oikya',
  WRK: 'Dr. Wasiqur Rahman Khan',
  YMJ: 'Dr. Yasmin Jamadar',
  ZHL: 'Dr. Zaheed Halim',
  ZHM: 'Zaheed Husein Mohammad Al-Din',
  ZHS: 'Syed Zamil Hasan Shoumo',
  ZMD: 'Zaber Mohammad',
  ZYH: 'Zayed Humayun',
};

const ROMAN_NUMERALS = new Set([
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
]);

const ACRONYMS = new Set([
  'ADR',
  'AI',
  'ARC',
  'BBA',
  'BBS',
  'BIL',
  'CAD',
  'CSE',
  'DNA',
  'DSP',
  'ECE',
  'EEE',
  'ELT',
  'GIS',
  'GMOS',
  'HPC',
  'IOT',
  'IP',
  'ML',
  'SLA',
  'SQL',
  'TCP',
  'VAT',
  'VLSI',
]);

const MINOR_WORDS = new Set([
  'a',
  'an',
  'and',
  'as',
  'at',
  'by',
  'for',
  'in',
  'of',
  'on',
  'or',
  'the',
  'to',
  'via',
  'vs',
  'with',
]);

let memoryCache: NormalizedCourseCache | null = null;
let currentDataSource: CourseDataSource = null;
let cacheHydrated = false;
let fetchPromise: Promise<void> | null = null;

/**
 * Normalizes a course code by removing all whitespace and uppercasing.
 * Example: " cse 110 " -> "CSE110"
 */
export function normalizeCourseCode(courseCode: string): string {
  return (courseCode || '').replace(/\s+/g, '').toUpperCase();
}

/**
 * Normalizes a sectionName so "4" === "04", strips "(Closed)" / "-CLOSED",
 * and preserves special section tags like "S47- Online" consistently.
 */
export function normalizeSection(section: string): string {
  let cleaned = (section || '').trim();
  if (!cleaned) return '';

  // Strip closed status markers like "(Closed)" or "-CLOSED"
  cleaned = cleaned.replace(/\(closed\)/gi, '').replace(/-closed\b/gi, '').trim();

  // Remove internal whitespace and uppercase so "S47- Online" == "S47-Online"
  cleaned = cleaned.replace(/\s+/g, '').toUpperCase();

  // Tolerate leading zeros on numeric sections ("04" -> "4", "001" -> "1")
  if (/^\d+$/.test(cleaned)) {
    return String(parseInt(cleaned, 10));
  }

  return cleaned;
}

/**
 * Converts UPPERCASE course names into readable Title Case while keeping
 * Roman numerals (I, II, III, IV, etc.), acronyms (EEE, VLSI, CAD), and
 * minor words ("and", "of", "in", etc.) formatted naturally.
 */
export function formatCourseTitle(rawTitle: string): string {
  const collapsed = (rawTitle || '').trim().replace(/\s+/g, ' ');
  if (!collapsed) return '';

  const tokens = collapsed.split(' ');
  const lastIdx = tokens.length - 1;

  return tokens
    .map((token, idx) => {
      // Split punctuation prefixes/suffixes (e.g., "(EEE)", "III:", "(IN")
      const match = token.match(/^([^A-Za-z0-9]*)([A-Za-z0-9&/-]+)([^A-Za-z0-9]*)$/);
      if (!match) return token;

      const [, prefix, core, suffix] = match;
      const prevToken = idx > 0 ? tokens[idx - 1] : '';
      const forceCapitalize =
        idx === 0 ||
        idx === lastIdx ||
        prefix.includes('(') ||
        /[:/-]$/.test(prevToken);

      const formattedCore = core
        .split(/([-/'&])/)
        .map((part, partIdx, arr) => {
          if (part === '-' || part === '/' || part === '\'' || part === '&') {
            return part;
          }
          if (!part) return part;

          const upper = part.toUpperCase();
          if (ROMAN_NUMERALS.has(upper) || ACRONYMS.has(upper)) {
            return upper;
          }

          if (/^\d+$/.test(part)) {
            return part;
          }

          const lower = part.toLowerCase();
          const isSubWordFirst = partIdx === 0 && forceCapitalize;
          const isAfterSlashOrHyphen = partIdx > 0 && (arr[partIdx - 1] === '-' || arr[partIdx - 1] === '/');

          if (!isSubWordFirst && !isAfterSlashOrHyphen && MINOR_WORDS.has(lower)) {
            return lower;
          }

          return lower.charAt(0).toUpperCase() + lower.slice(1);
        })
        .join('');

      return `${prefix}${formattedCore}${suffix}`;
    })
    .join(' ');
}

/**
 * Parses faculties string (e.g. "MVH", "HKU,TWTI", "TBA") and resolves initials
 * to full names via INITIALS_TO_FULL_NAME when available, otherwise keeps initials.
 * Returns null if empty or only "TBA".
 */
function resolveFacultyNames(rawFaculties?: string | null): string | null {
  const raw = (rawFaculties || '').trim();
  if (!raw) return null;

  const parts = raw
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && !/^(tba|to be appointed|n\/a|none|-)$/i.test(part));

  if (parts.length === 0) return null;

  const resolved = parts.map((initial) => {
    const upper = initial.toUpperCase();
    return INITIALS_TO_FULL_NAME[upper] || initial;
  });

  return resolved.join(', ');
}

function readCacheFromStorage(): NormalizedCourseCache | null {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return null;
  }

  try {
    const raw = localStorage.getItem(COURSE_DATA_CACHE_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<NormalizedCourseCache>;
    if (
      parsed &&
      parsed.version === CACHE_SCHEMA_VERSION &&
      typeof parsed.fetchedAt === 'number' &&
      parsed.courses &&
      typeof parsed.courses === 'object' &&
      parsed.faculty &&
      typeof parsed.faculty === 'object'
    ) {
      return {
        version: CACHE_SCHEMA_VERSION,
        fetchedAt: parsed.fetchedAt,
        sessionIds: Array.isArray(parsed.sessionIds) ? parsed.sessionIds : [],
        courses: parsed.courses,
        faculty: parsed.faculty,
      };
    }
  } catch {
    // Ignore corrupted storage or blocked localStorage access
  }

  return null;
}

function writeCacheToStorage(cache: NormalizedCourseCache): void {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(COURSE_DATA_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Fail silently if storage quota is full or unavailable
  }
}

function normalizeRawDump(records: RawConnectSectionRecord[]): NormalizedCourseCache {
  const courses: Record<string, string> = {};
  const faculty: Record<string, Record<string, string>> = {};
  const sessionIdSet = new Set<number>();

  for (const row of records) {
    if (!row || typeof row !== 'object') continue;

    if (typeof row.semesterSessionId === 'number') {
      sessionIdSet.add(row.semesterSessionId);
    }

    const code = normalizeCourseCode(row.courseCode || '');
    const sectionKey = normalizeSection(row.sectionName || '');

    if (code) {
      const formattedTitle = formatCourseTitle(row.courseName || '');
      if (formattedTitle && !courses[code]) {
        courses[code] = formattedTitle;
      }

      const resolvedFaculty = resolveFacultyNames(row.faculties);
      if (sectionKey && resolvedFaculty) {
        if (!faculty[code]) {
          faculty[code] = {};
        }
        if (!faculty[code][sectionKey]) {
          faculty[code][sectionKey] = resolvedFaculty;
        }
      }
    }

    // Index nested lab course & lab faculty when attached to a theory row
    const labCode = normalizeCourseCode(row.labCourseCode || '');
    if (labCode) {
      const formattedLabTitle = formatCourseTitle(
        row.labName || (row.courseName ? `${row.courseName} LAB` : '')
      );
      if (formattedLabTitle && !courses[labCode]) {
        courses[labCode] = formattedLabTitle;
      }

      const resolvedLabFaculty = resolveFacultyNames(row.labFaculties);
      if (sectionKey && resolvedLabFaculty) {
        if (!faculty[labCode]) {
          faculty[labCode] = {};
        }
        if (!faculty[labCode][sectionKey]) {
          faculty[labCode][sectionKey] = resolvedLabFaculty;
        }
      }
    }
  }

  return {
    version: CACHE_SCHEMA_VERSION,
    fetchedAt: Date.now(),
    sessionIds: Array.from(sessionIdSet),
    courses,
    faculty,
  };
}

function hydrateMemoryCache(): void {
  if (cacheHydrated) return;
  cacheHydrated = true;
  const stored = readCacheFromStorage();
  if (stored && Object.keys(stored.courses).length > 0) {
    memoryCache = stored;
    currentDataSource = 'cache';
  }
}

function isCacheFresh(cache: NormalizedCourseCache | null): boolean {
  if (!cache) return false;
  return Date.now() - cache.fetchedAt < CACHE_TTL_MS;
}

async function fetchJsonArray(url: string): Promise<RawConnectSectionRecord[] | null> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    if (controller) {
      timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    }

    const response = await fetch(url, {
      method: 'GET',
      signal: controller?.signal,
    });

    if (!response.ok) {
      return null;
    }

    const json: unknown = await response.json();
    if (!Array.isArray(json)) {
      return null;
    }

    return json as RawConnectSectionRecord[];
  } catch {
    return null;
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

/**
 * Loads connect.json course data following the priority order:
 * (a) fresh localStorage cache (TTL) ->
 * (b) fetch /api/connect.json (same-origin proxy) ->
 * (c) cached data even if stale ->
 * (d) bundled /connect-slim.json snapshot ->
 * (e) null.
 * Never throws or crashes.
 */
export function ensureCourseDataLoaded(): Promise<void> {
  hydrateMemoryCache();

  if (typeof window === 'undefined' || typeof fetch !== 'function') {
    return Promise.resolve();
  }

  // (a) Already loaded live/snapshot this session, or fresh localStorage cache within TTL
  if (currentDataSource === 'live' || currentDataSource === 'snapshot') {
    return Promise.resolve();
  }

  if (isCacheFresh(memoryCache)) {
    currentDataSource = 'cache';
    return Promise.resolve();
  }

  if (fetchPromise) {
    return fetchPromise;
  }

  fetchPromise = (async () => {
    try {
      // (b) Fetch live dataset via same-origin proxy
      const liveRecords = await fetchJsonArray(LIVE_PROXY_URL);
      if (liveRecords) {
        const normalized = normalizeRawDump(liveRecords);
        if (Object.keys(normalized.courses).length > 0) {
          memoryCache = normalized;
          currentDataSource = 'live';
          writeCacheToStorage(normalized);
          return;
        }
      }

      // (c) Use cached data even if stale
      if (memoryCache && Object.keys(memoryCache.courses).length > 0) {
        currentDataSource = 'cache';
        return;
      }

      // (d) Last-resort bundled slim snapshot
      const snapshotRecords = await fetchJsonArray(SLIM_SNAPSHOT_URL);
      if (snapshotRecords) {
        const normalized = normalizeRawDump(snapshotRecords);
        if (Object.keys(normalized.courses).length > 0) {
          memoryCache = normalized;
          currentDataSource = 'snapshot';
          return;
        }
      }

      // (e) No data available
      currentDataSource = null;
    } catch {
      // Never crash on unexpected runtime errors
    }
  })();

  return fetchPromise;
}

// Hydrate from localStorage immediately and warm load once in browser environments
if (typeof window !== 'undefined') {
  hydrateMemoryCache();
  void ensureCourseDataLoaded();
}

/**
 * Returns the active source of course data for UI hints:
 * 'live' | 'cache' | 'snapshot' | null.
 */
export function getDataSource(): CourseDataSource {
  hydrateMemoryCache();
  return currentDataSource;
}

/**
 * Returns true only when the active data comes from the bundled snapshot
 * or from an expired (stale) localStorage cache beyond CACHE_TTL_MS.
 */
export function isStale(): boolean {
  hydrateMemoryCache();
  if (currentDataSource === 'snapshot') {
    return true;
  }
  if (currentDataSource === 'cache') {
    return !isCacheFresh(memoryCache);
  }
  return false;
}

/**
 * Derives a human-readable semester label (e.g. "Fall 2026") from semesterSessionId
 * (e.g. 20263 -> Fall 2026, where 1 = Spring, 2 = Summer, 3 = Fall).
 * Returns null if session metadata is unavailable or unrecognized.
 */
export function getSemesterLabel(): string | null {
  hydrateMemoryCache();
  const sessionId = memoryCache?.sessionIds?.[0];
  if (typeof sessionId !== 'number' || sessionId < 20001 || sessionId > 29993) {
    return null;
  }

  const year = Math.floor(sessionId / 10);
  const termDigit = sessionId % 10;
  const termName =
    termDigit === 1 ? 'Spring' : termDigit === 2 ? 'Summer' : termDigit === 3 ? 'Fall' : null;

  if (!termName) return null;
  return `${termName} ${year}`;
}

/**
 * Looks up a Title Case course title by course code (case-insensitive, ignores spaces).
 * Supports both theory and lab course codes (e.g. "CSE110", "CSE110L").
 * Returns null if not yet loaded or not found.
 */
export function getCourseTitle(courseCode: string): string | null {
  hydrateMemoryCache();
  void ensureCourseDataLoaded();

  const normalizedCode = normalizeCourseCode(courseCode);
  if (!normalizedCode || !memoryCache) {
    return null;
  }

  return memoryCache.courses[normalizedCode] ?? null;
}

/**
 * Looks up faculty by course code and section (tolerating "4" vs "04", "(Closed)",
 * and "S47- Online"). Returns full name when initials match usisdump.json, otherwise
 * returns the initials (comma-separated if multiple). Returns null if only TBA or not found.
 */
export function getFaculty(
  courseCode: string,
  section: string,
  _semester?: string
): string | null {
  hydrateMemoryCache();
  void ensureCourseDataLoaded();

  const normalizedCode = normalizeCourseCode(courseCode);
  const normalizedSection = normalizeSection(section);

  if (!normalizedCode || !normalizedSection || !memoryCache) {
    return null;
  }

  const courseSections = memoryCache.faculty[normalizedCode];
  if (!courseSections) {
    return null;
  }

  return courseSections[normalizedSection] ?? null;
}
