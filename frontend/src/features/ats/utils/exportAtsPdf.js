import React from 'react';
import { pdf } from '@react-pdf/renderer';
import { ATSReportDocument } from '../components/ATSReportDocument';

/**
 * Generates an ATS analysis report PDF from the already-loaded ATS result
 * object and triggers a browser download. This is a purely client-side
 * operation — no API calls, no Gemini requests, no quota usage.
 *
 * @param {object} result      - The ATS result object already in page state.
 * @param {string} resumeName  - Display name of the resume (used in filename + PDF header).
 */
export async function exportAtsReportAsPdf(result, resumeName) {
  if (!result) return;

  const analysisDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const doc = React.createElement(ATSReportDocument, {
    result,
    resumeName: resumeName || 'Resume',
    analysisDate,
  });

  const blob = await pdf(doc).toBlob();

  // Sanitise the filename — replace any character that isn't alphanumeric,
  // underscore, or hyphen with a hyphen, then collapse consecutive hyphens.
  const safeName = (resumeName || 'Resume')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');

  const fileName = `ATS-Report-${safeName || 'Resume'}.pdf`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Release the object URL after a short delay to allow the download to start.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}
