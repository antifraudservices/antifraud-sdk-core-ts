export const OPENID4VP_FORMAT = {
  msoMdoc: 'mso_mdoc',
  sdJwtVc: 'dc+sd-jwt',
} as const

export const EUDI_PID = {
  mdocType: 'eu.europa.ec.eudi.pid.1',
  sdJwtVcType: 'urn:eudi:pid:1',
  givenName: 'given_name',
  familyName: 'family_name',
  birthDate: 'birth_date',
} as const

export const ISO_MDL = {
  documentType: 'org.iso.18013.5.1.mDL',
  namespace: 'org.iso.18013.5.1',
  givenName: 'given_name',
  familyName: 'family_name',
  birthDate: 'birth_date',
} as const

export type OpenId4VpProfileId = 'eudi-pid' | 'mdl'

export interface OpenId4VpProfile {
  id: OpenId4VpProfileId
  label: string
  claimLabels: readonly string[]
}

export const OPENID4VP_PROFILES = {
  eudiPid: {
    id: 'eudi-pid',
    label: 'EUDI Personal Identification Data',
    claimLabels: ['Given name', 'Family name', 'Date of birth'],
  },
  mobileDrivingLicence: {
    id: 'mdl',
    label: 'Mobile Driving Licence',
    claimLabels: ['Given name', 'Family name', 'Date of birth'],
  },
} as const satisfies Record<string, OpenId4VpProfile>

export interface DcqlClaim {
  path: readonly string[]
  intent_to_retain?: false
  values?: readonly (string | number | boolean)[]
}

export interface DcqlCredential {
  id: string
  format: (typeof OPENID4VP_FORMAT)[keyof typeof OPENID4VP_FORMAT]
  meta: { doctype_value: string } | { vct_values: readonly string[] }
  claims: readonly DcqlClaim[]
  require_cryptographic_holder_binding?: true
}

export interface DcqlQuery {
  credentials: readonly DcqlCredential[]
  credential_sets?: readonly { options: readonly (readonly string[])[] }[]
}

function mdocClaim(namespace: string, claim: string, values?: DcqlClaim['values']): DcqlClaim {
  return { path: [namespace, claim], intent_to_retain: false, ...(values ? { values } : {}) }
}

export function buildMdocCredentialQuery(input: {
  id: string
  documentType: string
  claims: readonly {namespace: string; element: string; values?: DcqlClaim['values']}[]
}): DcqlCredential {
  return {
    id: input.id,
    format: OPENID4VP_FORMAT.msoMdoc,
    meta: { doctype_value: input.documentType },
    claims: input.claims.map(({ namespace, element, values }) => mdocClaim(namespace, element, values)),
    require_cryptographic_holder_binding: true,
  }
}

export function buildSdJwtVcCredentialQuery(input: {
  id: string
  credentialType: string
  claimPaths: readonly (readonly string[])[]
}): DcqlCredential {
  return {
    id: input.id,
    format: OPENID4VP_FORMAT.sdJwtVc,
    meta: { vct_values: [input.credentialType] },
    claims: input.claimPaths.map((path) => ({ path })),
    require_cryptographic_holder_binding: true,
  }
}

export function buildDcqlQuery(profile: OpenId4VpProfile): DcqlQuery {
  if (profile.id === 'eudi-pid') {
    return {
      credentials: [
        {
          id: 'pid_mdoc',
          format: OPENID4VP_FORMAT.msoMdoc,
          meta: { doctype_value: EUDI_PID.mdocType },
          claims: [
            mdocClaim(EUDI_PID.mdocType, EUDI_PID.givenName),
            mdocClaim(EUDI_PID.mdocType, EUDI_PID.familyName),
            mdocClaim(EUDI_PID.mdocType, EUDI_PID.birthDate),
          ],
        },
        buildSdJwtVcCredentialQuery({
          id: 'pid_sd_jwt',
          credentialType: EUDI_PID.sdJwtVcType,
          claimPaths: [[EUDI_PID.givenName], [EUDI_PID.familyName], [EUDI_PID.birthDate]],
        }),
      ],
      credential_sets: [{ options: [['pid_mdoc'], ['pid_sd_jwt']] }],
    }
  }

  return {
    credentials: [
      {
        id: 'mdl',
        format: OPENID4VP_FORMAT.msoMdoc,
        meta: { doctype_value: ISO_MDL.documentType },
        claims: [
          mdocClaim(ISO_MDL.namespace, ISO_MDL.givenName),
          mdocClaim(ISO_MDL.namespace, ISO_MDL.familyName),
          mdocClaim(ISO_MDL.namespace, ISO_MDL.birthDate),
        ],
      },
    ],
  }
}

