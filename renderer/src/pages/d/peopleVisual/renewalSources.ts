// @ts-nocheck — 视觉稿移植（九十节）
// Fixed local synthetic fixtures. Digests computed over canonical bodies; no real signatures.
export default {
  "scope": "independent_local_synthetic_sources_not_real_signatures",
  "tenantId": "19020000-0000-4000-8000-000000000100",
  "actorId": "19020000-0000-4000-8000-000000000101",
  "employee": {
    "id": "19020000-0000-4000-8000-000000000001",
    "version": "9007199254741093",
    "name": "续签员工甲"
  },
  "contracts": [
    {
      "id": "19020000-0000-4000-8000-000000000010",
      "employeeId": "19020000-0000-4000-8000-000000000001",
      "legalEntityId": "19020000-0000-4000-8000-000000000003",
      "version": "2",
      "number": "Q5-CON-2025-A",
      "startsOn": "2025-01-01",
      "endsOn": "2025-12-31",
      "documentRootId": "19020000-0000-4000-8000-000000000056",
      "status": "expired"
    },
    {
      "id": "19020000-0000-4000-8000-000000000011",
      "employeeId": "19020000-0000-4000-8000-000000000001",
      "legalEntityId": "19020000-0000-4000-8000-000000000003",
      "version": "9007199254741293",
      "number": "Q5-CON-2026-A",
      "startsOn": "2026-01-01",
      "endsOn": "2026-12-31",
      "documentRootId": "19020000-0000-4000-8000-000000000050",
      "status": "active"
    },
    {
      "id": "19020000-0000-4000-8000-000000000012",
      "employeeId": "19020000-0000-4000-8000-000000000001",
      "legalEntityId": "19020000-0000-4000-8000-000000000004",
      "version": "3",
      "number": "Q5-CON-2026-B",
      "startsOn": "2026-01-01",
      "endsOn": "2026-12-31",
      "documentRootId": "19020000-0000-4000-8000-000000000057",
      "status": "active"
    }
  ],
  "signedDocuments": [
    {
      "id": "19020000-0000-4000-8000-000000000040",
      "documentRootId": "19020000-0000-4000-8000-000000000050",
      "schemaRevisionId": "19020000-0000-4000-8000-000000000060",
      "label": "已签2026年度样例",
      "state": "signed",
      "version": "2",
      "body": {
        "kind": "local_synthetic_signed_contract_content",
        "tenantId": "19020000-0000-4000-8000-000000000100",
        "employeeId": "19020000-0000-4000-8000-000000000001",
        "legalEntityId": "19020000-0000-4000-8000-000000000003",
        "previousContractNumber": "Q5-CON-2025-A",
        "contractNumber": "Q5-CON-2026-A",
        "startsOn": "2026-01-01",
        "endsOn": "2026-12-31",
        "signatures": [
          {
            "role": "employee",
            "partyId": "19020000-0000-4000-8000-000000000001",
            "signedAt": "2026-10-20T09:00:00+08:00"
          },
          {
            "role": "employer",
            "partyId": "19020000-0000-4000-8000-000000000003",
            "signedAt": "2026-10-20T10:00:00+08:00"
          }
        ],
        "syntheticOnly": true
      },
      "contentDigest": "dbdf9037f64b840ee6f8e7605c52e91a43a255402043bee589baa17ecdba038c",
      "trustedIssuer": false
    },
    {
      "id": "19020000-0000-4000-8000-000000000041",
      "documentRootId": "19020000-0000-4000-8000-000000000051",
      "schemaRevisionId": "19020000-0000-4000-8000-000000000060",
      "label": "已签2027年度样例",
      "state": "signed",
      "version": "2",
      "body": {
        "kind": "local_synthetic_signed_contract_content",
        "tenantId": "19020000-0000-4000-8000-000000000100",
        "employeeId": "19020000-0000-4000-8000-000000000001",
        "legalEntityId": "19020000-0000-4000-8000-000000000003",
        "previousContractNumber": "Q5-CON-2026-A",
        "contractNumber": "Q5-CON-2027-A",
        "startsOn": "2027-01-01",
        "endsOn": "2027-12-31",
        "signatures": [
          {
            "role": "employee",
            "partyId": "19020000-0000-4000-8000-000000000001",
            "signedAt": "2026-10-20T09:00:00+08:00"
          },
          {
            "role": "employer",
            "partyId": "19020000-0000-4000-8000-000000000003",
            "signedAt": "2026-10-20T10:00:00+08:00"
          }
        ],
        "syntheticOnly": true
      },
      "contentDigest": "a45dd0423a4524decebcb726cbcd1da901a1e4c3d53d99b369b800c17a137415",
      "trustedIssuer": false
    },
    {
      "id": "19020000-0000-4000-8000-000000000042",
      "documentRootId": "19020000-0000-4000-8000-000000000052",
      "schemaRevisionId": "19020000-0000-4000-8000-000000000060",
      "label": "已签2028年度样例",
      "state": "signed",
      "version": "2",
      "body": {
        "kind": "local_synthetic_signed_contract_content",
        "tenantId": "19020000-0000-4000-8000-000000000100",
        "employeeId": "19020000-0000-4000-8000-000000000001",
        "legalEntityId": "19020000-0000-4000-8000-000000000003",
        "previousContractNumber": "Q5-CON-2027-A",
        "contractNumber": "Q5-CON-2028-A",
        "startsOn": "2028-01-01",
        "endsOn": "2028-12-31",
        "signatures": [
          {
            "role": "employee",
            "partyId": "19020000-0000-4000-8000-000000000001",
            "signedAt": "2026-10-20T09:00:00+08:00"
          },
          {
            "role": "employer",
            "partyId": "19020000-0000-4000-8000-000000000003",
            "signedAt": "2026-10-20T10:00:00+08:00"
          }
        ],
        "syntheticOnly": true
      },
      "contentDigest": "ed329c93cdb7ccf37ac0d0cc5d7262fc12d89030e975b69ff3bff5bb6ff814e4",
      "trustedIssuer": false
    },
    {
      "id": "19020000-0000-4000-8000-000000000043",
      "documentRootId": "19020000-0000-4000-8000-000000000053",
      "schemaRevisionId": "19020000-0000-4000-8000-000000000060",
      "label": "已签2029年度样例",
      "state": "signed",
      "version": "2",
      "body": {
        "kind": "local_synthetic_signed_contract_content",
        "tenantId": "19020000-0000-4000-8000-000000000100",
        "employeeId": "19020000-0000-4000-8000-000000000001",
        "legalEntityId": "19020000-0000-4000-8000-000000000003",
        "previousContractNumber": "Q5-CON-2028-A",
        "contractNumber": "Q5-CON-2029-A",
        "startsOn": "2029-01-01",
        "endsOn": "2029-12-31",
        "signatures": [
          {
            "role": "employee",
            "partyId": "19020000-0000-4000-8000-000000000001",
            "signedAt": "2026-10-20T09:00:00+08:00"
          },
          {
            "role": "employer",
            "partyId": "19020000-0000-4000-8000-000000000003",
            "signedAt": "2026-10-20T10:00:00+08:00"
          }
        ],
        "syntheticOnly": true
      },
      "contentDigest": "94dd1a5c9917d315410fb75093a40b244df651b00f889b8b07e947d659b313ff",
      "trustedIssuer": false
    },
    {
      "id": "19020000-0000-4000-8000-000000000044",
      "documentRootId": "19020000-0000-4000-8000-000000000054",
      "schemaRevisionId": "19020000-0000-4000-8000-000000000060",
      "label": "仅上传2027样例（尚未签署）",
      "state": "uploaded",
      "version": "2",
      "body": {
        "kind": "local_synthetic_signed_contract_content",
        "tenantId": "19020000-0000-4000-8000-000000000100",
        "employeeId": "19020000-0000-4000-8000-000000000001",
        "legalEntityId": "19020000-0000-4000-8000-000000000003",
        "previousContractNumber": "Q5-CON-2026-A",
        "contractNumber": "Q5-CON-2027-A",
        "startsOn": "2027-01-01",
        "endsOn": "2027-12-31",
        "signatures": [],
        "syntheticOnly": true
      },
      "contentDigest": "b6d52150f6f2d68a2f8ff98332f1e5c05c444a62372766c251bc0aeb3e5ea7a0",
      "trustedIssuer": false
    },
    {
      "id": "19020000-0000-4000-8000-000000000045",
      "documentRootId": "19020000-0000-4000-8000-000000000055",
      "schemaRevisionId": "19020000-0000-4000-8000-000000000060",
      "label": "已签64字符合同号独立样例",
      "state": "signed",
      "version": "2",
      "body": {
        "kind": "local_synthetic_signed_contract_content",
        "tenantId": "19020000-0000-4000-8000-000000000100",
        "employeeId": "19020000-0000-4000-8000-000000000001",
        "legalEntityId": "19020000-0000-4000-8000-000000000003",
        "previousContractNumber": "Q5-CON-2026-A",
        "contractNumber": "Q5-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
        "startsOn": "2027-01-01",
        "endsOn": "2027-12-31",
        "signatures": [
          {
            "role": "employee",
            "partyId": "19020000-0000-4000-8000-000000000001",
            "signedAt": "2026-10-20T09:00:00+08:00"
          },
          {
            "role": "employer",
            "partyId": "19020000-0000-4000-8000-000000000003",
            "signedAt": "2026-10-20T10:00:00+08:00"
          }
        ],
        "syntheticOnly": true
      },
      "contentDigest": "7e474564db3982e7cc76d86941fdd4e6c52ecb86b4ae57b9bde017e3d941c68d",
      "trustedIssuer": false,
      "boundary": true
    }
  ],
  "renewals": [
    {
      "id": "19020000-0000-4000-8000-000000000090",
      "employeeId": "19020000-0000-4000-8000-000000000001",
      "legalEntityId": "19020000-0000-4000-8000-000000000003",
      "previousContractId": "19020000-0000-4000-8000-000000000010",
      "newContractId": "19020000-0000-4000-8000-000000000011",
      "signedDocumentRevisionId": "19020000-0000-4000-8000-000000000040",
      "signedDocumentSchemaRevisionId": "19020000-0000-4000-8000-000000000060",
      "signedDocumentDigest": "dbdf9037f64b840ee6f8e7605c52e91a43a255402043bee589baa17ecdba038c",
      "receiptId": "19020000-0000-4000-8000-000000000080",
      "source": "observed_local_history"
    }
  ],
  "contractNumberRegistry": [
    "Q5-CON-2025-A",
    "Q5-CON-2026-A",
    "Q5-CON-2026-B",
    "RESERVED-OTHER-0001"
  ],
  "relatedAssignment": {
    "id": "19020000-0000-4000-8000-000000000200",
    "scopeId": "19020000-0000-4000-8000-000000000201",
    "employeeId": "19020000-0000-4000-8000-000000000001",
    "legalEntityId": "19020000-0000-4000-8000-000000000003",
    "from": "2026-10-01T08:00:00.000000+08:00",
    "to": "2026-10-31T18:00:00.000000+08:00",
    "control": {
      "id": "19020000-0000-4000-8000-000000000202",
      "version": "1",
      "constraintsEpoch": "1",
      "headId": "19020000-0000-4000-8000-000000000203"
    },
    "events": [
      {
        "id": "19020000-0000-4000-8000-000000000203",
        "sequenceNo": "1",
        "previousEventId": null,
        "kind": "assign"
      }
    ],
    "frames": [
      {
        "id": "19020000-0000-4000-8000-000000000204",
        "headId": "19020000-0000-4000-8000-000000000203",
        "version": "1",
        "constraintsEpoch": "1",
        "segments": [
          {
            "id": "19020000-0000-4000-8000-000000000205",
            "assignmentId": "19020000-0000-4000-8000-000000000200",
            "scopeId": "19020000-0000-4000-8000-000000000201",
            "from": "2026-10-01T08:00:00.000000+08:00",
            "to": "2026-10-31T18:00:00.000000+08:00"
          }
        ]
      }
    ]
  },
  "historicalLabor": [
    {
      "id": "19020000-0000-4000-8000-000000000210",
      "assignmentFrameId": "19020000-0000-4000-8000-000000000204",
      "frozen": true
    }
  ],
  "historicalPayroll": [
    {
      "id": "19020000-0000-4000-8000-000000000211",
      "state": "published",
      "frozen": true,
      "paymentFactsLoaded": false
    }
  ],
  "resourceHolds": [
    {
      "id": "19020000-0000-4000-8000-000000000212",
      "state": "paused"
    }
  ],
  "policy": {
    "revisionId": "19020000-0000-4000-8000-000000000070",
    "allowedSignedSchemaIds": [
      "19020000-0000-4000-8000-000000000060"
    ],
    "legalEntityId": "19020000-0000-4000-8000-000000000003",
    "employeeId": "19020000-0000-4000-8000-000000000001",
    "intervalRule": "inclusive_dates_adjacent_successor_only",
    "oneSuccessorPerPrevious": true,
    "contractNumberMaxChars": 64,
    "approved": false,
    "automaticAssignmentOrRoleOrPayrollGrant": false
  }
};
