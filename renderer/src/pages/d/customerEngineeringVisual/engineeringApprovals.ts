// @ts-nocheck — 视觉稿移植（九十三节）
// Fixed pre-existing synthetic approvals. UI cannot issue these.
const records={
  "apply": {
    "id": "DEMO-INDEPENDENT-APPROVAL-apply",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerConfirmation.applyVerifiedDecision",
      "businessDate": "2026-10-26",
      "reason": "采用已核实的同意",
      "payload": {
        "case": {
          "id": "DEMO-CASE-apply",
          "expectedVersion": "3"
        },
        "verificationId": "DEMO-RESPONSE-REPORT-apply"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-apply",
      "reportId": "DEMO-RESPONSE-REPORT-apply",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": []
    },
    "intentDigest": "52e2425038bb808fb24e0a93082f0fea710817c566be44233090fdf64043c62f",
    "dependencyDigest": "640d866699929c92a82bf7b8fc6f79308e7c1fab50e69f0e7055220bc7c2d28f",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-apply",
        "packageId": "DEMO-PACKAGE-apply",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "verification_pending",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-apply"
      },
      "control": {
        "id": "DEMO-CONTROL-apply",
        "authorityRevisionId": "DEMO-AUTHORITY-apply",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-apply"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-apply",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-apply",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-apply",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-apply",
        "result": "passed",
        "kind": "response_binding",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-apply",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-apply"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-apply"
  },
  "conditional": {
    "id": "DEMO-INDEPENDENT-APPROVAL-conditional",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerConfirmation.applyVerifiedDecision",
      "businessDate": "2026-10-26",
      "reason": "采用附两项条件的决定",
      "payload": {
        "case": {
          "id": "DEMO-CASE-conditional",
          "expectedVersion": "3"
        },
        "verificationId": "DEMO-RESPONSE-REPORT-conditional"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-conditional",
      "reportId": "DEMO-RESPONSE-REPORT-conditional",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [
        {
          "id": "DEMO-COND-DIMENSION-conditional",
          "result": null
        },
        {
          "id": "DEMO-COND-PACKING-conditional",
          "result": null
        }
      ],
      "holds": []
    },
    "intentDigest": "48d9e157740468df12ef8b6928653a34bd5c7352e5b67093c39dd00536d7bcb0",
    "dependencyDigest": "a715a3697d69a6b0938540f3f399d0f990c5ab87cbbd7a26df70ff3504dd877f",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-conditional",
        "packageId": "DEMO-PACKAGE-conditional",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "verification_pending",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-conditional"
      },
      "control": {
        "id": "DEMO-CONTROL-conditional",
        "authorityRevisionId": "DEMO-AUTHORITY-conditional",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-conditional"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-conditional",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-conditional",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-conditional",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [
          {
            "id": "DEMO-COND-DIMENSION-conditional",
            "title": "成品宽度不大于60毫米",
            "kind": "field_compare",
            "locator": "客户邮件第2段",
            "evidence": "第四版正式规格宽度60毫米",
            "result": null
          },
          {
            "id": "DEMO-COND-PACKING-conditional",
            "title": "客户另行认可包装标识",
            "kind": "customer_followup",
            "locator": "客户邮件第3段",
            "evidence": "后续客户认可事实已独立核实",
            "result": null
          }
        ],
        "originalMessage": "同意图纸，但须宽度不大于60毫米，并另行确认包装标识。",
        "verificationResult": "passed",
        "qualifiedDecision": "conditional",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-conditional",
        "result": "passed",
        "kind": "response_binding",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-conditional",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-conditional"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-conditional"
  },
  "otherHold": {
    "id": "DEMO-INDEPENDENT-APPROVAL-otherHold",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerConfirmation.applyVerifiedDecision",
      "businessDate": "2026-10-26",
      "reason": "采用同意但保留管理冻结",
      "payload": {
        "case": {
          "id": "DEMO-CASE-otherHold",
          "expectedVersion": "3"
        },
        "verificationId": "DEMO-RESPONSE-REPORT-otherHold"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-otherHold",
      "reportId": "DEMO-RESPONSE-REPORT-otherHold",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": [
        {
          "id": "DEMO-HOLD-MANAGEMENT-otherHold",
          "reasonKind": "management",
          "verificationId": null
        }
      ]
    },
    "intentDigest": "0977fe43f0cab63f28ecbca29ceb1f18a0956a1ede5c7f92631ed34e888144cf",
    "dependencyDigest": "ff2c148e64e37169c7b4e244be891e652301fe16fd8c31116040744e20f2d8b1",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-otherHold",
        "packageId": "DEMO-PACKAGE-otherHold",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "suspended",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-otherHold"
      },
      "control": {
        "id": "DEMO-CONTROL-otherHold",
        "authorityRevisionId": "DEMO-AUTHORITY-otherHold",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-otherHold"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-otherHold",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-otherHold",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-otherHold",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-otherHold",
        "result": "passed",
        "kind": "response_binding",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-otherHold",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-otherHold"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": [
        {
          "id": "DEMO-HOLD-MANAGEMENT-otherHold",
          "reasonKind": "management",
          "title": "合同范围待管理复核",
          "open": true
        }
      ]
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-otherHold"
  },
  "applyAdverse": {
    "id": "DEMO-INDEPENDENT-APPROVAL-applyAdverse",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerConfirmation.applyVerifiedDecision",
      "businessDate": "2026-10-26",
      "reason": "存在另一条待处置信号",
      "payload": {
        "case": {
          "id": "DEMO-CASE-applyAdverse",
          "expectedVersion": "3"
        },
        "verificationId": "DEMO-RESPONSE-REPORT-applyAdverse"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-applyAdverse",
      "reportId": "DEMO-RESPONSE-REPORT-applyAdverse",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": [
        {
          "id": "DEMO-HOLD-OTHER-applyAdverse",
          "reasonKind": "verified_adverse",
          "verificationId": "DEMO-OTHER-VERIFICATION"
        }
      ]
    },
    "intentDigest": "1548c68224dcd2aa45df8b071ec8d93c84858e14024cb226eb4b94ff6116ae8c",
    "dependencyDigest": "2eee8a3da094e115850ad9a1b8fe89cc730dcafffd62951d4c8c1569202066ac",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-applyAdverse",
        "packageId": "DEMO-PACKAGE-applyAdverse",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "suspended",
        "currentFactId": "DEMO-FACT-OLD-applyAdverse",
        "currentSequenceNo": 1,
        "currentDecision": "accepted",
        "pendingAdverseSummary": true,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-applyAdverse"
      },
      "control": {
        "id": "DEMO-CONTROL-applyAdverse",
        "authorityRevisionId": "DEMO-AUTHORITY-applyAdverse",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-applyAdverse"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-applyAdverse",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-applyAdverse",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-applyAdverse",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "撤销此前对CG-60第四版的同意。",
        "verificationResult": "passed",
        "qualifiedDecision": "revoked",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-applyAdverse",
        "result": "passed",
        "kind": "response_binding",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-applyAdverse",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-applyAdverse"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": [
        {
          "id": "DEMO-HOLD-OTHER-applyAdverse",
          "reasonKind": "verified_adverse",
          "title": "另一条客户撤销尚未处置",
          "verificationId": "DEMO-OTHER-VERIFICATION",
          "open": true
        }
      ]
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-applyAdverse"
  },
  "stale": {
    "id": "DEMO-INDEPENDENT-APPROVAL-stale",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerConfirmation.applyVerifiedDecision",
      "businessDate": "2026-10-26",
      "reason": "原批准对应旧案件版本",
      "payload": {
        "case": {
          "id": "DEMO-CASE-stale",
          "expectedVersion": "3"
        },
        "verificationId": "DEMO-RESPONSE-REPORT-stale"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-stale",
      "reportId": "DEMO-RESPONSE-REPORT-stale",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": []
    },
    "intentDigest": "b7e854c2ae171176423b2440bc1e0ce9b67d9a85db950d77617a6ef4339d7c4d",
    "dependencyDigest": "3be577b5ac9e7bb9fd774ec9ba65b69ca860f1852ebe7f8d44771c7a6e47686b",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-stale",
        "packageId": "DEMO-PACKAGE-stale",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "verification_pending",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-stale"
      },
      "control": {
        "id": "DEMO-CONTROL-stale",
        "authorityRevisionId": "DEMO-AUTHORITY-stale",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-stale"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-stale",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-stale",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-stale",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-stale",
        "result": "passed",
        "kind": "response_binding",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-stale",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-stale"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-stale"
  },
  "revoked": {
    "id": "DEMO-INDEPENDENT-APPROVAL-revoked",
    "status": "revoked",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerConfirmation.applyVerifiedDecision",
      "businessDate": "2026-10-26",
      "reason": "原独立批准已撤销",
      "payload": {
        "case": {
          "id": "DEMO-CASE-revoked",
          "expectedVersion": "3"
        },
        "verificationId": "DEMO-RESPONSE-REPORT-revoked"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-revoked",
      "reportId": "DEMO-RESPONSE-REPORT-revoked",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": []
    },
    "intentDigest": "713ad431ed0be986025155dc41ed98f5bbee61e4677c080f8b8fd7990c2b68ba",
    "dependencyDigest": "8d1b3ee327ab1094ab32c40971a416109e8a79ae7e5919f36f8b7574898719e6",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-revoked",
        "packageId": "DEMO-PACKAGE-revoked",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "verification_pending",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-revoked"
      },
      "control": {
        "id": "DEMO-CONTROL-revoked",
        "authorityRevisionId": "DEMO-AUTHORITY-revoked",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-revoked"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-revoked",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-revoked",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-revoked",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-revoked",
        "result": "passed",
        "kind": "response_binding",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-revoked",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-revoked"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-revoked"
  },
  "missing": {
    "id": "DEMO-INDEPENDENT-APPROVAL-missing",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerConfirmation.applyVerifiedDecision",
      "businessDate": "2026-10-26",
      "reason": "当前来源读取不完整",
      "payload": {
        "case": {
          "id": "DEMO-CASE-missing",
          "expectedVersion": "3"
        },
        "verificationId": "DEMO-RESPONSE-REPORT-missing"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-missing",
      "reportId": "DEMO-RESPONSE-REPORT-missing",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": []
    },
    "intentDigest": "17431941b0b3aa533782c2374b69e56eeea36206877acc75e9587d7650b25954",
    "dependencyDigest": "5aef11c74da5c09be5ed89ed69c0c7df5ed01ef1cc7fea44730d7be8a12c553a",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-missing",
        "packageId": "DEMO-PACKAGE-missing",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "verification_pending",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-missing"
      },
      "control": {
        "id": "DEMO-CONTROL-missing",
        "authorityRevisionId": "DEMO-AUTHORITY-missing",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-missing"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-missing",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": false,
        "reportRevision": "DEMO-RESPONSE-REPORT-missing",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-missing",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-missing",
        "result": "passed",
        "kind": "response_binding",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-missing",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-missing"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-missing"
  },
  "case-suspend": {
    "id": "DEMO-INDEPENDENT-APPROVAL-case-suspend",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerConfirmation.changeCaseAvailability",
      "businessDate": "2026-10-26",
      "reason": "按管理原因暂停案件",
      "payload": {
        "action": "suspend",
        "case": {
          "id": "DEMO-CASE-case-suspend",
          "expectedVersion": "3"
        },
        "evidenceRevisionIds": [
          "DEMO-MANAGEMENT-EVIDENCE-case-suspend"
        ]
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-case-suspend",
      "reportId": "DEMO-RESPONSE-REPORT-case-suspend",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": []
    },
    "intentDigest": "c6d612629d974cfc5edf74105641b1f98e1e9d84891d009240fb3e59861613d8",
    "dependencyDigest": "8aa439006b9652a34d964d1cd708519abde5dc642a73caaf830c79508755025d",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-case-suspend",
        "packageId": "DEMO-PACKAGE-case-suspend",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "confirmed",
        "currentFactId": "DEMO-FACT-case-suspend",
        "currentSequenceNo": 1,
        "currentDecision": "accepted",
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-case-suspend"
      },
      "control": {
        "id": "DEMO-CONTROL-case-suspend",
        "authorityRevisionId": "DEMO-AUTHORITY-case-suspend",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-case-suspend"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-case-suspend",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-case-suspend",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-case-suspend",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-case-suspend",
        "result": "passed",
        "kind": "response_binding",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-case-suspend",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-case-suspend"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-case-suspend"
  },
  "case-release_hold": {
    "id": "DEMO-INDEPENDENT-APPROVAL-case-release_hold",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerConfirmation.changeCaseAvailability",
      "businessDate": "2026-10-26",
      "reason": "解除指定管理冻结",
      "payload": {
        "action": "release_hold",
        "case": {
          "id": "DEMO-CASE-case-release_hold",
          "expectedVersion": "3"
        },
        "holdId": "DEMO-HOLD-1-case-release_hold"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-case-release_hold",
      "reportId": "DEMO-RESPONSE-REPORT-case-release_hold",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": [
        {
          "id": "DEMO-HOLD-1-case-release_hold",
          "reasonKind": "management",
          "verificationId": "DEMO-RESPONSE-REPORT-case-release_hold"
        },
        {
          "id": "DEMO-HOLD-2-case-release_hold",
          "reasonKind": "management",
          "verificationId": null
        }
      ]
    },
    "intentDigest": "bbba23abb15c1f5b81c091bf85375ce536805b0b76921387eda75df21c147bd5",
    "dependencyDigest": "803471488a6e324330a50c8467df3be518b6e326fa0f8874050694c92a8ec1a3",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-case-release_hold",
        "packageId": "DEMO-PACKAGE-case-release_hold",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "suspended",
        "currentFactId": "DEMO-FACT-case-release_hold",
        "currentSequenceNo": 1,
        "currentDecision": "accepted",
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-case-release_hold"
      },
      "control": {
        "id": "DEMO-CONTROL-case-release_hold",
        "authorityRevisionId": "DEMO-AUTHORITY-case-release_hold",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-case-release_hold"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-case-release_hold",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-case-release_hold",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-case-release_hold",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-case-release_hold",
        "result": "passed",
        "kind": "response_binding",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-case-release_hold",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-case-release_hold"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": [
        {
          "id": "DEMO-HOLD-1-case-release_hold",
          "reasonKind": "management",
          "title": "图纸范围复核",
          "verificationId": "DEMO-RESPONSE-REPORT-case-release_hold",
          "open": true
        },
        {
          "id": "DEMO-HOLD-2-case-release_hold",
          "reasonKind": "management",
          "title": "另一条合同范围复核",
          "open": true
        }
      ]
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-case-release_hold"
  },
  "case-invalidate_verification": {
    "id": "DEMO-INDEPENDENT-APPROVAL-case-invalidate_verification",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerConfirmation.changeCaseAvailability",
      "businessDate": "2026-10-26",
      "reason": "纠正一条错误核验",
      "payload": {
        "action": "invalidate_verification",
        "case": {
          "id": "DEMO-CASE-case-invalidate_verification",
          "expectedVersion": "3"
        },
        "holdId": "DEMO-HOLD-1-case-invalidate_verification",
        "verificationId": "DEMO-RESPONSE-REPORT-case-invalidate_verification",
        "correctingVerificationId": "DEMO-CORRECTING-VERIFICATION-case-invalidate_verification",
        "correctingObservationId": "DEMO-CORRECTING-OBSERVATION-case-invalidate_verification"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-case-invalidate_verification",
      "reportId": "DEMO-RESPONSE-REPORT-case-invalidate_verification",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": {
        "observationId": "DEMO-CORRECTING-OBSERVATION-case-invalidate_verification",
        "verificationId": "DEMO-CORRECTING-VERIFICATION-case-invalidate_verification",
        "caseId": "DEMO-CASE-case-invalidate_verification",
        "packageId": "DEMO-PACKAGE-case-invalidate_verification",
        "reportResult": "passed",
        "purpose": "证明原核验错误地使用另一包装版本",
        "originalEvidence": {
          "id": "DEMO-CORRECTING-PACKING-EVIDENCE-case-invalidate_verification",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "conditionEvaluations": [],
      "conditions": [],
      "holds": [
        {
          "id": "DEMO-HOLD-1-case-invalidate_verification",
          "reasonKind": "verified_adverse",
          "verificationId": "DEMO-RESPONSE-REPORT-case-invalidate_verification"
        },
        {
          "id": "DEMO-HOLD-2-case-invalidate_verification",
          "reasonKind": "management",
          "verificationId": null
        }
      ]
    },
    "intentDigest": "6263f9221a10e961937bde68230fb9771d8f2f8720633594c99d185b4fdbb0b0",
    "dependencyDigest": "347029217f236f577d2f1622d7a3949971c2e45adbbe9ef2858eb01849690cf9",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-case-invalidate_verification",
        "packageId": "DEMO-PACKAGE-case-invalidate_verification",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "suspended",
        "currentFactId": "DEMO-FACT-case-invalidate_verification",
        "currentSequenceNo": 1,
        "currentDecision": "accepted",
        "pendingAdverseSummary": true,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-case-invalidate_verification"
      },
      "control": {
        "id": "DEMO-CONTROL-case-invalidate_verification",
        "authorityRevisionId": "DEMO-AUTHORITY-case-invalidate_verification",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-case-invalidate_verification"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-case-invalidate_verification",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-case-invalidate_verification",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-case-invalidate_verification",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z",
        "correction": {
          "observationId": "DEMO-CORRECTING-OBSERVATION-case-invalidate_verification",
          "verificationId": "DEMO-CORRECTING-VERIFICATION-case-invalidate_verification",
          "caseId": "DEMO-CASE-case-invalidate_verification",
          "packageId": "DEMO-PACKAGE-case-invalidate_verification",
          "reportResult": "passed",
          "purpose": "证明原核验错误地使用另一包装版本",
          "originalEvidence": {
            "id": "DEMO-CORRECTING-PACKING-EVIDENCE-case-invalidate_verification",
            "sha256": "abababababababababababababababababababababababababababababababab"
          }
        }
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-case-invalidate_verification",
        "result": "passed",
        "kind": "response_binding",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-case-invalidate_verification",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-case-invalidate_verification"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": [
        {
          "id": "DEMO-HOLD-1-case-invalidate_verification",
          "reasonKind": "verified_adverse",
          "title": "错误包关联产生的不利核验",
          "verificationId": "DEMO-RESPONSE-REPORT-case-invalidate_verification",
          "open": true
        },
        {
          "id": "DEMO-HOLD-2-case-invalidate_verification",
          "reasonKind": "management",
          "title": "另一条合同范围复核",
          "open": true
        }
      ]
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-case-invalidate_verification"
  },
  "case-supersede": {
    "id": "DEMO-INDEPENDENT-APPROVAL-case-supersede",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerConfirmation.changeCaseAvailability",
      "businessDate": "2026-10-26",
      "reason": "由已核准的新包替代",
      "payload": {
        "action": "supersede",
        "case": {
          "id": "DEMO-CASE-case-supersede",
          "expectedVersion": "3"
        },
        "successorPackageId": "DEMO-SUCCESSOR-PACKAGE-case-supersede"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-case-supersede",
      "reportId": "DEMO-RESPONSE-REPORT-case-supersede",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": {
        "id": "DEMO-SUCCESSOR-PACKAGE-case-supersede",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "specRevisionId": "DEMO-SPEC-REV5",
        "state": "awaiting_response",
        "customerReviewDigest": "3434343434343434343434343434343434343434343434343434343434343434",
        "scope": "同客户CG-60规格，替代旧图纸审核包"
      },
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": []
    },
    "intentDigest": "3ce33a475143c9d4bec4c6eab531f5838f7adfcea77d03e72e2db88bb4f68a3f",
    "dependencyDigest": "c16d57eeaf94d65fcc487595a752210a664c6ca2dcfc66684f8568d647b18dfa",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-case-supersede",
        "packageId": "DEMO-PACKAGE-case-supersede",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "confirmed",
        "currentFactId": "DEMO-FACT-case-supersede",
        "currentSequenceNo": 1,
        "currentDecision": "accepted",
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-case-supersede"
      },
      "control": {
        "id": "DEMO-CONTROL-case-supersede",
        "authorityRevisionId": "DEMO-AUTHORITY-case-supersede",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-case-supersede"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-case-supersede",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-case-supersede",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-case-supersede",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z",
        "successor": {
          "id": "DEMO-SUCCESSOR-PACKAGE-case-supersede",
          "customerId": "DEMO-CUSTOMER-MORNING",
          "legalEntityId": "DEMO-LEGAL-NORTH",
          "specRevisionId": "DEMO-SPEC-REV5",
          "state": "awaiting_response",
          "customerReviewDigest": "3434343434343434343434343434343434343434343434343434343434343434",
          "scope": "同客户CG-60规格，替代旧图纸审核包"
        }
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-case-supersede",
        "result": "passed",
        "kind": "response_binding",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-case-supersede",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-case-supersede"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-case-supersede"
  },
  "case-discharge_all_conditions": {
    "id": "DEMO-INDEPENDENT-APPROVAL-case-discharge_all_conditions",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerConfirmation.changeCaseAvailability",
      "businessDate": "2026-10-26",
      "reason": "全部条件已满足后重算",
      "payload": {
        "action": "discharge_all_conditions",
        "case": {
          "id": "DEMO-CASE-case-discharge_all_conditions",
          "expectedVersion": "3"
        },
        "targetSpecRevisionId": "DEMO-SPEC-REV4",
        "evaluationIds": [
          "DEMO-PRIOR-CONDITION-EVALUATION-case-discharge_all_conditions-1",
          "DEMO-PRIOR-CONDITION-EVALUATION-case-discharge_all_conditions-2"
        ]
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-case-discharge_all_conditions",
      "reportId": "DEMO-RESPONSE-REPORT-case-discharge_all_conditions",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [
        {
          "id": "DEMO-PRIOR-CONDITION-EVALUATION-case-discharge_all_conditions-1",
          "conditionId": "DEMO-COND-DIMENSION-case-discharge_all_conditions",
          "targetSpecRevisionId": "DEMO-SPEC-REV4",
          "result": "satisfied",
          "capture": {
            "id": "DEMO-PRIOR-CONDITION-case-discharge_all_conditions-1",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "schemaRevisionId": "DEMO-SCHEMA-PRIOR-CONDITION-case-discharge_all_conditions-1"
          },
          "expiresAt": "2026-11-01T00:00:00.000000Z"
        },
        {
          "id": "DEMO-PRIOR-CONDITION-EVALUATION-case-discharge_all_conditions-2",
          "conditionId": "DEMO-COND-PACKING-case-discharge_all_conditions",
          "targetSpecRevisionId": "DEMO-SPEC-REV4",
          "result": "satisfied",
          "capture": {
            "id": "DEMO-PRIOR-CONDITION-case-discharge_all_conditions-2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "schemaRevisionId": "DEMO-SCHEMA-PRIOR-CONDITION-case-discharge_all_conditions-2"
          },
          "expiresAt": "2026-11-01T00:00:00.000000Z"
        }
      ],
      "conditions": [
        {
          "id": "DEMO-COND-DIMENSION-case-discharge_all_conditions",
          "result": "satisfied"
        },
        {
          "id": "DEMO-COND-PACKING-case-discharge_all_conditions",
          "result": "satisfied"
        }
      ],
      "holds": []
    },
    "intentDigest": "55452c5a9195a446aafd915505867a26b8b81aed2a2062e95b836b5e6fbab347",
    "dependencyDigest": "e9653a6d1ad27762b6d5a2230f9b52d819565e12f5cc3d7d0c3b5bb6bb793670",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-case-discharge_all_conditions",
        "packageId": "DEMO-PACKAGE-case-discharge_all_conditions",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "condition_pending",
        "currentFactId": "DEMO-FACT-case-discharge_all_conditions",
        "currentSequenceNo": 1,
        "currentDecision": "conditional",
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-case-discharge_all_conditions"
      },
      "control": {
        "id": "DEMO-CONTROL-case-discharge_all_conditions",
        "authorityRevisionId": "DEMO-AUTHORITY-case-discharge_all_conditions",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-case-discharge_all_conditions"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-case-discharge_all_conditions",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-case-discharge_all_conditions",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-case-discharge_all_conditions",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [
          {
            "id": "DEMO-COND-DIMENSION-case-discharge_all_conditions",
            "title": "成品宽度不大于60毫米",
            "kind": "field_compare",
            "locator": "客户邮件第2段",
            "evidence": "第四版正式规格宽度60毫米",
            "result": "satisfied"
          },
          {
            "id": "DEMO-COND-PACKING-case-discharge_all_conditions",
            "title": "客户另行认可包装标识",
            "kind": "customer_followup",
            "locator": "客户邮件第3段",
            "evidence": "后续客户认可事实已独立核实",
            "result": "satisfied"
          }
        ],
        "originalMessage": "同意图纸，但须宽度不大于60毫米，并另行确认包装标识。",
        "verificationResult": "passed",
        "qualifiedDecision": "conditional",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z",
        "conditionEvaluations": [
          {
            "id": "DEMO-PRIOR-CONDITION-EVALUATION-case-discharge_all_conditions-1",
            "conditionId": "DEMO-COND-DIMENSION-case-discharge_all_conditions",
            "targetSpecRevisionId": "DEMO-SPEC-REV4",
            "result": "satisfied",
            "capture": {
              "id": "DEMO-PRIOR-CONDITION-case-discharge_all_conditions-1",
              "sha256": "abababababababababababababababababababababababababababababababab",
              "schemaRevisionId": "DEMO-SCHEMA-PRIOR-CONDITION-case-discharge_all_conditions-1"
            },
            "expiresAt": "2026-11-01T00:00:00.000000Z"
          },
          {
            "id": "DEMO-PRIOR-CONDITION-EVALUATION-case-discharge_all_conditions-2",
            "conditionId": "DEMO-COND-PACKING-case-discharge_all_conditions",
            "targetSpecRevisionId": "DEMO-SPEC-REV4",
            "result": "satisfied",
            "capture": {
              "id": "DEMO-PRIOR-CONDITION-case-discharge_all_conditions-2",
              "sha256": "abababababababababababababababababababababababababababababababab",
              "schemaRevisionId": "DEMO-SCHEMA-PRIOR-CONDITION-case-discharge_all_conditions-2"
            },
            "expiresAt": "2026-11-01T00:00:00.000000Z"
          }
        ]
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-case-discharge_all_conditions",
        "result": "passed",
        "kind": "response_binding",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-case-discharge_all_conditions",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-case-discharge_all_conditions"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-case-discharge_all_conditions"
  },
  "activate": {
    "id": "DEMO-INDEPENDENT-APPROVAL-activate",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerAuthority.activate",
      "businessDate": "2026-10-26",
      "reason": "独立启用已核证授权",
      "payload": {
        "control": {
          "id": "DEMO-CONTROL-activate",
          "expectedVersion": "2"
        },
        "qualificationVerificationId": "DEMO-RESPONSE-REPORT-activate",
        "expectedCaptureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-activate",
      "reportId": "DEMO-RESPONSE-REPORT-activate",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": []
    },
    "intentDigest": "8be5920da676dffddc48003d87545e6d47f930994af15d29ab8915bfcae31b03",
    "dependencyDigest": "c1e92d72f776cd82746b645fdea597458967e79e6f09f53f09d7d49285fa9040",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-activate",
        "packageId": "DEMO-PACKAGE-activate",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "verification_pending",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-activate"
      },
      "control": {
        "id": "DEMO-CONTROL-activate",
        "authorityRevisionId": "DEMO-AUTHORITY-activate",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-activate"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-activate",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-activate",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-activate",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-activate",
        "result": "passed",
        "kind": "authority_qualification",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-activate",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-activate"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-activate"
  },
  "wrongPurpose": {
    "id": "DEMO-INDEPENDENT-APPROVAL-wrongPurpose",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerAuthority.activate",
      "businessDate": "2026-10-26",
      "reason": "撤销报告不能用于启用",
      "payload": {
        "control": {
          "id": "DEMO-CONTROL-wrongPurpose",
          "expectedVersion": "2"
        },
        "qualificationVerificationId": "DEMO-RESPONSE-REPORT-wrongPurpose",
        "expectedCaptureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-wrongPurpose",
      "reportId": "DEMO-RESPONSE-REPORT-wrongPurpose",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "authority_revocation",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": []
    },
    "intentDigest": "818f544b87fc720b1c91ab6ac9194d716bb1eb8dc806b42443a7473ceb662d0c",
    "dependencyDigest": "dc2b7408a0d1bc57e319557f1cc6af51dd4521565cd30cb08163bd5c9ceefed6",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-wrongPurpose",
        "packageId": "DEMO-PACKAGE-wrongPurpose",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "verification_pending",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-wrongPurpose"
      },
      "control": {
        "id": "DEMO-CONTROL-wrongPurpose",
        "authorityRevisionId": "DEMO-AUTHORITY-wrongPurpose",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-wrongPurpose"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-wrongPurpose",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-wrongPurpose",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-wrongPurpose",
        "authorityActive": true,
        "authorityPurpose": "authority_revocation",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-wrongPurpose",
        "result": "passed",
        "kind": "authority_qualification",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-wrongPurpose",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-wrongPurpose"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-wrongPurpose"
  },
  "authority-suspend": {
    "id": "DEMO-INDEPENDENT-APPROVAL-authority-suspend",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerAuthority.changeAvailability",
      "businessDate": "2026-10-26",
      "reason": "暂停代表授权",
      "payload": {
        "action": "suspend",
        "control": {
          "id": "DEMO-CONTROL-authority-suspend",
          "expectedVersion": "2"
        },
        "evidenceRevisionIds": [
          "DEMO-AUTH-MANAGEMENT-authority-suspend"
        ]
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-authority-suspend",
      "reportId": "DEMO-RESPONSE-REPORT-authority-suspend",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": []
    },
    "intentDigest": "8d822625065bda3bd0e93788af9147ecd229dcc9190c0e59f43618683e4c1bb5",
    "dependencyDigest": "a33777a84dd82cda39d4fe156314a3678bce395999921b1cd772ec34cd4a5a33",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-authority-suspend",
        "packageId": "DEMO-PACKAGE-authority-suspend",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "verification_pending",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-authority-suspend"
      },
      "control": {
        "id": "DEMO-CONTROL-authority-suspend",
        "authorityRevisionId": "DEMO-AUTHORITY-authority-suspend",
        "version": "2",
        "state": "active",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-authority-suspend"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-authority-suspend",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-authority-suspend",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-authority-suspend",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-authority-suspend",
        "result": "passed",
        "kind": "authority_qualification",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-authority-suspend",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-authority-suspend"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-authority-suspend"
  },
  "authority-release_hold": {
    "id": "DEMO-INDEPENDENT-APPROVAL-authority-release_hold",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerAuthority.changeAvailability",
      "businessDate": "2026-10-26",
      "reason": "解除指定授权冻结",
      "payload": {
        "action": "release_hold",
        "control": {
          "id": "DEMO-CONTROL-authority-release_hold",
          "expectedVersion": "2"
        },
        "holdId": "DEMO-AUTH-HOLD-1-authority-release_hold",
        "qualificationVerificationId": "DEMO-RESPONSE-REPORT-authority-release_hold"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-authority-release_hold",
      "reportId": "DEMO-RESPONSE-REPORT-authority-release_hold",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": [
        {
          "id": "DEMO-AUTH-HOLD-1-authority-release_hold",
          "reasonKind": "management",
          "verificationId": null
        }
      ]
    },
    "intentDigest": "9fe9605cf71a24af8c9df267c641d222008e623a70835b3db4e59f2b9f0a724a",
    "dependencyDigest": "4584b7ce8b2d0e4969c1912fde3c57f7ed99ee52d3be41734aca3ce38fcd329b",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-authority-release_hold",
        "packageId": "DEMO-PACKAGE-authority-release_hold",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "verification_pending",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-authority-release_hold"
      },
      "control": {
        "id": "DEMO-CONTROL-authority-release_hold",
        "authorityRevisionId": "DEMO-AUTHORITY-authority-release_hold",
        "version": "2",
        "state": "suspended",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-authority-release_hold"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-authority-release_hold",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-authority-release_hold",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-authority-release_hold",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-authority-release_hold",
        "result": "passed",
        "kind": "authority_qualification",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-authority-release_hold",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-authority-release_hold"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": [
        {
          "id": "DEMO-AUTH-HOLD-1-authority-release_hold",
          "reasonKind": "management",
          "title": "代表证件复核",
          "open": true
        }
      ]
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-authority-release_hold"
  },
  "authority-revoke": {
    "id": "DEMO-INDEPENDENT-APPROVAL-authority-revoke",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerAuthority.changeAvailability",
      "businessDate": "2026-10-26",
      "reason": "按已核实撤销停止新回应",
      "payload": {
        "action": "revoke",
        "control": {
          "id": "DEMO-CONTROL-authority-revoke",
          "expectedVersion": "2"
        },
        "verificationId": "DEMO-RESPONSE-REPORT-authority-revoke"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-authority-revoke",
      "reportId": "DEMO-RESPONSE-REPORT-authority-revoke",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "authority_revocation",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": []
    },
    "intentDigest": "610194a822587d5fd80872f24577d9f77727f02176c01d0231948a356f89a85c",
    "dependencyDigest": "b3218d9bd0831ee35a0cba99db0c4963dd8d1d17b0f9f1ec32527432849eb6f3",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-authority-revoke",
        "packageId": "DEMO-PACKAGE-authority-revoke",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "verification_pending",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-authority-revoke"
      },
      "control": {
        "id": "DEMO-CONTROL-authority-revoke",
        "authorityRevisionId": "DEMO-AUTHORITY-authority-revoke",
        "version": "2",
        "state": "active",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-authority-revoke"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-authority-revoke",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-authority-revoke",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-authority-revoke",
        "authorityActive": true,
        "authorityPurpose": "authority_revocation",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-authority-revoke",
        "result": "passed",
        "kind": "authority_qualification",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-authority-revoke",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-authority-revoke"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-authority-revoke"
  },
  "authority-supersede": {
    "id": "DEMO-INDEPENDENT-APPROVAL-authority-supersede",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerAuthority.changeAvailability",
      "businessDate": "2026-10-26",
      "reason": "由新授权声明替代",
      "payload": {
        "action": "supersede",
        "control": {
          "id": "DEMO-CONTROL-authority-supersede",
          "expectedVersion": "2"
        },
        "verificationId": "DEMO-RESPONSE-REPORT-authority-supersede",
        "successorAuthorityRevisionId": "DEMO-AUTHORITY-SUCCESSOR-authority-supersede"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-authority-supersede",
      "reportId": "DEMO-RESPONSE-REPORT-authority-supersede",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "authority_replacement",
      "successor": {
        "id": "DEMO-AUTHORITY-SUCCESSOR-authority-supersede",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "state": "active",
        "principal": "李明",
        "scope": "同客户CG-60规格确认与撤销",
        "revisionNo": 2,
        "verificationId": "DEMO-AUTH-REPLACEMENT-VERIFIED-authority-supersede"
      },
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": []
    },
    "intentDigest": "ec970b96ce2e880e8bad32f4cfa75c130ca6e5edfe5691a3c4b51e84a0e2b568",
    "dependencyDigest": "1f2fd38298719dba86dba77c6e61fc4359864c9c1f6f096782911638bd78dd00",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-authority-supersede",
        "packageId": "DEMO-PACKAGE-authority-supersede",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "verification_pending",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-authority-supersede"
      },
      "control": {
        "id": "DEMO-CONTROL-authority-supersede",
        "authorityRevisionId": "DEMO-AUTHORITY-authority-supersede",
        "version": "2",
        "state": "active",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-authority-supersede"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-authority-supersede",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-authority-supersede",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-authority-supersede",
        "authorityActive": true,
        "authorityPurpose": "authority_replacement",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "passed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z",
        "successor": {
          "id": "DEMO-AUTHORITY-SUCCESSOR-authority-supersede",
          "customerId": "DEMO-CUSTOMER-MORNING",
          "legalEntityId": "DEMO-LEGAL-NORTH",
          "state": "active",
          "principal": "李明",
          "scope": "同客户CG-60规格确认与撤销",
          "revisionNo": 2,
          "verificationId": "DEMO-AUTH-REPLACEMENT-VERIFIED-authority-supersede"
        }
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-authority-supersede",
        "result": "passed",
        "kind": "authority_qualification",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-authority-supersede",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-authority-supersede"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-authority-supersede"
  },
  "authority-reject": {
    "id": "DEMO-INDEPENDENT-APPROVAL-authority-reject",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:00:00.000000Z",
    "intent": {
      "command": "customerAuthority.changeAvailability",
      "businessDate": "2026-10-26",
      "reason": "拒绝不成立的授权声明",
      "payload": {
        "action": "reject",
        "control": {
          "id": "DEMO-CONTROL-authority-reject",
          "expectedVersion": "2"
        },
        "verificationId": "DEMO-RESPONSE-REPORT-authority-reject"
      }
    },
    "dependency": {
      "customer": "DEMO-CUSTOMER-MORNING",
      "legalEntity": "DEMO-LEGAL-NORTH",
      "sourceRevision": "DEMO-CURRENT-SOURCE-authority-reject",
      "reportId": "DEMO-RESPONSE-REPORT-authority-reject",
      "captureDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
      "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
      "formalSpec": "DEMO-SPEC-REV4",
      "expiresAt": "2026-12-01T00:00:00.000000Z",
      "authorityPurpose": "grant_binding",
      "successor": null,
      "correction": null,
      "conditionEvaluations": [],
      "conditions": [],
      "holds": []
    },
    "intentDigest": "f0f89002c3b5e7ba20902f4c3bf7fd10515bf505aba240d4255da524acd5843b",
    "dependencyDigest": "7b57c60cade4733a4c40e741d849ae94ce9bdc730c68338c59347146e3fc9dfc",
    "sourceCapture": {
      "case": {
        "id": "DEMO-CASE-authority-reject",
        "packageId": "DEMO-PACKAGE-authority-reject",
        "customerId": "DEMO-CUSTOMER-MORNING",
        "legalEntityId": "DEMO-LEGAL-NORTH",
        "version": "3",
        "state": "verification_pending",
        "currentFactId": null,
        "currentSequenceNo": null,
        "currentDecision": null,
        "pendingAdverseSummary": false,
        "lastResolutionId": "DEMO-RESOLUTION-PREV-authority-reject"
      },
      "control": {
        "id": "DEMO-CONTROL-authority-reject",
        "authorityRevisionId": "DEMO-AUTHORITY-authority-reject",
        "version": "2",
        "state": "pending",
        "lastResolutionId": "DEMO-AUTH-RESOLUTION-PREV-authority-reject"
      },
      "source": {
        "customer": "晨光幕墙有限公司",
        "legalEntity": "北辰铝业有限公司",
        "item": "隔热型材 CG-60",
        "spec": {
          "id": "DEMO-SPEC-CG60",
          "expectedVersion": "4"
        },
        "formalSpecRevisionId": "DEMO-SPEC-REV4",
        "policy": {
          "id": "DEMO-CONFIRM-POLICY",
          "expectedVersion": "6"
        },
        "algorithm": {
          "id": "DEMO-CONFIRM-ALGORITHM",
          "expectedVersion": "3"
        },
        "authorityRevisionId": "DEMO-AUTHORITY-authority-reject",
        "contact": "李明 · 客户工程代表",
        "scope": "晨光幕墙 / CG-60规格 / 确认与撤销",
        "qualifiedAt": "2026-10-23T01:00:00.000000Z",
        "respondedAt": "2026-10-25T01:30:00.000000Z",
        "receivedAt": "2026-10-25T02:00:00.000000Z",
        "expiresAt": "2026-12-01T00:00:00.000000Z",
        "complete": true,
        "reportRevision": "DEMO-RESPONSE-REPORT-authority-reject",
        "dependencyRevision": "DEMO-CURRENT-SOURCE-authority-reject",
        "authorityActive": true,
        "authorityPurpose": "grant_binding",
        "projectionDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "authorityCapture": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "attachments": [
          {
            "id": "DEMO-DRAWING-CG60-R4",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "CG-60客户图纸 · 第四版",
            "ordinal": 1
          },
          {
            "id": "DEMO-PACKING-CG60-R2",
            "sha256": "abababababababababababababababababababababababababababababababab",
            "displayName": "包装要求 · 第二版",
            "ordinal": 2
          }
        ],
        "conditions": [],
        "originalMessage": "同意CG-60第四版图纸和包装要求。",
        "verificationResult": "failed",
        "qualifiedDecision": "accepted",
        "purpose": "工程正式版用于本客户后续订单",
        "reportExpiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "report": {
        "id": "DEMO-RESPONSE-REPORT-authority-reject",
        "result": "failed",
        "kind": "authority_qualification",
        "comparisonDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd",
        "archive": {
          "id": "DEMO-RESPONSE-CAPTURE-authority-reject",
          "sha256": "abababababababababababababababababababababababababababababababab",
          "schemaRevisionId": "DEMO-SCHEMA-RESPONSE-CAPTURE-authority-reject"
        },
        "expiresAt": "2026-11-01T00:00:00.000000Z"
      },
      "holds": []
    },
    "approvalVersion": "2",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-authority-reject"
  }
};
function freeze(x){if(x&&typeof x==="object"){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
export const approvalDocuments=freeze(records);
