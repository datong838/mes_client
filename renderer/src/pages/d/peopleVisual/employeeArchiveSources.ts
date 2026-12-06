// @ts-nocheck — 视觉稿移植（九十节）
// Synthetic identity evidence. Independent local reviews are separate explicit simulation steps, never real approval.
export default {
  "scope": "local_synthetic_employee_archive_only",
  "tenantId": "19050000-0000-4000-8000-000000000100",
  "actorAccountId": "19050000-0000-4000-8000-000000000101",
  "accounts": [
    {
      "id": "19050000-0000-4000-8000-000000000101",
      "personId": "19050000-0000-4000-8000-000000000111",
      "role": "author"
    },
    {
      "id": "19050000-0000-4000-8000-000000000102",
      "personId": "19050000-0000-4000-8000-000000000112",
      "role": "validator"
    },
    {
      "id": "19050000-0000-4000-8000-000000000105",
      "personId": "19050000-0000-4000-8000-000000000115",
      "role": "independent_approver"
    },
    {
      "id": "19050000-0000-4000-8000-000000000106",
      "personId": "19050000-0000-4000-8000-000000000111",
      "role": "independent_approver_alias"
    }
  ],
  "policy": {
    "id": "19050000-0000-4000-8000-000000000070",
    "approved": false,
    "trustedIssuer": false,
    "localContentCodec": "employee_archive.local-content.1",
    "allowMissingHiredOn": true,
    "newEmployeeStatus": "active"
  },
  "departments": [
    {
      "id": "19050000-0000-4000-8000-000000000021",
      "tenant_id": "19050000-0000-4000-8000-000000000100",
      "row_version": "9007199254741293",
      "site_id": "19050000-0000-4000-8000-000000000020",
      "code": "ADMIN-A",
      "status": "active"
    },
    {
      "id": "19050000-0000-4000-8000-000000000022",
      "tenant_id": "19050000-0000-4000-8000-000000000100",
      "row_version": "9007199254741393",
      "site_id": "19050000-0000-4000-8000-000000000020",
      "code": "ADMIN-B",
      "status": "active"
    }
  ],
  "employees": [
    {
      "id": "19050000-0000-4000-8000-000000000001",
      "tenant_id": "19050000-0000-4000-8000-000000000100",
      "row_version": "9007199254741093",
      "code": "EMP-A",
      "name": "合成员工甲",
      "department_id": "19050000-0000-4000-8000-000000000021",
      "hired_on": "2026-01-01",
      "left_on": null,
      "status": "active"
    },
    {
      "id": "19050000-0000-4000-8000-000000000002",
      "tenant_id": "19050000-0000-4000-8000-000000000100",
      "row_version": "9007199254741193",
      "code": "EMP-OLD",
      "name": "已停用合成员工",
      "department_id": "19050000-0000-4000-8000-000000000021",
      "hired_on": null,
      "left_on": null,
      "status": "inactive"
    }
  ],
  "examples": {
    "new": {
      "code": "EMP-NEW-2026",
      "name": "合成员工新",
      "departmentId": {
        "id": "19050000-0000-4000-8000-000000000021",
        "expectedVersion": "9007199254741293"
      },
      "hiredOn": "2026-10-28"
    },
    "corrected": {
      "code": "EMP-NEW-2026",
      "name": "合成员工新（核正）",
      "departmentId": {
        "id": "19050000-0000-4000-8000-000000000021",
        "expectedVersion": "9007199254741293"
      },
      "hiredOn": "2026-10-28"
    },
    "amend": {
      "code": "EMP-A",
      "name": "合成员工甲（归口调整）",
      "departmentId": {
        "id": "19050000-0000-4000-8000-000000000022",
        "expectedVersion": "9007199254741393"
      },
      "hiredOn": "2026-01-01"
    }
  },
  "evidence": [
    {
      "id": "19050000-0000-4000-8000-000000000050",
      "rootId": "19050000-0000-4000-8000-000000000060",
      "uploaded": true,
      "readable": true,
      "schemaId": "local.synthetic.employee-archive-evidence.1",
      "body": {
        "scope": "local_synthetic_archive_evidence",
        "fields": {
          "code": "EMP-NEW-2026",
          "name": "合成员工新",
          "departmentId": {
            "id": "19050000-0000-4000-8000-000000000021",
            "expectedVersion": "9007199254741293"
          },
          "hiredOn": "2026-10-28"
        },
        "targetEmployeeId": null,
        "evidenceStage": "identity_archive_verified",
        "notEmploymentAuthorization": true
      },
      "contentDigest": "d0bffdf645fdbd09e459337aee065b658af87261044acb319761d527105004a2"
    },
    {
      "id": "19050000-0000-4000-8000-000000000051",
      "rootId": "19050000-0000-4000-8000-000000000061",
      "uploaded": true,
      "readable": true,
      "schemaId": "local.synthetic.employee-archive-evidence.1",
      "body": {
        "scope": "local_synthetic_archive_evidence",
        "fields": {
          "code": "EMP-NEW-2026",
          "name": "合成员工新（核正）",
          "departmentId": {
            "id": "19050000-0000-4000-8000-000000000021",
            "expectedVersion": "9007199254741293"
          },
          "hiredOn": "2026-10-28"
        },
        "targetEmployeeId": null,
        "evidenceStage": "identity_archive_verified",
        "notEmploymentAuthorization": true
      },
      "contentDigest": "77847b7a9591a21f8e1e2b7b52a50a256dbee8129788bfe5e64c7f6e6694270f"
    },
    {
      "id": "19050000-0000-4000-8000-000000000052",
      "rootId": "19050000-0000-4000-8000-000000000062",
      "uploaded": true,
      "readable": true,
      "schemaId": "local.synthetic.employee-archive-evidence.1",
      "body": {
        "scope": "local_synthetic_archive_evidence",
        "fields": {
          "code": "EMP-A",
          "name": "合成员工甲（归口调整）",
          "departmentId": {
            "id": "19050000-0000-4000-8000-000000000022",
            "expectedVersion": "9007199254741393"
          },
          "hiredOn": "2026-01-01"
        },
        "targetEmployeeId": "19050000-0000-4000-8000-000000000001",
        "evidenceStage": "identity_archive_verified",
        "notEmploymentAuthorization": true
      },
      "contentDigest": "e7a392d76b8681c81ca6130cdc33a186be931c7c793e716a4d44d5952c000912"
    }
  ],
  "preserved": {
    "employmentControls": [
      {
        "id": "19050000-0000-4000-8000-000000000031",
        "employeeId": "19050000-0000-4000-8000-000000000001",
        "version": "9007199254741493"
      }
    ],
    "assignments": [
      {
        "id": "19050000-0000-4000-8000-000000000032",
        "employeeId": "19050000-0000-4000-8000-000000000001",
        "departmentId": "19050000-0000-4000-8000-000000000021",
        "scopeId": "19050000-0000-4000-8000-000000000033",
        "from": "2026-10-01T00:00:00+08:00",
        "until": "2026-11-01T00:00:00+08:00"
      }
    ],
    "qualifications": [
      {
        "id": "19050000-0000-4000-8000-000000000034",
        "employeeId": "19050000-0000-4000-8000-000000000001",
        "version": "9007199254741593"
      }
    ],
    "accounts": [
      {
        "id": "19050000-0000-4000-8000-000000000035",
        "employeeId": "19050000-0000-4000-8000-000000000001",
        "state": "unchanged"
      }
    ],
    "resourceMembers": [
      {
        "id": "19050000-0000-4000-8000-000000000036",
        "employeeId": "19050000-0000-4000-8000-000000000001"
      }
    ],
    "labor": [
      {
        "id": "19050000-0000-4000-8000-000000000037",
        "amount": "88.000000"
      }
    ],
    "payroll": [
      {
        "id": "19050000-0000-4000-8000-000000000038",
        "amount": "2800.0000"
      }
    ]
  }
};
