/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CoverPageData, TemplateId } from '../types/coverPage';

export const GA_MEASUREMENT_ID = 'G-RZ1B2QPP6F';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    __ga4Initialized?: boolean;
  }
}

export type AnalyticsEventParams = Record<string, string | number | boolean | undefined>;

/**
 * Safely dispatches a GA4 event via window.gtag without ever throwing
 * or blocking core cover generation / export flows.
 */
export function trackEvent(eventName: string, params?: AnalyticsEventParams): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') {
    return;
  }

  try {
    window.gtag('event', eventName, params);
  } catch {
    // Ignore analytics transport errors (e.g., blocked by privacy extensions or offline)
  }
}

/**
 * Tracked when an assignment cover page asset (PDF or JPG) is successfully generated.
 * Only non-PII configuration metadata is sent.
 */
export function trackGenerateCover(data: CoverPageData, exportFormat: 'pdf' | 'jpg'): void {
  trackEvent('generate_cover', {
    template_id: data.template,
    accent_color_id: data.accentColorId,
    font_choice: data.fontChoice,
    border_style: data.borderStyle,
    export_format: exportFormat,
    student_count: data.students.length,
  });
}

/**
 * Tracked when a PDF download/share is successfully triggered.
 */
export function trackDownloadPdf(data: CoverPageData, pixelRatio: number): void {
  trackEvent('download_pdf', {
    template_id: data.template,
    accent_color_id: data.accentColorId,
    student_count: data.students.length,
    pixel_ratio: pixelRatio,
  });
}

/**
 * Tracked when a JPG download/share is successfully triggered.
 */
export function trackDownloadJpg(data: CoverPageData, pixelRatio: number): void {
  trackEvent('download_jpg', {
    template_id: data.template,
    accent_color_id: data.accentColorId,
    student_count: data.students.length,
    pixel_ratio: pixelRatio,
  });
}

/**
 * Tracked when a user selects a cover page template.
 */
export function trackTemplateSelect(templateId: TemplateId, templateName: string): void {
  trackEvent('template_select', {
    template_id: templateId,
    template_name: templateName,
  });
}
