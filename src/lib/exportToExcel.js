/**
 * Export data array to Excel-compatible CSV file download
 * Includes UTF-8 BOM (\uFEFF) for seamless opening in Excel & Google Sheets
 */
export const exportToExcel = (data, fileName = 'export') => {
  if (!data || !data.length) {
    alert('No data available to export.');
    return;
  }

  // Extract column headers
  const headers = Object.keys(data[0]);

  // Escape CSV fields
  const escapeField = (val) => {
    if (val === null || val === undefined) return '""';
    const stringified = String(val).replace(/"/g, '""');
    return `"${stringified}"`;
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
