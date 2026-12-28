// The import runs directly under Node and shares this matching logic with the server.
// Keep the entity suffix: the same trade name can belong to both an LLC and an Inc.
export const legalNameKey = (name: string) =>
  name.toUpperCase().replace(/[.,'’]/g, '').replace(/\s+/g, ' ').trim();

/** Accept the date formats used by the state CSVs and both Virginia datasets. */
export function filingDate(value: string): string {
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
  const iso = us
    ? `${us[3]}-${us[1].padStart(2, '0')}-${us[2].padStart(2, '0')}`
    : value.replace(/ 00:00:00$/, '');
  if (!/^[12]\d{3}-\d\d-\d\d$/.test(iso)) return '';
  const timestamp = Date.parse(iso);
  return timestamp <= Date.now() && new Date(timestamp).toISOString().slice(0, 10) === iso ? iso : '';
}

export const TEXAS_FIELDS = ['taxpayer_name', 'secretary_of_state_sos_or_coa_file_number', 'sos_charter_date',
  'taxpayer_organizational_type', 'record_type_code', 'sos_status_code', 'right_to_transact_business_code'];

// Texas Comptroller Franchise Layout. U identifies an SOS file. V is a foreign certificate.
// CL, CT and PL are Texas LLCs, profit corporations and limited partnerships.
export function texasCharter(row: Record<string, string>) {
  return ['CL', 'CT', 'PL'].includes(row.taxpayer_organizational_type) && row.record_type_code === 'U'
    && row.sos_status_code === 'A' && row.right_to_transact_business_code === 'A'
    && !!row.secretary_of_state_sos_or_coa_file_number?.trim();
}

export function needsFilingReview(formed: string, added: string) {
  const federal = filingDate(added);
  return !!federal && filingDate(formed) > federal;
}

export const FILING_SOURCES: Partial<Record<string, { name: string; url: string }>> = {
  AK: { name: 'Alaska Division of Corporations, Business and Professional Licensing', url: 'https://www.commerce.alaska.gov/cbp/main/' },
  IA: { name: 'Iowa Secretary of State', url: 'https://data.iowa.gov/catalog/dataset/554' },
  CO: { name: 'Colorado Secretary of State', url: 'https://data.colorado.gov/d/4ykn-tg5h' },
  CT: { name: 'Connecticut Business Registry', url: 'https://data.ct.gov/d/n7gp-d28j' },
  NY: { name: 'New York Department of State', url: 'https://data.ny.gov/d/n9v6-gdp6' },
  OR: { name: 'Oregon Secretary of State', url: 'https://data.oregon.gov/d/tckn-sxa6' },
  TX: { name: 'Texas Comptroller', url: 'https://data.texas.gov/d/9cir-efmm' },
  PA: { name: 'Pennsylvania Department of State', url: 'https://data.pa.gov/d/xvd7-5r2c' },
};

export type StateFilings = {
  importedAt: string;
  dates: Record<string, { name: string; formed: string }>;
};
