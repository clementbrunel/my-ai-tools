import type { CreateInstitutionRequest } from '@/types'

/**
 * The organisations Clément holds accounts with, and how each one is reached (see CLAUDE.md):
 * Enable Banking (PSD2) for payment accounts, woob for BNP, manual entry for life insurance — PSD2
 * doesn't cover it (issue #276). Enable Banking externalRef = ASPSP name from GET /aspsps, to check
 * with « Vérifier les banques » once the application is configured.
 */
export const CONNECTION_PRESETS: CreateInstitutionRequest[] = [
  { name: 'Boursorama', type: 'BANK', connectorType: 'ENABLE_BANKING', externalRef: 'Boursorama', externalCountry: 'FR' },
  { name: 'N26', type: 'BANK', connectorType: 'ENABLE_BANKING', externalRef: 'N26', externalCountry: 'FR' },
  { name: 'Revolut', type: 'BANK', connectorType: 'ENABLE_BANKING', externalRef: 'Revolut', externalCountry: 'FR' },
  { name: 'BNP Paribas', type: 'BANK', connectorType: 'WOOB', externalRef: 'bnp' },
  { name: 'Mon Petit Placement', type: 'INVESTMENT', connectorType: 'MANUAL' },
  { name: 'SwissLife', type: 'INSURANCE', connectorType: 'MANUAL' },
  { name: 'Foyer', type: 'INSURANCE', connectorType: 'MANUAL' },
  { name: 'AFI-ESCA', type: 'INSURANCE', connectorType: 'MANUAL' },
]
