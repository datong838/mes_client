// @ts-nocheck — 视觉稿移植（九十节）
// Fixed synthetic organization evidence. No trusted collector, registered draft kind or enterprise approval issued.
export default {
  "scope": "local_synthetic_organization_not_real_approval",
  "tenantId": "19060000-0000-4000-8000-000000000100",
  "actorAccountId": "19060000-0000-4000-8000-000000000101",
  "accounts": [
    {
      "id": "19060000-0000-4000-8000-000000000101",
      "personId": "19060000-0000-4000-8000-000000000111",
      "role": "author"
    },
    {
      "id": "19060000-0000-4000-8000-000000000102",
      "personId": "19060000-0000-4000-8000-000000000112",
      "role": "validator"
    },
    {
      "id": "19060000-0000-4000-8000-000000000105",
      "personId": "19060000-0000-4000-8000-000000000115",
      "role": "independent_approver"
    },
    {
      "id": "19060000-0000-4000-8000-000000000106",
      "personId": "19060000-0000-4000-8000-000000000111",
      "role": "independent_approver_alias"
    }
  ],
  "policy": {
    "id": "19060000-0000-4000-8000-000000000070",
    "approved": false,
    "trustedIssuer": false,
    "allowSiteMove": false,
    "requiresActiveAncestors": true,
    "contentCodec": "organization.local-content.1"
  },
  "sites": [
    {
      "id": "19060000-0000-4000-8000-000000000021",
      "tenant_id": "19060000-0000-4000-8000-000000000100",
      "row_version": "9007199254741093",
      "code": "SITE-A",
      "status": "active"
    },
    {
      "id": "19060000-0000-4000-8000-000000000022",
      "tenant_id": "19060000-0000-4000-8000-000000000100",
      "row_version": "9007199254741193",
      "code": "SITE-B",
      "status": "active"
    }
  ],
  "departments": [
    {
      "id": "19060000-0000-4000-8000-000000000031",
      "tenant_id": "19060000-0000-4000-8000-000000000100",
      "row_version": "9007199254741231",
      "site_id": "19060000-0000-4000-8000-000000000021",
      "parent_id": null,
      "code": "ROOT",
      "name": "合成部门ROOT",
      "status": "active"
    },
    {
      "id": "19060000-0000-4000-8000-000000000032",
      "tenant_id": "19060000-0000-4000-8000-000000000100",
      "row_version": "9007199254741232",
      "site_id": "19060000-0000-4000-8000-000000000021",
      "parent_id": "19060000-0000-4000-8000-000000000031",
      "code": "MIDDLE",
      "name": "合成部门MIDDLE",
      "status": "active"
    },
    {
      "id": "19060000-0000-4000-8000-000000000033",
      "tenant_id": "19060000-0000-4000-8000-000000000100",
      "row_version": "9007199254741233",
      "site_id": "19060000-0000-4000-8000-000000000021",
      "parent_id": "19060000-0000-4000-8000-000000000032",
      "code": "LEAF",
      "name": "合成部门LEAF",
      "status": "active"
    },
    {
      "id": "19060000-0000-4000-8000-000000000034",
      "tenant_id": "19060000-0000-4000-8000-000000000100",
      "row_version": "9007199254741234",
      "site_id": "19060000-0000-4000-8000-000000000022",
      "parent_id": null,
      "code": "DEPT-NEW",
      "name": "合成部门DEPT-NEW",
      "status": "active"
    },
    {
      "id": "19060000-0000-4000-8000-000000000035",
      "tenant_id": "19060000-0000-4000-8000-000000000100",
      "row_version": "9007199254741235",
      "site_id": "19060000-0000-4000-8000-000000000021",
      "parent_id": null,
      "code": "DEPT-OLD",
      "name": "合成部门DEPT-OLD",
      "status": "inactive"
    }
  ],
  "teams": [
    {
      "id": "19060000-0000-4000-8000-000000000041",
      "tenant_id": "19060000-0000-4000-8000-000000000100",
      "row_version": "9007199254741493",
      "site_id": "19060000-0000-4000-8000-000000000021",
      "department_id": "19060000-0000-4000-8000-000000000032",
      "code": "TEAM-A",
      "name": "合成行政甲班",
      "status": "active"
    }
  ],
  "examples": {
    "departmentNew": {
      "family": "department",
      "targetId": null,
      "fields": {
        "siteId": {
          "id": "19060000-0000-4000-8000-000000000021",
          "expectedVersion": "9007199254741093"
        },
        "parentId": {
          "id": "19060000-0000-4000-8000-000000000033",
          "expectedVersion": "9007199254741233"
        },
        "code": "DEPT-NEW",
        "name": "合成新部门"
      },
      "evidenceRevisionId": "19060000-0000-4000-8000-000000000050"
    },
    "departmentCorrected": {
      "family": "department",
      "targetId": null,
      "fields": {
        "siteId": {
          "id": "19060000-0000-4000-8000-000000000021",
          "expectedVersion": "9007199254741093"
        },
        "parentId": {
          "id": "19060000-0000-4000-8000-000000000033",
          "expectedVersion": "9007199254741233"
        },
        "code": "DEPT-NEW",
        "name": "合成新部门（核正）"
      },
      "evidenceRevisionId": "19060000-0000-4000-8000-000000000051"
    },
    "departmentAmend": {
      "family": "department",
      "targetId": "19060000-0000-4000-8000-000000000031",
      "fields": {
        "siteId": {
          "id": "19060000-0000-4000-8000-000000000021",
          "expectedVersion": "9007199254741093"
        },
        "code": "ROOT",
        "name": "合成根部门（更名）"
      },
      "evidenceRevisionId": "19060000-0000-4000-8000-000000000052"
    },
    "departmentCycle": {
      "family": "department",
      "targetId": "19060000-0000-4000-8000-000000000031",
      "fields": {
        "siteId": {
          "id": "19060000-0000-4000-8000-000000000021",
          "expectedVersion": "9007199254741093"
        },
        "parentId": {
          "id": "19060000-0000-4000-8000-000000000033",
          "expectedVersion": "9007199254741233"
        },
        "code": "ROOT",
        "name": "合成错误父链"
      },
      "evidenceRevisionId": "19060000-0000-4000-8000-000000000053"
    },
    "teamNew": {
      "family": "team",
      "targetId": null,
      "fields": {
        "siteId": {
          "id": "19060000-0000-4000-8000-000000000021",
          "expectedVersion": "9007199254741093"
        },
        "departmentId": {
          "id": "19060000-0000-4000-8000-000000000033",
          "expectedVersion": "9007199254741233"
        },
        "code": "TEAM-NEW",
        "name": "合成新行政班组"
      },
      "evidenceRevisionId": "19060000-0000-4000-8000-000000000054"
    },
    "teamCorrected": {
      "family": "team",
      "targetId": null,
      "fields": {
        "siteId": {
          "id": "19060000-0000-4000-8000-000000000021",
          "expectedVersion": "9007199254741093"
        },
        "departmentId": {
          "id": "19060000-0000-4000-8000-000000000033",
          "expectedVersion": "9007199254741233"
        },
        "code": "TEAM-NEW",
        "name": "合成新行政班组（核正）"
      },
      "evidenceRevisionId": "19060000-0000-4000-8000-000000000055"
    },
    "teamAmend": {
      "family": "team",
      "targetId": "19060000-0000-4000-8000-000000000041",
      "fields": {
        "siteId": {
          "id": "19060000-0000-4000-8000-000000000021",
          "expectedVersion": "9007199254741093"
        },
        "departmentId": {
          "id": "19060000-0000-4000-8000-000000000033",
          "expectedVersion": "9007199254741233"
        },
        "code": "TEAM-A",
        "name": "合成行政甲班（归口调整）"
      },
      "evidenceRevisionId": "19060000-0000-4000-8000-000000000056"
    }
  },
  "evidence": [
    {
      "id": "19060000-0000-4000-8000-000000000050",
      "rootId": "19060000-0000-4000-8000-000000000060",
      "uploaded": true,
      "readable": true,
      "schemaId": "local.synthetic.organization-evidence.1",
      "body": {
        "family": "department",
        "targetObjectId": null,
        "fields": {
          "siteId": {
            "id": "19060000-0000-4000-8000-000000000021",
            "expectedVersion": "9007199254741093"
          },
          "parentId": {
            "id": "19060000-0000-4000-8000-000000000033",
            "expectedVersion": "9007199254741233"
          },
          "code": "DEPT-NEW",
          "name": "合成新部门"
        },
        "evidenceStage": "organization_identity_verified",
        "changesEmploymentOrResources": false
      },
      "contentDigest": "960655652b8f764b8354fb98276d7a1a0a107970d2f9fe83da7e481547b38042"
    },
    {
      "id": "19060000-0000-4000-8000-000000000051",
      "rootId": "19060000-0000-4000-8000-000000000061",
      "uploaded": true,
      "readable": true,
      "schemaId": "local.synthetic.organization-evidence.1",
      "body": {
        "family": "department",
        "targetObjectId": null,
        "fields": {
          "siteId": {
            "id": "19060000-0000-4000-8000-000000000021",
            "expectedVersion": "9007199254741093"
          },
          "parentId": {
            "id": "19060000-0000-4000-8000-000000000033",
            "expectedVersion": "9007199254741233"
          },
          "code": "DEPT-NEW",
          "name": "合成新部门（核正）"
        },
        "evidenceStage": "organization_identity_verified",
        "changesEmploymentOrResources": false
      },
      "contentDigest": "05e8cddcc431f4d5dcbb7be30c83de00df88b05d4541b8ca7b5b182f00a49379"
    },
    {
      "id": "19060000-0000-4000-8000-000000000052",
      "rootId": "19060000-0000-4000-8000-000000000062",
      "uploaded": true,
      "readable": true,
      "schemaId": "local.synthetic.organization-evidence.1",
      "body": {
        "family": "department",
        "targetObjectId": "19060000-0000-4000-8000-000000000031",
        "fields": {
          "siteId": {
            "id": "19060000-0000-4000-8000-000000000021",
            "expectedVersion": "9007199254741093"
          },
          "code": "ROOT",
          "name": "合成根部门（更名）"
        },
        "evidenceStage": "organization_identity_verified",
        "changesEmploymentOrResources": false
      },
      "contentDigest": "c3753687d917189d6d0174db5da82277e77e8b51719f738f1b1f47c33f47a0b8"
    },
    {
      "id": "19060000-0000-4000-8000-000000000053",
      "rootId": "19060000-0000-4000-8000-000000000063",
      "uploaded": true,
      "readable": true,
      "schemaId": "local.synthetic.organization-evidence.1",
      "body": {
        "family": "department",
        "targetObjectId": "19060000-0000-4000-8000-000000000031",
        "fields": {
          "siteId": {
            "id": "19060000-0000-4000-8000-000000000021",
            "expectedVersion": "9007199254741093"
          },
          "parentId": {
            "id": "19060000-0000-4000-8000-000000000033",
            "expectedVersion": "9007199254741233"
          },
          "code": "ROOT",
          "name": "合成错误父链"
        },
        "evidenceStage": "organization_identity_verified",
        "changesEmploymentOrResources": false
      },
      "contentDigest": "c9ad5e321ec47d5311e956ece0d272612a53f40932e87a41738d8541a0cf8bd2"
    },
    {
      "id": "19060000-0000-4000-8000-000000000054",
      "rootId": "19060000-0000-4000-8000-000000000064",
      "uploaded": true,
      "readable": true,
      "schemaId": "local.synthetic.organization-evidence.1",
      "body": {
        "family": "team",
        "targetObjectId": null,
        "fields": {
          "siteId": {
            "id": "19060000-0000-4000-8000-000000000021",
            "expectedVersion": "9007199254741093"
          },
          "departmentId": {
            "id": "19060000-0000-4000-8000-000000000033",
            "expectedVersion": "9007199254741233"
          },
          "code": "TEAM-NEW",
          "name": "合成新行政班组"
        },
        "evidenceStage": "organization_identity_verified",
        "changesEmploymentOrResources": false
      },
      "contentDigest": "c9eb8436215257a348969ff32d68a01760745e4663fd59bc41a931bcc3e9c046"
    },
    {
      "id": "19060000-0000-4000-8000-000000000055",
      "rootId": "19060000-0000-4000-8000-000000000065",
      "uploaded": true,
      "readable": true,
      "schemaId": "local.synthetic.organization-evidence.1",
      "body": {
        "family": "team",
        "targetObjectId": null,
        "fields": {
          "siteId": {
            "id": "19060000-0000-4000-8000-000000000021",
            "expectedVersion": "9007199254741093"
          },
          "departmentId": {
            "id": "19060000-0000-4000-8000-000000000033",
            "expectedVersion": "9007199254741233"
          },
          "code": "TEAM-NEW",
          "name": "合成新行政班组（核正）"
        },
        "evidenceStage": "organization_identity_verified",
        "changesEmploymentOrResources": false
      },
      "contentDigest": "9fc4a6f9f6ecb38f13fc60c47c58584905d098bb42b9df520280a42b291d7e7d"
    },
    {
      "id": "19060000-0000-4000-8000-000000000056",
      "rootId": "19060000-0000-4000-8000-000000000066",
      "uploaded": true,
      "readable": true,
      "schemaId": "local.synthetic.organization-evidence.1",
      "body": {
        "family": "team",
        "targetObjectId": "19060000-0000-4000-8000-000000000041",
        "fields": {
          "siteId": {
            "id": "19060000-0000-4000-8000-000000000021",
            "expectedVersion": "9007199254741093"
          },
          "departmentId": {
            "id": "19060000-0000-4000-8000-000000000033",
            "expectedVersion": "9007199254741233"
          },
          "code": "TEAM-A",
          "name": "合成行政甲班（归口调整）"
        },
        "evidenceStage": "organization_identity_verified",
        "changesEmploymentOrResources": false
      },
      "contentDigest": "fad545cbbcb4f9992c2634de4e046ca8a6a51716076d2a4fe28e78d75ee972e7"
    }
  ],
  "preserved": {
    "employeeArchives": [
      {
        "id": "19060000-0000-4000-8000-000000000001",
        "department_id": "19060000-0000-4000-8000-000000000032",
        "row_version": "9007199254741593"
      }
    ],
    "assignments": [
      {
        "id": "19060000-0000-4000-8000-000000000002",
        "employee_id": "19060000-0000-4000-8000-000000000001",
        "department_id": "19060000-0000-4000-8000-000000000032",
        "team_id": "19060000-0000-4000-8000-000000000041",
        "scope_id": "19060000-0000-4000-8000-000000000003"
      }
    ],
    "resourceMembers": [
      {
        "id": "19060000-0000-4000-8000-000000000004",
        "team_resource_id": "19060000-0000-4000-8000-000000000005",
        "employee_id": "19060000-0000-4000-8000-000000000001",
        "effective_from": "2026-10-01T00:00:00+08:00",
        "valid_until": "2026-11-01T00:00:00+08:00"
      }
    ],
    "resources": [
      {
        "id": "19060000-0000-4000-8000-000000000005",
        "kind": "team",
        "team_id": "19060000-0000-4000-8000-000000000041",
        "version": "9007199254741693",
        "constraints_epoch": "9007199254741793"
      }
    ],
    "qualifications": [
      {
        "id": "19060000-0000-4000-8000-000000000006",
        "employee_id": "19060000-0000-4000-8000-000000000001",
        "version": "9007199254741893"
      }
    ],
    "labor": [
      {
        "id": "19060000-0000-4000-8000-000000000007",
        "quantity": "8.000000"
      }
    ],
    "payroll": [
      {
        "id": "19060000-0000-4000-8000-000000000008",
        "amount": "2800.0000"
      }
    ]
  }
};
