/**
 * Export data array to Excel-compatible CSV file download
 * Includes UTF-8 BOM (\uFEFF) for seamless opening in Excel & Google Sheets
 */
export const exportToExcel = (data, fileName = 'export') => {
  if (!data || !data.length) {
    alert('No data available to export.');
    return;
  }

  // Union of every row's keys — rows are not guaranteed to be uniform once
  // the data comes from the database rather than a fixed mock.
  const headers = [...new Set(data.flatMap(row => Object.keys(row)))];

  // Escape CSV fields.
  //
  // Member-supplied text ends up in these files, so a cell beginning with
  // = + - @ (or tab / CR, which Excel strips before parsing) is neutralised
  // with a leading apostrophe. Otherwise Excel treats it as a formula and a
  // name like "=cmd|'/c calc'!A1" executes when an admin opens the export.
  const escapeField = (val) => {
    if (val === null || val === undefined) return '""';
    let stringified = String(val);
    if (/^[=+\-@\t\r]/.test(stringified)) {
      stringified = `'${stringified}`;
    }
    return `"${stringified.replace(/"/g, '""')}"`;
  };

  // Build CSV content
  const headerRow = headers.map(h => escapeField(h.replace(/_/g, ' ').toUpperCase())).join(',');
  const dataRows = data.map(row =>
    headers.map(header => escapeField(row[header])).join(',')
  );

  const csvContent = '\uFEFF' + [headerRow, ...dataRows].join('\n');

  // Trigger Browser Download
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${fileName}_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
