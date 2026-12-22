/** Shared by the upload page and the API. Vercel rejects request bodies over 4.5 MB before our code runs. */
export const MAX_WORKBOOK_BYTES = 4 * 1024 * 1024;
export const WORKBOOK_TOO_LARGE = "Workbook is too large (4 MB maximum). Split it into two files or use smaller pictures.";
