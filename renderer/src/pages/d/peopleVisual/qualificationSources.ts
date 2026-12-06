// @ts-nocheck — 视觉稿移植（九十节）
// Synthetic original evidence and independent-approval fixtures; no trusted issuer or real personnel.
export default {
  "scope": "independent_local_synthetic_certification_not_real_approval",
  "tenantId": "19030000-0000-4000-8000-000000000100",
  "employee": {
    "id": "19030000-0000-4000-8000-000000000001",
    "version": "9007199254741093",
    "name": "认证员工甲",
    "personId": "19030000-0000-4000-8000-000000000002"
  },
  "operation": {
    "id": "19030000-0000-4000-8000-000000000003",
    "name": "挤压工序",
    "version": "9007199254741193"
  },
  "actorAccountId": "19030000-0000-4000-8000-000000000101",
  "accounts": [
    {
      "id": "19030000-0000-4000-8000-000000000101",
      "personId": "19030000-0000-4000-8000-000000000111",
      "purpose": "hr_certification"
    },
    {
      "id": "19030000-0000-4000-8000-000000000104",
      "personId": "19030000-0000-4000-8000-000000000114",
      "purpose": "assessment"
    },
    {
      "id": "19030000-0000-4000-8000-000000000105",
      "personId": "19030000-0000-4000-8000-000000000115",
      "purpose": "independent_approval"
    },
    {
      "id": "19030000-0000-4000-8000-000000000106",
      "personId": "19030000-0000-4000-8000-000000000115",
      "purpose": "hr_certification_alias"
    }
  ],
  "factoryCalendar": {
    "id": "19030000-0000-4000-8000-000000000007",
    "name": "本例工厂业务日历",
    "timeZone": "+08:00",
    "dateOnly": true
  },
  "levels": [
    {
      "code": "L1",
      "label": "基础等级"
    },
    {
      "code": "L2",
      "label": "二级资格"
    },
    {
      "code": "L3",
      "label": "三级资格"
    },
    {
      "code": "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG",
      "label": "受准64字符等级样例"
    }
  ],
  "policyCatalog": [
    {
      "id": "19030000-0000-4000-8000-000000000070",
      "definitionId": "19030000-0000-4000-8000-000000000075",
      "allowedLevels": [
        "L1",
        "L2",
        "L3",
        "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG"
      ],
      "approved": false,
      "requiredEvidenceStages": ["training_completed", "assessment_passed"],
      "allowsExplicitNullEnd": true
    },
    {
      "id": "19030000-0000-4000-8000-000000000071",
      "definitionId": "19030000-0000-4000-8000-000000000075",
      "allowedLevels": [
        "L1"
      ],
      "approved": false,
      "requiredEvidenceStages": ["training_completed", "assessment_passed"],
      "allowsExplicitNullEnd": true
    }
  ],
  "policyBindings": [
    {
      "id": "19030000-0000-4000-8000-000000000080",
      "revisionId": "19030000-0000-4000-8000-000000000071",
      "employeeId": null,
      "operationTypeId": null,
      "priority": 1,
      "startsOn": "2026-01-01",
      "endsOn": "2026-12-31",
      "state": "active",
      "siteId": null,
      "legalEntityId": null,
      "itemId": null,
      "partnerId": null,
      "teamId": null
    },
    {
      "id": "19030000-0000-4000-8000-000000000081",
      "revisionId": "19030000-0000-4000-8000-000000000070",
      "employeeId": "19030000-0000-4000-8000-000000000001",
      "operationTypeId": "19030000-0000-4000-8000-000000000003",
      "priority": 20,
      "startsOn": "2026-01-01",
      "endsOn": "2026-12-31",
      "state": "active",
      "siteId": null,
      "legalEntityId": null,
      "itemId": null,
      "partnerId": null,
      "teamId": null
    }
  ],
  "policyDateBasis": "businessDate (local projection only)",
  "assessments": [
    {
      "id": "19030000-0000-4000-8000-000000000020",
      "documentRootId": "19030000-0000-4000-8000-000000000040",
      "schemaRevisionId": "19030000-0000-4000-8000-000000000060",
      "uploaded": true,
      "readable": true,
      "body": {
        "scope": "local_synthetic_certification_evidence",
        "employeeId": "19030000-0000-4000-8000-000000000001",
        "operationTypeId": "19030000-0000-4000-8000-000000000003",
        "qualificationLevel": "L2",
        "validFrom": "2026-10-28",
        "validTo": "2026-10-28",
        "stage": "training_completed",
        "assessorAccountId": "19030000-0000-4000-8000-000000000104",
        "factoryCalendarId": "19030000-0000-4000-8000-000000000007",
        "realIssuerVerified": false
      },
      "contentDigest": "9b730b42cef5a9683b7adb67af8e586e873f3c1dab3f0010aeaa31527d751fe7"
    },
    {
      "id": "19030000-0000-4000-8000-000000000021",
      "documentRootId": "19030000-0000-4000-8000-000000000041",
      "schemaRevisionId": "19030000-0000-4000-8000-000000000060",
      "uploaded": true,
      "readable": true,
      "body": {
        "scope": "local_synthetic_certification_evidence",
        "employeeId": "19030000-0000-4000-8000-000000000001",
        "operationTypeId": "19030000-0000-4000-8000-000000000003",
        "qualificationLevel": "L2",
        "validFrom": "2026-10-28",
        "validTo": "2026-10-28",
        "stage": "assessment_passed",
        "assessorAccountId": "19030000-0000-4000-8000-000000000104",
        "factoryCalendarId": "19030000-0000-4000-8000-000000000007",
        "realIssuerVerified": false
      },
      "contentDigest": "df652fc0f1f3f73523db87bf700a02843cbfaa7e8c3555d59de8c329f6e23633"
    },
    {
      "id": "19030000-0000-4000-8000-000000000022",
      "documentRootId": "19030000-0000-4000-8000-000000000042",
      "schemaRevisionId": "19030000-0000-4000-8000-000000000060",
      "uploaded": true,
      "readable": true,
      "body": {
        "scope": "local_synthetic_certification_evidence",
        "employeeId": "19030000-0000-4000-8000-000000000001",
        "operationTypeId": "19030000-0000-4000-8000-000000000003",
        "qualificationLevel": "L2",
        "validFrom": "2026-10-29",
        "validTo": null,
        "stage": "training_completed",
        "assessorAccountId": "19030000-0000-4000-8000-000000000104",
        "factoryCalendarId": "19030000-0000-4000-8000-000000000007",
        "realIssuerVerified": false
      },
      "contentDigest": "da13f1a8e2eb88861ffdbcd4e16b12f7f7eabedc8b5982bde87ead819b751ca7"
    },
    {
      "id": "19030000-0000-4000-8000-000000000023",
      "documentRootId": "19030000-0000-4000-8000-000000000043",
      "schemaRevisionId": "19030000-0000-4000-8000-000000000060",
      "uploaded": true,
      "readable": true,
      "body": {
        "scope": "local_synthetic_certification_evidence",
        "employeeId": "19030000-0000-4000-8000-000000000001",
        "operationTypeId": "19030000-0000-4000-8000-000000000003",
        "qualificationLevel": "L2",
        "validFrom": "2026-10-29",
        "validTo": null,
        "stage": "assessment_passed",
        "assessorAccountId": "19030000-0000-4000-8000-000000000104",
        "factoryCalendarId": "19030000-0000-4000-8000-000000000007",
        "realIssuerVerified": false
      },
      "contentDigest": "88057904d90bc9199b5be4419b7ed6d42d14505f0a6250c95a147587fcb3cfdc"
    },
    {
      "id": "19030000-0000-4000-8000-000000000024",
      "documentRootId": "19030000-0000-4000-8000-000000000044",
      "schemaRevisionId": "19030000-0000-4000-8000-000000000060",
      "uploaded": true,
      "readable": true,
      "body": {
        "scope": "local_synthetic_certification_evidence",
        "employeeId": "19030000-0000-4000-8000-000000000001",
        "operationTypeId": "19030000-0000-4000-8000-000000000003",
        "qualificationLevel": "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG",
        "validFrom": "2026-10-30",
        "validTo": "2026-11-01",
        "stage": "training_completed",
        "assessorAccountId": "19030000-0000-4000-8000-000000000104",
        "factoryCalendarId": "19030000-0000-4000-8000-000000000007",
        "realIssuerVerified": false
      },
      "contentDigest": "b0e99f8ec043ac6767e5ed085c0780be98584e15dbb220c0929bd9f315dceb3f"
    },
    {
      "id": "19030000-0000-4000-8000-000000000025",
      "documentRootId": "19030000-0000-4000-8000-000000000045",
      "schemaRevisionId": "19030000-0000-4000-8000-000000000060",
      "uploaded": true,
      "readable": true,
      "body": {
        "scope": "local_synthetic_certification_evidence",
        "employeeId": "19030000-0000-4000-8000-000000000001",
        "operationTypeId": "19030000-0000-4000-8000-000000000003",
        "qualificationLevel": "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG",
        "validFrom": "2026-10-30",
        "validTo": "2026-11-01",
        "stage": "assessment_passed",
        "assessorAccountId": "19030000-0000-4000-8000-000000000104",
        "factoryCalendarId": "19030000-0000-4000-8000-000000000007",
        "realIssuerVerified": false
      },
      "contentDigest": "bec561c38d8e2bfcdd0c7d845dde8ff92683d472ec10e1f96fe8ceff4ce3e14a"
    },
    {
      "id": "19030000-0000-4000-8000-000000000026",
      "documentRootId": "19030000-0000-4000-8000-000000000046",
      "schemaRevisionId": "19030000-0000-4000-8000-000000000060",
      "uploaded": true,
      "readable": true,
      "body": {
        "scope": "local_synthetic_certification_evidence",
        "employeeId": "19030000-0000-4000-8000-000000000001",
        "operationTypeId": "19030000-0000-4000-8000-000000000003",
        "qualificationLevel": "L3",
        "validFrom": "2026-11-02",
        "validTo": "2026-11-03",
        "stage": "training_completed",
        "assessorAccountId": "19030000-0000-4000-8000-000000000104",
        "factoryCalendarId": "19030000-0000-4000-8000-000000000007",
        "realIssuerVerified": false
      },
      "contentDigest": "f994dfbfce099cf8c3b41095a765f2ffea9af7540cdd39408e5e6ae059e35ef0"
    },
    {
      "id": "19030000-0000-4000-8000-000000000027",
      "documentRootId": "19030000-0000-4000-8000-000000000047",
      "schemaRevisionId": "19030000-0000-4000-8000-000000000060",
      "uploaded": true,
      "readable": true,
      "body": {
        "scope": "local_synthetic_certification_evidence",
        "employeeId": "19030000-0000-4000-8000-000000000001",
        "operationTypeId": "19030000-0000-4000-8000-000000000003",
        "qualificationLevel": "L3",
        "validFrom": "2026-11-02",
        "validTo": "2026-11-03",
        "stage": "assessment_passed",
        "assessorAccountId": "19030000-0000-4000-8000-000000000104",
        "factoryCalendarId": "19030000-0000-4000-8000-000000000007",
        "realIssuerVerified": false
      },
      "contentDigest": "65ff84a812104b132ad3a4315ced543fe594439e30e98b69a53f0a0c11c7acff"
    },
    {
      "id": "19030000-0000-4000-8000-000000000090",
      "documentRootId": "19030000-0000-4000-8000-000000000091",
      "schemaRevisionId": "19030000-0000-4000-8000-000000000060",
      "uploaded": true,
      "readable": true,
      "body": {
        "scope": "local_synthetic_certification_evidence",
        "employeeId": "19030000-0000-4000-8000-000000000001",
        "operationTypeId": "19030000-0000-4000-8000-000000000003",
        "qualificationLevel": "L2",
        "validFrom": "2026-10-28",
        "validTo": "2026-10-28",
        "stage": "uploaded_without_assessment",
        "assessorAccountId": "19030000-0000-4000-8000-000000000104",
        "factoryCalendarId": "19030000-0000-4000-8000-000000000007",
        "realIssuerVerified": false
      },
      "contentDigest": "25ae50a0fb69fb441b0324f601f4937a2c965a4d50e1d5171361665269a054ed"
    }
  ],
  "approvals": [
    {
      "id": "19030000-0000-4000-8000-000000000130",
      "commandCode": "qualification.approve",
      "actionVariantKey": "AV460-6da08cae33ac3c7b75bb",
      "intentDigest": "921903b956a4b0b2cb0f493974b4ad33be73aac415f67e56a6c8380383b2bded",
      "approverAccountId": "19030000-0000-4000-8000-000000000105",
      "state": "accepted_local_scenario",
      "current": true,
      "trustedIssuer": false
    },
    {
      "id": "19030000-0000-4000-8000-000000000131",
      "commandCode": "qualification.approve",
      "actionVariantKey": "AV460-6da08cae33ac3c7b75bb",
      "intentDigest": "826ef2e099894bb623d6e3268167cbd166498f249e2d9680c097f1b79f2cece0",
      "approverAccountId": "19030000-0000-4000-8000-000000000105",
      "state": "accepted_local_scenario",
      "current": true,
      "trustedIssuer": false
    },
    {
      "id": "19030000-0000-4000-8000-000000000132",
      "commandCode": "qualification.approve",
      "actionVariantKey": "AV460-6da08cae33ac3c7b75bb",
      "intentDigest": "5853d25572b6ef4e6a9a15cefae92494f69248b27c20c1b05dc97756ba0ffa27",
      "approverAccountId": "19030000-0000-4000-8000-000000000105",
      "state": "accepted_local_scenario",
      "current": true,
      "trustedIssuer": false
    },
    {
      "id": "19030000-0000-4000-8000-000000000133",
      "commandCode": "qualification.approve",
      "actionVariantKey": "AV460-6da08cae33ac3c7b75bb",
      "intentDigest": "fc4d38f04fa050ad3730a8a0c7f212a8eb8176e87b717810bc908c956d26f199",
      "approverAccountId": "19030000-0000-4000-8000-000000000105",
      "state": "accepted_local_scenario",
      "current": true,
      "trustedIssuer": false
    }
  ],
  "examples": [
    {
      "code": "daily",
      "label": "单日资格",
      "pureIntent": {
        "businessDate": "2026-10-28",
        "reason": "核真实员工、工序与独立认证证据；按日窗登记资格，不授开工",
        "payload": {
          "employee": {
            "id": "19030000-0000-4000-8000-000000000001",
            "expectedVersion": "9007199254741093"
          },
          "operationTypeId": "19030000-0000-4000-8000-000000000003",
          "qualificationLevel": "L2",
          "validFrom": "2026-10-28",
          "validTo": "2026-10-28",
          "assessmentEvidenceRevisionIds": [
            "19030000-0000-4000-8000-000000000020",
            "19030000-0000-4000-8000-000000000021"
          ],
          "qualificationPolicyRevisionId": "19030000-0000-4000-8000-000000000070"
        }
      },
      "approvalRef": "19030000-0000-4000-8000-000000000130"
    },
    {
      "code": "unlimited",
      "label": "明确无期限资格",
      "pureIntent": {
        "businessDate": "2026-10-28",
        "reason": "核真实员工、工序与独立认证证据；按日窗登记资格，不授开工",
        "payload": {
          "employee": {
            "id": "19030000-0000-4000-8000-000000000001",
            "expectedVersion": "9007199254741093"
          },
          "operationTypeId": "19030000-0000-4000-8000-000000000003",
          "qualificationLevel": "L2",
          "validFrom": "2026-10-29",
          "validTo": null,
          "assessmentEvidenceRevisionIds": [
            "19030000-0000-4000-8000-000000000022",
            "19030000-0000-4000-8000-000000000023"
          ],
          "qualificationPolicyRevisionId": "19030000-0000-4000-8000-000000000070"
        }
      },
      "approvalRef": "19030000-0000-4000-8000-000000000131"
    },
    {
      "code": "level64",
      "label": "受准64字符等级",
      "pureIntent": {
        "businessDate": "2026-10-28",
        "reason": "核真实员工、工序与独立认证证据；按日窗登记资格，不授开工",
        "payload": {
          "employee": {
            "id": "19030000-0000-4000-8000-000000000001",
            "expectedVersion": "9007199254741093"
          },
          "operationTypeId": "19030000-0000-4000-8000-000000000003",
          "qualificationLevel": "GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG",
          "validFrom": "2026-10-30",
          "validTo": "2026-11-01",
          "assessmentEvidenceRevisionIds": [
            "19030000-0000-4000-8000-000000000024",
            "19030000-0000-4000-8000-000000000025"
          ],
          "qualificationPolicyRevisionId": "19030000-0000-4000-8000-000000000070"
        }
      },
      "approvalRef": "19030000-0000-4000-8000-000000000132"
    },
    {
      "code": "pending",
      "label": "另一获准日期样例",
      "pureIntent": {
        "businessDate": "2026-10-28",
        "reason": "核真实员工、工序与独立认证证据；按日窗登记资格，不授开工",
        "payload": {
          "employee": {
            "id": "19030000-0000-4000-8000-000000000001",
            "expectedVersion": "9007199254741093"
          },
          "operationTypeId": "19030000-0000-4000-8000-000000000003",
          "qualificationLevel": "L3",
          "validFrom": "2026-11-02",
          "validTo": "2026-11-03",
          "assessmentEvidenceRevisionIds": [
            "19030000-0000-4000-8000-000000000026",
            "19030000-0000-4000-8000-000000000027"
          ],
          "qualificationPolicyRevisionId": "19030000-0000-4000-8000-000000000070"
        }
      },
      "approvalRef": "19030000-0000-4000-8000-000000000133"
    }
  ],
  "qualifications": [
    {
      "id": "19030000-0000-4000-8000-000000000010",
      "employeeId": "19030000-0000-4000-8000-000000000001",
      "operationTypeId": "19030000-0000-4000-8000-000000000003",
      "version": "9007199254741293",
      "validFrom": "2026-01-01",
      "validTo": null,
      "qualificationLevel": "L1",
      "origin": "observed_historical_source"
    }
  ],
  "frozenSnapshots": [
    {
      "id": "19030000-0000-4000-8000-000000000011",
      "resourceId": "19030000-0000-4000-8000-000000000012",
      "employeeId": "19030000-0000-4000-8000-000000000001",
      "operationTypeId": "19030000-0000-4000-8000-000000000003",
      "qualificationId": "19030000-0000-4000-8000-000000000010",
      "sourceVersion": "9007199254741293",
      "validFrom": "2026-01-01",
      "validTo": null,
      "qualificationLevel": "L1",
      "policyRevisionId": "19030000-0000-4000-8000-000000000071",
      "origin": "observed_local_historical_resource_freeze"
    }
  ],
  "resource": {
    "id": "19030000-0000-4000-8000-000000000012",
    "employeeId": "19030000-0000-4000-8000-000000000001",
    "kind": "employee"
  },
  "historicalLabor": [
    {
      "id": "19030000-0000-4000-8000-000000000150",
      "qualificationSnapshotId": "19030000-0000-4000-8000-000000000011",
      "frozen": true
    }
  ],
  "historicalPayroll": [
    {
      "id": "19030000-0000-4000-8000-000000000151",
      "frozen": true,
      "paymentFactsLoaded": false
    }
  ],
  "resourceHolds": [
    {
      "id": "19030000-0000-4000-8000-000000000152",
      "state": "paused"
    }
  ]
};
