// @ts-nocheck — 视觉稿移植（九十三节）
// Fixed independent synthetic original requests and approvals; UI cannot issue approval.
const requests={
  "apply": {
    "body": {
      "order": {
        "id": "DEMO-ORDER-apply",
        "expectedVersion": "20"
      },
      "lineChanges": [
        {
          "orderLine": {
            "id": "DEMO-LINE1-apply",
            "expectedVersion": "5"
          },
          "changeKind": "quantity",
          "newQuantity": {
            "value": "120",
            "uomId": "DEMO-UOM-PIECE"
          }
        }
      ],
      "customerEvidenceRevisionIds": [
        "DEMO-CUSTOMER-CHANGE-MAIL-apply"
      ],
      "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "impactPreviewRef": "DEMO-IMPACT-PREVIEW-apply",
      "commitmentChanges": [
        {
          "kind": "revise",
          "clientChangeKey": "KEEP-A",
          "orderLineId": "DEMO-LINE1-apply",
          "series": {
            "id": "DEMO-SERIES-A-apply",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-A-R2-apply",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": {
            "value": "80",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-15",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-apply",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "retire",
          "clientChangeKey": "RETIRE-B",
          "orderLineId": "DEMO-LINE1-apply",
          "series": {
            "id": "DEMO-SERIES-B-apply",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-B-R2-apply",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "retirementEvidence": {
            "documentRevisionId": "DEMO-RETIRE-B-apply",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "new",
          "clientBatchKey": "NEW-DECEMBER",
          "orderLineId": "DEMO-LINE1-apply",
          "quantity": {
            "value": "40",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-20",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-apply",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        }
      ],
      "changePolicyRevision": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "impactPreviewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-apply",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "digest": "034c8b9f4f4088d6c295aa907eb8ccb6141661f5b12250c577dfda12bd9f22fb",
    "archive": {
      "documentRevisionId": "DEMO-APPROVED-REQUEST-apply",
      "contentDigest": "034c8b9f4f4088d6c295aa907eb8ccb6141661f5b12250c577dfda12bd9f22fb"
    },
    "originalSchema": "chain436-business.1"
  },
  "newRequest": {
    "body": {
      "order": {
        "id": "DEMO-ORDER-newRequest",
        "expectedVersion": "20"
      },
      "lineChanges": [
        {
          "orderLine": {
            "id": "DEMO-LINE1-newRequest",
            "expectedVersion": "5"
          },
          "changeKind": "quantity",
          "newQuantity": {
            "value": "120",
            "uomId": "DEMO-UOM-PIECE"
          }
        }
      ],
      "customerEvidenceRevisionIds": [
        "DEMO-CUSTOMER-CHANGE-MAIL-newRequest"
      ],
      "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "impactPreviewRef": "DEMO-IMPACT-PREVIEW-newRequest",
      "commitmentChanges": [
        {
          "kind": "revise",
          "clientChangeKey": "KEEP-A",
          "orderLineId": "DEMO-LINE1-newRequest",
          "series": {
            "id": "DEMO-SERIES-A-newRequest",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-A-R2-newRequest",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": {
            "value": "80",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-15",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-newRequest",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "retire",
          "clientChangeKey": "RETIRE-B",
          "orderLineId": "DEMO-LINE1-newRequest",
          "series": {
            "id": "DEMO-SERIES-B-newRequest",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-B-R2-newRequest",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "retirementEvidence": {
            "documentRevisionId": "DEMO-RETIRE-B-newRequest",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "new",
          "clientBatchKey": "NEW-DECEMBER",
          "orderLineId": "DEMO-LINE1-newRequest",
          "quantity": {
            "value": "40",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-20",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-newRequest",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        }
      ],
      "changePolicyRevision": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "impactPreviewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-newRequest",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "digest": "1d469de587fa6beaa463fb232b4d4811d133d19a6920023ad5b02a27da37c1ce",
    "archive": {
      "documentRevisionId": "DEMO-APPROVED-REQUEST-newRequest",
      "contentDigest": "1d469de587fa6beaa463fb232b4d4811d133d19a6920023ad5b02a27da37c1ce"
    },
    "originalSchema": "chain436-business.1"
  },
  "stale": {
    "body": {
      "order": {
        "id": "DEMO-ORDER-stale",
        "expectedVersion": "20"
      },
      "lineChanges": [
        {
          "orderLine": {
            "id": "DEMO-LINE1-stale",
            "expectedVersion": "5"
          },
          "changeKind": "quantity",
          "newQuantity": {
            "value": "120",
            "uomId": "DEMO-UOM-PIECE"
          }
        }
      ],
      "customerEvidenceRevisionIds": [
        "DEMO-CUSTOMER-CHANGE-MAIL-stale"
      ],
      "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "impactPreviewRef": "DEMO-IMPACT-PREVIEW-stale",
      "commitmentChanges": [
        {
          "kind": "revise",
          "clientChangeKey": "KEEP-A",
          "orderLineId": "DEMO-LINE1-stale",
          "series": {
            "id": "DEMO-SERIES-A-stale",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-A-R2-stale",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": {
            "value": "80",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-15",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-stale",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "retire",
          "clientChangeKey": "RETIRE-B",
          "orderLineId": "DEMO-LINE1-stale",
          "series": {
            "id": "DEMO-SERIES-B-stale",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-B-R2-stale",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "retirementEvidence": {
            "documentRevisionId": "DEMO-RETIRE-B-stale",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "new",
          "clientBatchKey": "NEW-DECEMBER",
          "orderLineId": "DEMO-LINE1-stale",
          "quantity": {
            "value": "40",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-20",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-stale",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        }
      ],
      "changePolicyRevision": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "impactPreviewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-stale",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "digest": "9a7183ba222f99469043111cae6c222d455e9ad713dae0241e1f3e25ac51419d",
    "archive": {
      "documentRevisionId": "DEMO-APPROVED-REQUEST-stale",
      "contentDigest": "9a7183ba222f99469043111cae6c222d455e9ad713dae0241e1f3e25ac51419d"
    },
    "originalSchema": "chain436-business.1"
  },
  "newExecution": {
    "body": {
      "order": {
        "id": "DEMO-ORDER-newExecution",
        "expectedVersion": "20"
      },
      "lineChanges": [
        {
          "orderLine": {
            "id": "DEMO-LINE1-newExecution",
            "expectedVersion": "5"
          },
          "changeKind": "quantity",
          "newQuantity": {
            "value": "120",
            "uomId": "DEMO-UOM-PIECE"
          }
        }
      ],
      "customerEvidenceRevisionIds": [
        "DEMO-CUSTOMER-CHANGE-MAIL-newExecution"
      ],
      "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "impactPreviewRef": "DEMO-IMPACT-PREVIEW-newExecution",
      "commitmentChanges": [
        {
          "kind": "revise",
          "clientChangeKey": "KEEP-A",
          "orderLineId": "DEMO-LINE1-newExecution",
          "series": {
            "id": "DEMO-SERIES-A-newExecution",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-A-R2-newExecution",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": {
            "value": "80",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-15",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-newExecution",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "retire",
          "clientChangeKey": "RETIRE-B",
          "orderLineId": "DEMO-LINE1-newExecution",
          "series": {
            "id": "DEMO-SERIES-B-newExecution",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-B-R2-newExecution",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "retirementEvidence": {
            "documentRevisionId": "DEMO-RETIRE-B-newExecution",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "new",
          "clientBatchKey": "NEW-DECEMBER",
          "orderLineId": "DEMO-LINE1-newExecution",
          "quantity": {
            "value": "40",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-20",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-newExecution",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        }
      ],
      "changePolicyRevision": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "impactPreviewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-newExecution",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "digest": "f31c4a9a4542b7a2fa14e8761049d62cf880fb418940d9dc8675509827511e15",
    "archive": {
      "documentRevisionId": "DEMO-APPROVED-REQUEST-newExecution",
      "contentDigest": "f31c4a9a4542b7a2fa14e8761049d62cf880fb418940d9dc8675509827511e15"
    },
    "originalSchema": "chain436-business.1"
  },
  "customerHold": {
    "body": {
      "order": {
        "id": "DEMO-ORDER-customerHold",
        "expectedVersion": "20"
      },
      "lineChanges": [
        {
          "orderLine": {
            "id": "DEMO-LINE1-customerHold",
            "expectedVersion": "5"
          },
          "changeKind": "quantity",
          "newQuantity": {
            "value": "120",
            "uomId": "DEMO-UOM-PIECE"
          }
        }
      ],
      "customerEvidenceRevisionIds": [
        "DEMO-CUSTOMER-CHANGE-MAIL-customerHold"
      ],
      "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "impactPreviewRef": "DEMO-IMPACT-PREVIEW-customerHold",
      "commitmentChanges": [
        {
          "kind": "revise",
          "clientChangeKey": "KEEP-A",
          "orderLineId": "DEMO-LINE1-customerHold",
          "series": {
            "id": "DEMO-SERIES-A-customerHold",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-A-R2-customerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": {
            "value": "80",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-15",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-customerHold",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "retire",
          "clientChangeKey": "RETIRE-B",
          "orderLineId": "DEMO-LINE1-customerHold",
          "series": {
            "id": "DEMO-SERIES-B-customerHold",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-B-R2-customerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "retirementEvidence": {
            "documentRevisionId": "DEMO-RETIRE-B-customerHold",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "new",
          "clientBatchKey": "NEW-DECEMBER",
          "orderLineId": "DEMO-LINE1-customerHold",
          "quantity": {
            "value": "40",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-20",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-customerHold",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        }
      ],
      "changePolicyRevision": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "impactPreviewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-customerHold",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "digest": "6f23bd4270961ffca3e2ab687b08c48ed8ecff3b86b7f4eb5cf289a435f013bd",
    "archive": {
      "documentRevisionId": "DEMO-APPROVED-REQUEST-customerHold",
      "contentDigest": "6f23bd4270961ffca3e2ab687b08c48ed8ecff3b86b7f4eb5cf289a435f013bd"
    },
    "originalSchema": "chain436-business.1"
  },
  "engineeringHold": {
    "body": {
      "order": {
        "id": "DEMO-ORDER-engineeringHold",
        "expectedVersion": "20"
      },
      "lineChanges": [
        {
          "orderLine": {
            "id": "DEMO-LINE1-engineeringHold",
            "expectedVersion": "5"
          },
          "changeKind": "engineering",
          "newSpecRevisionId": "DEMO-SPEC-CG60-R5"
        }
      ],
      "customerEvidenceRevisionIds": [
        "DEMO-CUSTOMER-CHANGE-MAIL-engineeringHold"
      ],
      "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "impactPreviewRef": "DEMO-IMPACT-PREVIEW-engineeringHold",
      "commitmentChanges": [],
      "changePolicyRevision": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "impactPreviewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-engineeringHold",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "digest": "89b95fda2b7f7f332054ea3fb23a5cc4d7f09a2f68a68ec324e403146ef2c68c",
    "archive": {
      "documentRevisionId": "DEMO-APPROVED-REQUEST-engineeringHold",
      "contentDigest": "89b95fda2b7f7f332054ea3fb23a5cc4d7f09a2f68a68ec324e403146ef2c68c"
    },
    "originalSchema": "chain436-business.1"
  },
  "retireBlocked": {
    "body": {
      "order": {
        "id": "DEMO-ORDER-retireBlocked",
        "expectedVersion": "20"
      },
      "lineChanges": [
        {
          "orderLine": {
            "id": "DEMO-LINE1-retireBlocked",
            "expectedVersion": "5"
          },
          "changeKind": "quantity",
          "newQuantity": {
            "value": "120",
            "uomId": "DEMO-UOM-PIECE"
          }
        }
      ],
      "customerEvidenceRevisionIds": [
        "DEMO-CUSTOMER-CHANGE-MAIL-retireBlocked"
      ],
      "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "impactPreviewRef": "DEMO-IMPACT-PREVIEW-retireBlocked",
      "commitmentChanges": [
        {
          "kind": "revise",
          "clientChangeKey": "KEEP-A",
          "orderLineId": "DEMO-LINE1-retireBlocked",
          "series": {
            "id": "DEMO-SERIES-A-retireBlocked",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-A-R2-retireBlocked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": {
            "value": "80",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-15",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-retireBlocked",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "retire",
          "clientChangeKey": "RETIRE-B",
          "orderLineId": "DEMO-LINE1-retireBlocked",
          "series": {
            "id": "DEMO-SERIES-B-retireBlocked",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-B-R2-retireBlocked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "retirementEvidence": {
            "documentRevisionId": "DEMO-RETIRE-B-retireBlocked",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "new",
          "clientBatchKey": "NEW-DECEMBER",
          "orderLineId": "DEMO-LINE1-retireBlocked",
          "quantity": {
            "value": "40",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-20",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-retireBlocked",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        }
      ],
      "changePolicyRevision": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "impactPreviewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-retireBlocked",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "digest": "20a81502960e789c209a6ad2591d885706ffb19106207f773fbffd0eeeb3cb55",
    "archive": {
      "documentRevisionId": "DEMO-APPROVED-REQUEST-retireBlocked",
      "contentDigest": "20a81502960e789c209a6ad2591d885706ffb19106207f773fbffd0eeeb3cb55"
    },
    "originalSchema": "chain436-business.1"
  },
  "belowActual": {
    "body": {
      "order": {
        "id": "DEMO-ORDER-belowActual",
        "expectedVersion": "20"
      },
      "lineChanges": [
        {
          "orderLine": {
            "id": "DEMO-LINE1-belowActual",
            "expectedVersion": "5"
          },
          "changeKind": "quantity",
          "newQuantity": {
            "value": "50",
            "uomId": "DEMO-UOM-PIECE"
          }
        }
      ],
      "customerEvidenceRevisionIds": [
        "DEMO-CUSTOMER-CHANGE-MAIL-belowActual"
      ],
      "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "impactPreviewRef": "DEMO-IMPACT-PREVIEW-belowActual",
      "commitmentChanges": [
        {
          "kind": "revise",
          "clientChangeKey": "KEEP-A",
          "orderLineId": "DEMO-LINE1-belowActual",
          "series": {
            "id": "DEMO-SERIES-A-belowActual",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-A-R2-belowActual",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": {
            "value": "10",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-15",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-belowActual",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "retire",
          "clientChangeKey": "RETIRE-B",
          "orderLineId": "DEMO-LINE1-belowActual",
          "series": {
            "id": "DEMO-SERIES-B-belowActual",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-B-R2-belowActual",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "retirementEvidence": {
            "documentRevisionId": "DEMO-RETIRE-B-belowActual",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "new",
          "clientBatchKey": "NEW-DECEMBER",
          "orderLineId": "DEMO-LINE1-belowActual",
          "quantity": {
            "value": "40",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-20",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-belowActual",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        }
      ],
      "changePolicyRevision": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "impactPreviewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-belowActual",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "digest": "c8178ad761aa517f9286cc0c824cf26745b1e98e8676bf19d7130da93043c6f1",
    "archive": {
      "documentRevisionId": "DEMO-APPROVED-REQUEST-belowActual",
      "contentDigest": "c8178ad761aa517f9286cc0c824cf26745b1e98e8676bf19d7130da93043c6f1"
    },
    "originalSchema": "chain436-business.1"
  },
  "revoked": {
    "body": {
      "order": {
        "id": "DEMO-ORDER-revoked",
        "expectedVersion": "20"
      },
      "lineChanges": [
        {
          "orderLine": {
            "id": "DEMO-LINE1-revoked",
            "expectedVersion": "5"
          },
          "changeKind": "quantity",
          "newQuantity": {
            "value": "120",
            "uomId": "DEMO-UOM-PIECE"
          }
        }
      ],
      "customerEvidenceRevisionIds": [
        "DEMO-CUSTOMER-CHANGE-MAIL-revoked"
      ],
      "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "impactPreviewRef": "DEMO-IMPACT-PREVIEW-revoked",
      "commitmentChanges": [
        {
          "kind": "revise",
          "clientChangeKey": "KEEP-A",
          "orderLineId": "DEMO-LINE1-revoked",
          "series": {
            "id": "DEMO-SERIES-A-revoked",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-A-R2-revoked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": {
            "value": "80",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-15",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-revoked",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "retire",
          "clientChangeKey": "RETIRE-B",
          "orderLineId": "DEMO-LINE1-revoked",
          "series": {
            "id": "DEMO-SERIES-B-revoked",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-B-R2-revoked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "retirementEvidence": {
            "documentRevisionId": "DEMO-RETIRE-B-revoked",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "new",
          "clientBatchKey": "NEW-DECEMBER",
          "orderLineId": "DEMO-LINE1-revoked",
          "quantity": {
            "value": "40",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-20",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-revoked",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        }
      ],
      "changePolicyRevision": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "impactPreviewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-revoked",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "digest": "fc7fefb92aef6b7ed65dda34922085c4629db1bfeb124a95c495a0fb8853b527",
    "archive": {
      "documentRevisionId": "DEMO-APPROVED-REQUEST-revoked",
      "contentDigest": "fc7fefb92aef6b7ed65dda34922085c4629db1bfeb124a95c495a0fb8853b527"
    },
    "originalSchema": "chain436-business.1"
  },
  "missing": {
    "body": {
      "order": {
        "id": "DEMO-ORDER-missing",
        "expectedVersion": "20"
      },
      "lineChanges": [
        {
          "orderLine": {
            "id": "DEMO-LINE1-missing",
            "expectedVersion": "5"
          },
          "changeKind": "quantity",
          "newQuantity": {
            "value": "120",
            "uomId": "DEMO-UOM-PIECE"
          }
        }
      ],
      "customerEvidenceRevisionIds": [
        "DEMO-CUSTOMER-CHANGE-MAIL-missing"
      ],
      "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "impactPreviewRef": "DEMO-IMPACT-PREVIEW-missing",
      "commitmentChanges": [
        {
          "kind": "revise",
          "clientChangeKey": "KEEP-A",
          "orderLineId": "DEMO-LINE1-missing",
          "series": {
            "id": "DEMO-SERIES-A-missing",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-A-R2-missing",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": {
            "value": "80",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-15",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-missing",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "retire",
          "clientChangeKey": "RETIRE-B",
          "orderLineId": "DEMO-LINE1-missing",
          "series": {
            "id": "DEMO-SERIES-B-missing",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-B-R2-missing",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "retirementEvidence": {
            "documentRevisionId": "DEMO-RETIRE-B-missing",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "new",
          "clientBatchKey": "NEW-DECEMBER",
          "orderLineId": "DEMO-LINE1-missing",
          "quantity": {
            "value": "40",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-20",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-missing",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        }
      ],
      "changePolicyRevision": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "impactPreviewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-missing",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "digest": "d03ebb22646982c31b70299efd1f7642c35579f72ab4ca900f260cff31d8e054",
    "archive": {
      "documentRevisionId": "DEMO-APPROVED-REQUEST-missing",
      "contentDigest": "d03ebb22646982c31b70299efd1f7642c35579f72ab4ca900f260cff31d8e054"
    },
    "originalSchema": "chain436-business.1"
  },
  "unknown": {
    "body": {
      "order": {
        "id": "DEMO-ORDER-unknown",
        "expectedVersion": "20"
      },
      "lineChanges": [
        {
          "orderLine": {
            "id": "DEMO-LINE1-unknown",
            "expectedVersion": "5"
          },
          "changeKind": "quantity",
          "newQuantity": {
            "value": "120",
            "uomId": "DEMO-UOM-PIECE"
          }
        }
      ],
      "customerEvidenceRevisionIds": [
        "DEMO-CUSTOMER-CHANGE-MAIL-unknown"
      ],
      "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "impactPreviewRef": "DEMO-IMPACT-PREVIEW-unknown",
      "commitmentChanges": [
        {
          "kind": "revise",
          "clientChangeKey": "KEEP-A",
          "orderLineId": "DEMO-LINE1-unknown",
          "series": {
            "id": "DEMO-SERIES-A-unknown",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-A-R2-unknown",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": {
            "value": "80",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-15",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-unknown",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "retire",
          "clientChangeKey": "RETIRE-B",
          "orderLineId": "DEMO-LINE1-unknown",
          "series": {
            "id": "DEMO-SERIES-B-unknown",
            "expectedVersion": "6"
          },
          "previousCommitment": {
            "id": "DEMO-COMMITMENT-B-R2-unknown",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "retirementEvidence": {
            "documentRevisionId": "DEMO-RETIRE-B-unknown",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        {
          "kind": "new",
          "clientBatchKey": "NEW-DECEMBER",
          "orderLineId": "DEMO-LINE1-unknown",
          "quantity": {
            "value": "40",
            "uomId": "DEMO-UOM-PIECE"
          },
          "dueOn": "2026-12-20",
          "evidence": {
            "documentRevisionId": "DEMO-CUSTOMER-CHANGE-unknown",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        }
      ],
      "changePolicyRevision": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "impactPreviewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-unknown",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      }
    },
    "digest": "42adf4264bc7416df3a43b4e9f6357c9f1c84a1dac77144b346362a63b158905",
    "archive": {
      "documentRevisionId": "DEMO-APPROVED-REQUEST-unknown",
      "contentDigest": "42adf4264bc7416df3a43b4e9f6357c9f1c84a1dac77144b346362a63b158905"
    },
    "originalSchema": "chain436-business.1"
  }
};
const approvals={
  "apply": {
    "id": "DEMO-LIFECYCLE-APPROVAL-apply",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-apply",
    "intent": {
      "command": "order.applyApprovedChange",
      "businessDate": "2026-10-26",
      "reason": "应用已批数量与批次调整",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-apply",
          "expectedVersion": "20"
        },
        "changeRequest": {
          "id": "DEMO-REQUEST-apply",
          "expectedVersion": "2"
        },
        "impactSnapshotId": "DEMO-IMPACT-apply",
        "contentDigest": "034c8b9f4f4088d6c295aa907eb8ccb6141661f5b12250c577dfda12bd9f22fb",
        "targetLineVersions": [
          {
            "id": "DEMO-LINE1-apply",
            "expectedVersion": "5"
          }
        ],
        "appliedAt": "2026-10-26T03:00:00.000000Z",
        "approvedRequestContent": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-apply",
          "contentDigest": "034c8b9f4f4088d6c295aa907eb8ccb6141661f5b12250c577dfda12bd9f22fb"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-apply",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-apply",
      "order": {
        "id": "DEMO-ORDER-apply",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-apply",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-apply",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-apply",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-apply",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-apply",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-apply",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "60",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "20",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-B-apply",
          "label": "第二交付批",
          "orderLineId": "DEMO-LINE1-apply",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-B-R2-apply",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-B-R1-apply",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "40",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-C-apply",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-apply",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-apply",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-apply",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-apply",
          "orderLineId": "DEMO-LINE1-apply",
          "seriesId": "DEMO-SERIES-A-apply",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-apply",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-apply",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-apply",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-apply",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-apply",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-apply",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-apply",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-apply",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-apply"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-apply",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-apply",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": {
        "id": "DEMO-REQUEST-apply",
        "version": "2",
        "contentDigest": "034c8b9f4f4088d6c295aa907eb8ccb6141661f5b12250c577dfda12bd9f22fb",
        "content": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-apply",
          "contentDigest": "034c8b9f4f4088d6c295aa907eb8ccb6141661f5b12250c577dfda12bd9f22fb"
        },
        "frozenBody": {
          "order": {
            "id": "DEMO-ORDER-apply",
            "expectedVersion": "20"
          },
          "lineChanges": [
            {
              "orderLine": {
                "id": "DEMO-LINE1-apply",
                "expectedVersion": "5"
              },
              "changeKind": "quantity",
              "newQuantity": {
                "value": "120",
                "uomId": "DEMO-UOM-PIECE"
              }
            }
          ],
          "customerEvidenceRevisionIds": [
            "DEMO-CUSTOMER-CHANGE-MAIL-apply"
          ],
          "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
          "impactPreviewRef": "DEMO-IMPACT-PREVIEW-apply",
          "commitmentChanges": [
            {
              "kind": "revise",
              "clientChangeKey": "KEEP-A",
              "orderLineId": "DEMO-LINE1-apply",
              "series": {
                "id": "DEMO-SERIES-A-apply",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-A-R2-apply",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "quantity": {
                "value": "80",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-15",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-apply",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "retire",
              "clientChangeKey": "RETIRE-B",
              "orderLineId": "DEMO-LINE1-apply",
              "series": {
                "id": "DEMO-SERIES-B-apply",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-B-R2-apply",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "retirementEvidence": {
                "documentRevisionId": "DEMO-RETIRE-B-apply",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "new",
              "clientBatchKey": "NEW-DECEMBER",
              "orderLineId": "DEMO-LINE1-apply",
              "quantity": {
                "value": "40",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-20",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-apply",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            }
          ],
          "changePolicyRevision": {
            "id": "DEMO-CHANGE-POLICY-R6",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "impactPreviewContent": {
            "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-apply",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        "state": "approved"
      }
    },
    "intentDigest": "7f20c5f1aa781b409a674248db8a1489e13ff0b62653c506b2bac76be89ffcda",
    "dependencyDigest": "0064e33a7cba493f469480fcb3449e1f5dcc40bc9db6a613ae4164c368cb49d6",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-apply",
      "impactSnapshotId": "DEMO-IMPACT-apply",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-apply",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-apply",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-apply",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-apply"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-apply"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-apply",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-apply",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-apply",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-apply",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-apply",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-apply",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-apply",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-apply",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-apply",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-apply",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-apply",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": {
      "id": "DEMO-REQUEST-apply",
      "version": "2",
      "state": "approved",
      "originalOrderVersion": "20",
      "contentDigest": "034c8b9f4f4088d6c295aa907eb8ccb6141661f5b12250c577dfda12bd9f22fb",
      "content": {
        "documentRevisionId": "DEMO-APPROVED-REQUEST-apply",
        "contentDigest": "034c8b9f4f4088d6c295aa907eb8ccb6141661f5b12250c577dfda12bd9f22fb"
      },
      "frozenBody": {
        "order": {
          "id": "DEMO-ORDER-apply",
          "expectedVersion": "20"
        },
        "lineChanges": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-apply",
              "expectedVersion": "5"
            },
            "changeKind": "quantity",
            "newQuantity": {
              "value": "120",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "customerEvidenceRevisionIds": [
          "DEMO-CUSTOMER-CHANGE-MAIL-apply"
        ],
        "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
        "impactPreviewRef": "DEMO-IMPACT-PREVIEW-apply",
        "commitmentChanges": [
          {
            "kind": "revise",
            "clientChangeKey": "KEEP-A",
            "orderLineId": "DEMO-LINE1-apply",
            "series": {
              "id": "DEMO-SERIES-A-apply",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-A-R2-apply",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "80",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-15",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-apply",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "retire",
            "clientChangeKey": "RETIRE-B",
            "orderLineId": "DEMO-LINE1-apply",
            "series": {
              "id": "DEMO-SERIES-B-apply",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-B-R2-apply",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "retirementEvidence": {
              "documentRevisionId": "DEMO-RETIRE-B-apply",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "new",
            "clientBatchKey": "NEW-DECEMBER",
            "orderLineId": "DEMO-LINE1-apply",
            "quantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-20",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-apply",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          }
        ],
        "changePolicyRevision": {
          "id": "DEMO-CHANGE-POLICY-R6",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactPreviewContent": {
          "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-apply",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      },
      "approvalRequestId": "DEMO-APPROVAL-REQUEST-apply"
    }
  },
  "stale": {
    "id": "DEMO-LIFECYCLE-APPROVAL-stale",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-stale",
    "intent": {
      "command": "order.applyApprovedChange",
      "businessDate": "2026-10-26",
      "reason": "申请后当前版本已改变",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-stale",
          "expectedVersion": "20"
        },
        "changeRequest": {
          "id": "DEMO-REQUEST-stale",
          "expectedVersion": "2"
        },
        "impactSnapshotId": "DEMO-IMPACT-stale",
        "contentDigest": "9a7183ba222f99469043111cae6c222d455e9ad713dae0241e1f3e25ac51419d",
        "targetLineVersions": [
          {
            "id": "DEMO-LINE1-stale",
            "expectedVersion": "5"
          }
        ],
        "appliedAt": "2026-10-26T03:00:00.000000Z",
        "approvedRequestContent": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-stale",
          "contentDigest": "9a7183ba222f99469043111cae6c222d455e9ad713dae0241e1f3e25ac51419d"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-stale",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-stale",
      "order": {
        "id": "DEMO-ORDER-stale",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-stale",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-stale",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-stale",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-stale",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-stale",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-stale",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "60",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "20",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-B-stale",
          "label": "第二交付批",
          "orderLineId": "DEMO-LINE1-stale",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-B-R2-stale",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-B-R1-stale",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "40",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-C-stale",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-stale",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-stale",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-stale",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-stale",
          "orderLineId": "DEMO-LINE1-stale",
          "seriesId": "DEMO-SERIES-A-stale",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-stale",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-stale",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-stale",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-stale",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-stale",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-stale",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-stale",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-stale",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-stale"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-stale",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-stale",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": {
        "id": "DEMO-REQUEST-stale",
        "version": "2",
        "contentDigest": "9a7183ba222f99469043111cae6c222d455e9ad713dae0241e1f3e25ac51419d",
        "content": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-stale",
          "contentDigest": "9a7183ba222f99469043111cae6c222d455e9ad713dae0241e1f3e25ac51419d"
        },
        "frozenBody": {
          "order": {
            "id": "DEMO-ORDER-stale",
            "expectedVersion": "20"
          },
          "lineChanges": [
            {
              "orderLine": {
                "id": "DEMO-LINE1-stale",
                "expectedVersion": "5"
              },
              "changeKind": "quantity",
              "newQuantity": {
                "value": "120",
                "uomId": "DEMO-UOM-PIECE"
              }
            }
          ],
          "customerEvidenceRevisionIds": [
            "DEMO-CUSTOMER-CHANGE-MAIL-stale"
          ],
          "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
          "impactPreviewRef": "DEMO-IMPACT-PREVIEW-stale",
          "commitmentChanges": [
            {
              "kind": "revise",
              "clientChangeKey": "KEEP-A",
              "orderLineId": "DEMO-LINE1-stale",
              "series": {
                "id": "DEMO-SERIES-A-stale",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-A-R2-stale",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "quantity": {
                "value": "80",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-15",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-stale",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "retire",
              "clientChangeKey": "RETIRE-B",
              "orderLineId": "DEMO-LINE1-stale",
              "series": {
                "id": "DEMO-SERIES-B-stale",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-B-R2-stale",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "retirementEvidence": {
                "documentRevisionId": "DEMO-RETIRE-B-stale",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "new",
              "clientBatchKey": "NEW-DECEMBER",
              "orderLineId": "DEMO-LINE1-stale",
              "quantity": {
                "value": "40",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-20",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-stale",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            }
          ],
          "changePolicyRevision": {
            "id": "DEMO-CHANGE-POLICY-R6",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "impactPreviewContent": {
            "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-stale",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        "state": "approved"
      }
    },
    "intentDigest": "8666fd5ce2b13fe0f0673fcedfe30e9c7300080147f348bf50ab91fec6ef754e",
    "dependencyDigest": "e38de4f8e2f35bd1913dad52650fd9d7ac3fc5434e68c6ee0892f255e34977bf",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-stale",
      "impactSnapshotId": "DEMO-IMPACT-stale",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-stale",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-stale",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-stale",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-stale"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-stale"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-stale",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-stale",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-stale",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-stale",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-stale",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-stale",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-stale",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-stale",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-stale",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-stale",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-stale",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": {
      "id": "DEMO-REQUEST-stale",
      "version": "2",
      "state": "approved",
      "originalOrderVersion": "20",
      "contentDigest": "9a7183ba222f99469043111cae6c222d455e9ad713dae0241e1f3e25ac51419d",
      "content": {
        "documentRevisionId": "DEMO-APPROVED-REQUEST-stale",
        "contentDigest": "9a7183ba222f99469043111cae6c222d455e9ad713dae0241e1f3e25ac51419d"
      },
      "frozenBody": {
        "order": {
          "id": "DEMO-ORDER-stale",
          "expectedVersion": "20"
        },
        "lineChanges": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-stale",
              "expectedVersion": "5"
            },
            "changeKind": "quantity",
            "newQuantity": {
              "value": "120",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "customerEvidenceRevisionIds": [
          "DEMO-CUSTOMER-CHANGE-MAIL-stale"
        ],
        "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
        "impactPreviewRef": "DEMO-IMPACT-PREVIEW-stale",
        "commitmentChanges": [
          {
            "kind": "revise",
            "clientChangeKey": "KEEP-A",
            "orderLineId": "DEMO-LINE1-stale",
            "series": {
              "id": "DEMO-SERIES-A-stale",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-A-R2-stale",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "80",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-15",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-stale",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "retire",
            "clientChangeKey": "RETIRE-B",
            "orderLineId": "DEMO-LINE1-stale",
            "series": {
              "id": "DEMO-SERIES-B-stale",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-B-R2-stale",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "retirementEvidence": {
              "documentRevisionId": "DEMO-RETIRE-B-stale",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "new",
            "clientBatchKey": "NEW-DECEMBER",
            "orderLineId": "DEMO-LINE1-stale",
            "quantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-20",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-stale",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          }
        ],
        "changePolicyRevision": {
          "id": "DEMO-CHANGE-POLICY-R6",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactPreviewContent": {
          "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-stale",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      },
      "approvalRequestId": "DEMO-APPROVAL-REQUEST-stale"
    }
  },
  "newExecution": {
    "id": "DEMO-LIFECYCLE-APPROVAL-newExecution",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-newExecution",
    "intent": {
      "command": "order.applyApprovedChange",
      "businessDate": "2026-10-26",
      "reason": "新开工影响尚未实际处置",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-newExecution",
          "expectedVersion": "20"
        },
        "changeRequest": {
          "id": "DEMO-REQUEST-newExecution",
          "expectedVersion": "2"
        },
        "impactSnapshotId": "DEMO-IMPACT-newExecution",
        "contentDigest": "f31c4a9a4542b7a2fa14e8761049d62cf880fb418940d9dc8675509827511e15",
        "targetLineVersions": [
          {
            "id": "DEMO-LINE1-newExecution",
            "expectedVersion": "5"
          }
        ],
        "appliedAt": "2026-10-26T03:00:00.000000Z",
        "approvedRequestContent": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-newExecution",
          "contentDigest": "f31c4a9a4542b7a2fa14e8761049d62cf880fb418940d9dc8675509827511e15"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-newExecution",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-newExecution",
      "order": {
        "id": "DEMO-ORDER-newExecution",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-newExecution",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-newExecution",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-newExecution",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-newExecution",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-newExecution",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-newExecution",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "60",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "20",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-B-newExecution",
          "label": "第二交付批",
          "orderLineId": "DEMO-LINE1-newExecution",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-B-R2-newExecution",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-B-R1-newExecution",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "40",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-C-newExecution",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-newExecution",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-newExecution",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-newExecution",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-newExecution",
          "orderLineId": "DEMO-LINE1-newExecution",
          "seriesId": "DEMO-SERIES-A-newExecution",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-newExecution",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-newExecution",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-newExecution",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-newExecution",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-newExecution",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-newExecution",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-newExecution",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-newExecution",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-newExecution"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-newExecution",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-newExecution",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": {
        "id": "DEMO-REQUEST-newExecution",
        "version": "2",
        "contentDigest": "f31c4a9a4542b7a2fa14e8761049d62cf880fb418940d9dc8675509827511e15",
        "content": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-newExecution",
          "contentDigest": "f31c4a9a4542b7a2fa14e8761049d62cf880fb418940d9dc8675509827511e15"
        },
        "frozenBody": {
          "order": {
            "id": "DEMO-ORDER-newExecution",
            "expectedVersion": "20"
          },
          "lineChanges": [
            {
              "orderLine": {
                "id": "DEMO-LINE1-newExecution",
                "expectedVersion": "5"
              },
              "changeKind": "quantity",
              "newQuantity": {
                "value": "120",
                "uomId": "DEMO-UOM-PIECE"
              }
            }
          ],
          "customerEvidenceRevisionIds": [
            "DEMO-CUSTOMER-CHANGE-MAIL-newExecution"
          ],
          "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
          "impactPreviewRef": "DEMO-IMPACT-PREVIEW-newExecution",
          "commitmentChanges": [
            {
              "kind": "revise",
              "clientChangeKey": "KEEP-A",
              "orderLineId": "DEMO-LINE1-newExecution",
              "series": {
                "id": "DEMO-SERIES-A-newExecution",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-A-R2-newExecution",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "quantity": {
                "value": "80",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-15",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-newExecution",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "retire",
              "clientChangeKey": "RETIRE-B",
              "orderLineId": "DEMO-LINE1-newExecution",
              "series": {
                "id": "DEMO-SERIES-B-newExecution",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-B-R2-newExecution",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "retirementEvidence": {
                "documentRevisionId": "DEMO-RETIRE-B-newExecution",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "new",
              "clientBatchKey": "NEW-DECEMBER",
              "orderLineId": "DEMO-LINE1-newExecution",
              "quantity": {
                "value": "40",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-20",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-newExecution",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            }
          ],
          "changePolicyRevision": {
            "id": "DEMO-CHANGE-POLICY-R6",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "impactPreviewContent": {
            "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-newExecution",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        "state": "approved"
      }
    },
    "intentDigest": "f926ed23bb4b902190db2b9e00e52badc6159ab802d0f128d8ff7c6ac8f98909",
    "dependencyDigest": "10dd6b81341fa645af7efab134d872e03818c974ff89401e6c094363f3e48221",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-newExecution",
      "impactSnapshotId": "DEMO-IMPACT-newExecution",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-newExecution",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-newExecution",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-newExecution",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-newExecution"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-newExecution"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-newExecution",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-newExecution",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-newExecution",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-newExecution",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-newExecution",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-newExecution",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-newExecution",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-newExecution",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-newExecution",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-newExecution",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-newExecution",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": {
      "id": "DEMO-REQUEST-newExecution",
      "version": "2",
      "state": "approved",
      "originalOrderVersion": "20",
      "contentDigest": "f31c4a9a4542b7a2fa14e8761049d62cf880fb418940d9dc8675509827511e15",
      "content": {
        "documentRevisionId": "DEMO-APPROVED-REQUEST-newExecution",
        "contentDigest": "f31c4a9a4542b7a2fa14e8761049d62cf880fb418940d9dc8675509827511e15"
      },
      "frozenBody": {
        "order": {
          "id": "DEMO-ORDER-newExecution",
          "expectedVersion": "20"
        },
        "lineChanges": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-newExecution",
              "expectedVersion": "5"
            },
            "changeKind": "quantity",
            "newQuantity": {
              "value": "120",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "customerEvidenceRevisionIds": [
          "DEMO-CUSTOMER-CHANGE-MAIL-newExecution"
        ],
        "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
        "impactPreviewRef": "DEMO-IMPACT-PREVIEW-newExecution",
        "commitmentChanges": [
          {
            "kind": "revise",
            "clientChangeKey": "KEEP-A",
            "orderLineId": "DEMO-LINE1-newExecution",
            "series": {
              "id": "DEMO-SERIES-A-newExecution",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-A-R2-newExecution",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "80",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-15",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-newExecution",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "retire",
            "clientChangeKey": "RETIRE-B",
            "orderLineId": "DEMO-LINE1-newExecution",
            "series": {
              "id": "DEMO-SERIES-B-newExecution",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-B-R2-newExecution",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "retirementEvidence": {
              "documentRevisionId": "DEMO-RETIRE-B-newExecution",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "new",
            "clientBatchKey": "NEW-DECEMBER",
            "orderLineId": "DEMO-LINE1-newExecution",
            "quantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-20",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-newExecution",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          }
        ],
        "changePolicyRevision": {
          "id": "DEMO-CHANGE-POLICY-R6",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactPreviewContent": {
          "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-newExecution",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      },
      "approvalRequestId": "DEMO-APPROVAL-REQUEST-newExecution"
    }
  },
  "customerHold": {
    "id": "DEMO-LIFECYCLE-APPROVAL-customerHold",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-customerHold",
    "intent": {
      "command": "order.applyApprovedChange",
      "businessDate": "2026-10-26",
      "reason": "出现新的客户冻结",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-customerHold",
          "expectedVersion": "20"
        },
        "changeRequest": {
          "id": "DEMO-REQUEST-customerHold",
          "expectedVersion": "2"
        },
        "impactSnapshotId": "DEMO-IMPACT-customerHold",
        "contentDigest": "6f23bd4270961ffca3e2ab687b08c48ed8ecff3b86b7f4eb5cf289a435f013bd",
        "targetLineVersions": [
          {
            "id": "DEMO-LINE1-customerHold",
            "expectedVersion": "5"
          }
        ],
        "appliedAt": "2026-10-26T03:00:00.000000Z",
        "approvedRequestContent": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-customerHold",
          "contentDigest": "6f23bd4270961ffca3e2ab687b08c48ed8ecff3b86b7f4eb5cf289a435f013bd"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-customerHold",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-customerHold",
      "order": {
        "id": "DEMO-ORDER-customerHold",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-customerHold",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-customerHold",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-customerHold",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-customerHold",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-customerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-customerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "60",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "20",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-B-customerHold",
          "label": "第二交付批",
          "orderLineId": "DEMO-LINE1-customerHold",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-B-R2-customerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-B-R1-customerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "40",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-C-customerHold",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-customerHold",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-customerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-customerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-customerHold",
          "orderLineId": "DEMO-LINE1-customerHold",
          "seriesId": "DEMO-SERIES-A-customerHold",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-customerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-customerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-customerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-customerHold",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-customerHold",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-customerHold",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-customerHold",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-customerHold",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-customerHold"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-customerHold",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-customerHold",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": {
        "id": "DEMO-REQUEST-customerHold",
        "version": "2",
        "contentDigest": "6f23bd4270961ffca3e2ab687b08c48ed8ecff3b86b7f4eb5cf289a435f013bd",
        "content": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-customerHold",
          "contentDigest": "6f23bd4270961ffca3e2ab687b08c48ed8ecff3b86b7f4eb5cf289a435f013bd"
        },
        "frozenBody": {
          "order": {
            "id": "DEMO-ORDER-customerHold",
            "expectedVersion": "20"
          },
          "lineChanges": [
            {
              "orderLine": {
                "id": "DEMO-LINE1-customerHold",
                "expectedVersion": "5"
              },
              "changeKind": "quantity",
              "newQuantity": {
                "value": "120",
                "uomId": "DEMO-UOM-PIECE"
              }
            }
          ],
          "customerEvidenceRevisionIds": [
            "DEMO-CUSTOMER-CHANGE-MAIL-customerHold"
          ],
          "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
          "impactPreviewRef": "DEMO-IMPACT-PREVIEW-customerHold",
          "commitmentChanges": [
            {
              "kind": "revise",
              "clientChangeKey": "KEEP-A",
              "orderLineId": "DEMO-LINE1-customerHold",
              "series": {
                "id": "DEMO-SERIES-A-customerHold",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-A-R2-customerHold",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "quantity": {
                "value": "80",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-15",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-customerHold",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "retire",
              "clientChangeKey": "RETIRE-B",
              "orderLineId": "DEMO-LINE1-customerHold",
              "series": {
                "id": "DEMO-SERIES-B-customerHold",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-B-R2-customerHold",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "retirementEvidence": {
                "documentRevisionId": "DEMO-RETIRE-B-customerHold",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "new",
              "clientBatchKey": "NEW-DECEMBER",
              "orderLineId": "DEMO-LINE1-customerHold",
              "quantity": {
                "value": "40",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-20",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-customerHold",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            }
          ],
          "changePolicyRevision": {
            "id": "DEMO-CHANGE-POLICY-R6",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "impactPreviewContent": {
            "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-customerHold",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        "state": "approved"
      }
    },
    "intentDigest": "f9632955c77244ceefa17abd648a960fef17ba1e3adbfe6e1b60be6b4bad3094",
    "dependencyDigest": "9fc0ac039c46d4cb21174eb0b914e8d5ff3a0a48071a4452e780ea9b711b13a2",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-customerHold",
      "impactSnapshotId": "DEMO-IMPACT-customerHold",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-customerHold",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-customerHold",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-customerHold",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-customerHold"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-customerHold"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-customerHold",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-customerHold",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-customerHold",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-customerHold",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-customerHold",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-customerHold",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-customerHold",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-customerHold",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-customerHold",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-customerHold",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-customerHold",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": {
      "id": "DEMO-REQUEST-customerHold",
      "version": "2",
      "state": "approved",
      "originalOrderVersion": "20",
      "contentDigest": "6f23bd4270961ffca3e2ab687b08c48ed8ecff3b86b7f4eb5cf289a435f013bd",
      "content": {
        "documentRevisionId": "DEMO-APPROVED-REQUEST-customerHold",
        "contentDigest": "6f23bd4270961ffca3e2ab687b08c48ed8ecff3b86b7f4eb5cf289a435f013bd"
      },
      "frozenBody": {
        "order": {
          "id": "DEMO-ORDER-customerHold",
          "expectedVersion": "20"
        },
        "lineChanges": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-customerHold",
              "expectedVersion": "5"
            },
            "changeKind": "quantity",
            "newQuantity": {
              "value": "120",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "customerEvidenceRevisionIds": [
          "DEMO-CUSTOMER-CHANGE-MAIL-customerHold"
        ],
        "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
        "impactPreviewRef": "DEMO-IMPACT-PREVIEW-customerHold",
        "commitmentChanges": [
          {
            "kind": "revise",
            "clientChangeKey": "KEEP-A",
            "orderLineId": "DEMO-LINE1-customerHold",
            "series": {
              "id": "DEMO-SERIES-A-customerHold",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-A-R2-customerHold",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "80",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-15",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-customerHold",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "retire",
            "clientChangeKey": "RETIRE-B",
            "orderLineId": "DEMO-LINE1-customerHold",
            "series": {
              "id": "DEMO-SERIES-B-customerHold",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-B-R2-customerHold",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "retirementEvidence": {
              "documentRevisionId": "DEMO-RETIRE-B-customerHold",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "new",
            "clientBatchKey": "NEW-DECEMBER",
            "orderLineId": "DEMO-LINE1-customerHold",
            "quantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-20",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-customerHold",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          }
        ],
        "changePolicyRevision": {
          "id": "DEMO-CHANGE-POLICY-R6",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactPreviewContent": {
          "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-customerHold",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      },
      "approvalRequestId": "DEMO-APPROVAL-REQUEST-customerHold"
    }
  },
  "engineeringHold": {
    "id": "DEMO-LIFECYCLE-APPROVAL-engineeringHold",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-engineeringHold",
    "intent": {
      "command": "order.applyApprovedChange",
      "businessDate": "2026-10-26",
      "reason": "拟用工程未获准使用",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-engineeringHold",
          "expectedVersion": "20"
        },
        "changeRequest": {
          "id": "DEMO-REQUEST-engineeringHold",
          "expectedVersion": "2"
        },
        "impactSnapshotId": "DEMO-IMPACT-engineeringHold",
        "contentDigest": "89b95fda2b7f7f332054ea3fb23a5cc4d7f09a2f68a68ec324e403146ef2c68c",
        "targetLineVersions": [
          {
            "id": "DEMO-LINE1-engineeringHold",
            "expectedVersion": "5"
          }
        ],
        "appliedAt": "2026-10-26T03:00:00.000000Z",
        "approvedRequestContent": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-engineeringHold",
          "contentDigest": "89b95fda2b7f7f332054ea3fb23a5cc4d7f09a2f68a68ec324e403146ef2c68c"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-engineeringHold",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-engineeringHold",
      "order": {
        "id": "DEMO-ORDER-engineeringHold",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-engineeringHold",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-engineeringHold",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-engineeringHold",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-engineeringHold",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-engineeringHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-engineeringHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "60",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "20",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-B-engineeringHold",
          "label": "第二交付批",
          "orderLineId": "DEMO-LINE1-engineeringHold",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-B-R2-engineeringHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-B-R1-engineeringHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "40",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-C-engineeringHold",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-engineeringHold",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-engineeringHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-engineeringHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-engineeringHold",
          "orderLineId": "DEMO-LINE1-engineeringHold",
          "seriesId": "DEMO-SERIES-A-engineeringHold",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-engineeringHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-engineeringHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-engineeringHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-engineeringHold",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-engineeringHold",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-engineeringHold",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-engineeringHold",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-engineeringHold",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-engineeringHold"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-engineeringHold",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-engineeringHold",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": {
        "id": "DEMO-REQUEST-engineeringHold",
        "version": "2",
        "contentDigest": "89b95fda2b7f7f332054ea3fb23a5cc4d7f09a2f68a68ec324e403146ef2c68c",
        "content": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-engineeringHold",
          "contentDigest": "89b95fda2b7f7f332054ea3fb23a5cc4d7f09a2f68a68ec324e403146ef2c68c"
        },
        "frozenBody": {
          "order": {
            "id": "DEMO-ORDER-engineeringHold",
            "expectedVersion": "20"
          },
          "lineChanges": [
            {
              "orderLine": {
                "id": "DEMO-LINE1-engineeringHold",
                "expectedVersion": "5"
              },
              "changeKind": "engineering",
              "newSpecRevisionId": "DEMO-SPEC-CG60-R5"
            }
          ],
          "customerEvidenceRevisionIds": [
            "DEMO-CUSTOMER-CHANGE-MAIL-engineeringHold"
          ],
          "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
          "impactPreviewRef": "DEMO-IMPACT-PREVIEW-engineeringHold",
          "commitmentChanges": [],
          "changePolicyRevision": {
            "id": "DEMO-CHANGE-POLICY-R6",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "impactPreviewContent": {
            "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-engineeringHold",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        "state": "approved"
      }
    },
    "intentDigest": "988dd61e54ca742def31f7e523fee086487b5e484f24afe96d35ce353b3cc2e3",
    "dependencyDigest": "a2234e43b046fe96be19ca58a8b95f2189be36813d4a492895361515e2e319b9",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-engineeringHold",
      "impactSnapshotId": "DEMO-IMPACT-engineeringHold",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-engineeringHold",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-engineeringHold",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-engineeringHold",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-engineeringHold"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-engineeringHold"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-engineeringHold",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-engineeringHold",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-engineeringHold",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-engineeringHold",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-engineeringHold",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-engineeringHold",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-engineeringHold",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-engineeringHold",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-engineeringHold",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-engineeringHold",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-engineeringHold",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": {
      "id": "DEMO-REQUEST-engineeringHold",
      "version": "2",
      "state": "approved",
      "originalOrderVersion": "20",
      "contentDigest": "89b95fda2b7f7f332054ea3fb23a5cc4d7f09a2f68a68ec324e403146ef2c68c",
      "content": {
        "documentRevisionId": "DEMO-APPROVED-REQUEST-engineeringHold",
        "contentDigest": "89b95fda2b7f7f332054ea3fb23a5cc4d7f09a2f68a68ec324e403146ef2c68c"
      },
      "frozenBody": {
        "order": {
          "id": "DEMO-ORDER-engineeringHold",
          "expectedVersion": "20"
        },
        "lineChanges": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-engineeringHold",
              "expectedVersion": "5"
            },
            "changeKind": "engineering",
            "newSpecRevisionId": "DEMO-SPEC-CG60-R5"
          }
        ],
        "customerEvidenceRevisionIds": [
          "DEMO-CUSTOMER-CHANGE-MAIL-engineeringHold"
        ],
        "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
        "impactPreviewRef": "DEMO-IMPACT-PREVIEW-engineeringHold",
        "commitmentChanges": [],
        "changePolicyRevision": {
          "id": "DEMO-CHANGE-POLICY-R6",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactPreviewContent": {
          "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-engineeringHold",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      },
      "approvalRequestId": "DEMO-APPROVAL-REQUEST-engineeringHold"
    }
  },
  "retireBlocked": {
    "id": "DEMO-LIFECYCLE-APPROVAL-retireBlocked",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-retireBlocked",
    "intent": {
      "command": "order.applyApprovedChange",
      "businessDate": "2026-10-26",
      "reason": "拟退役批次仍有发运分配",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-retireBlocked",
          "expectedVersion": "20"
        },
        "changeRequest": {
          "id": "DEMO-REQUEST-retireBlocked",
          "expectedVersion": "2"
        },
        "impactSnapshotId": "DEMO-IMPACT-retireBlocked",
        "contentDigest": "20a81502960e789c209a6ad2591d885706ffb19106207f773fbffd0eeeb3cb55",
        "targetLineVersions": [
          {
            "id": "DEMO-LINE1-retireBlocked",
            "expectedVersion": "5"
          }
        ],
        "appliedAt": "2026-10-26T03:00:00.000000Z",
        "approvedRequestContent": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-retireBlocked",
          "contentDigest": "20a81502960e789c209a6ad2591d885706ffb19106207f773fbffd0eeeb3cb55"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-retireBlocked",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-retireBlocked",
      "order": {
        "id": "DEMO-ORDER-retireBlocked",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-retireBlocked",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-retireBlocked",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-retireBlocked",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-retireBlocked",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-retireBlocked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-retireBlocked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "60",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "20",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-B-retireBlocked",
          "label": "第二交付批",
          "orderLineId": "DEMO-LINE1-retireBlocked",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-B-R2-retireBlocked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-B-R1-retireBlocked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "40",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-C-retireBlocked",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-retireBlocked",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-retireBlocked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-retireBlocked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-retireBlocked",
          "orderLineId": "DEMO-LINE1-retireBlocked",
          "seriesId": "DEMO-SERIES-A-retireBlocked",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-retireBlocked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-retireBlocked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-retireBlocked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-retireBlocked",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-retireBlocked",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-retireBlocked",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-retireBlocked",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-retireBlocked",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-retireBlocked"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-retireBlocked",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-retireBlocked",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": {
        "id": "DEMO-REQUEST-retireBlocked",
        "version": "2",
        "contentDigest": "20a81502960e789c209a6ad2591d885706ffb19106207f773fbffd0eeeb3cb55",
        "content": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-retireBlocked",
          "contentDigest": "20a81502960e789c209a6ad2591d885706ffb19106207f773fbffd0eeeb3cb55"
        },
        "frozenBody": {
          "order": {
            "id": "DEMO-ORDER-retireBlocked",
            "expectedVersion": "20"
          },
          "lineChanges": [
            {
              "orderLine": {
                "id": "DEMO-LINE1-retireBlocked",
                "expectedVersion": "5"
              },
              "changeKind": "quantity",
              "newQuantity": {
                "value": "120",
                "uomId": "DEMO-UOM-PIECE"
              }
            }
          ],
          "customerEvidenceRevisionIds": [
            "DEMO-CUSTOMER-CHANGE-MAIL-retireBlocked"
          ],
          "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
          "impactPreviewRef": "DEMO-IMPACT-PREVIEW-retireBlocked",
          "commitmentChanges": [
            {
              "kind": "revise",
              "clientChangeKey": "KEEP-A",
              "orderLineId": "DEMO-LINE1-retireBlocked",
              "series": {
                "id": "DEMO-SERIES-A-retireBlocked",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-A-R2-retireBlocked",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "quantity": {
                "value": "80",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-15",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-retireBlocked",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "retire",
              "clientChangeKey": "RETIRE-B",
              "orderLineId": "DEMO-LINE1-retireBlocked",
              "series": {
                "id": "DEMO-SERIES-B-retireBlocked",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-B-R2-retireBlocked",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "retirementEvidence": {
                "documentRevisionId": "DEMO-RETIRE-B-retireBlocked",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "new",
              "clientBatchKey": "NEW-DECEMBER",
              "orderLineId": "DEMO-LINE1-retireBlocked",
              "quantity": {
                "value": "40",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-20",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-retireBlocked",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            }
          ],
          "changePolicyRevision": {
            "id": "DEMO-CHANGE-POLICY-R6",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "impactPreviewContent": {
            "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-retireBlocked",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        "state": "approved"
      }
    },
    "intentDigest": "b6b40f6e042fa82539cfd523d2034fb26b0c91ce609b98aebc53139ce8cce2f7",
    "dependencyDigest": "5510c3e33cc92806db731c32e5d36e1aa4e5593fef9561c3cd836b0111acfb17",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-retireBlocked",
      "impactSnapshotId": "DEMO-IMPACT-retireBlocked",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-retireBlocked",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-retireBlocked",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-retireBlocked",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-retireBlocked"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-retireBlocked"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-retireBlocked",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-retireBlocked",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-retireBlocked",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-retireBlocked",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-retireBlocked",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-retireBlocked",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-retireBlocked",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-retireBlocked",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-retireBlocked",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-retireBlocked",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-retireBlocked",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": {
      "id": "DEMO-REQUEST-retireBlocked",
      "version": "2",
      "state": "approved",
      "originalOrderVersion": "20",
      "contentDigest": "20a81502960e789c209a6ad2591d885706ffb19106207f773fbffd0eeeb3cb55",
      "content": {
        "documentRevisionId": "DEMO-APPROVED-REQUEST-retireBlocked",
        "contentDigest": "20a81502960e789c209a6ad2591d885706ffb19106207f773fbffd0eeeb3cb55"
      },
      "frozenBody": {
        "order": {
          "id": "DEMO-ORDER-retireBlocked",
          "expectedVersion": "20"
        },
        "lineChanges": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-retireBlocked",
              "expectedVersion": "5"
            },
            "changeKind": "quantity",
            "newQuantity": {
              "value": "120",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "customerEvidenceRevisionIds": [
          "DEMO-CUSTOMER-CHANGE-MAIL-retireBlocked"
        ],
        "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
        "impactPreviewRef": "DEMO-IMPACT-PREVIEW-retireBlocked",
        "commitmentChanges": [
          {
            "kind": "revise",
            "clientChangeKey": "KEEP-A",
            "orderLineId": "DEMO-LINE1-retireBlocked",
            "series": {
              "id": "DEMO-SERIES-A-retireBlocked",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-A-R2-retireBlocked",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "80",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-15",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-retireBlocked",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "retire",
            "clientChangeKey": "RETIRE-B",
            "orderLineId": "DEMO-LINE1-retireBlocked",
            "series": {
              "id": "DEMO-SERIES-B-retireBlocked",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-B-R2-retireBlocked",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "retirementEvidence": {
              "documentRevisionId": "DEMO-RETIRE-B-retireBlocked",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "new",
            "clientBatchKey": "NEW-DECEMBER",
            "orderLineId": "DEMO-LINE1-retireBlocked",
            "quantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-20",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-retireBlocked",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          }
        ],
        "changePolicyRevision": {
          "id": "DEMO-CHANGE-POLICY-R6",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactPreviewContent": {
          "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-retireBlocked",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      },
      "approvalRequestId": "DEMO-APPROVAL-REQUEST-retireBlocked"
    }
  },
  "revoked": {
    "id": "DEMO-LIFECYCLE-APPROVAL-revoked",
    "status": "revoked",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-revoked",
    "intent": {
      "command": "order.applyApprovedChange",
      "businessDate": "2026-10-26",
      "reason": "本次独立批准已撤销",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-revoked",
          "expectedVersion": "20"
        },
        "changeRequest": {
          "id": "DEMO-REQUEST-revoked",
          "expectedVersion": "2"
        },
        "impactSnapshotId": "DEMO-IMPACT-revoked",
        "contentDigest": "fc7fefb92aef6b7ed65dda34922085c4629db1bfeb124a95c495a0fb8853b527",
        "targetLineVersions": [
          {
            "id": "DEMO-LINE1-revoked",
            "expectedVersion": "5"
          }
        ],
        "appliedAt": "2026-10-26T03:00:00.000000Z",
        "approvedRequestContent": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-revoked",
          "contentDigest": "fc7fefb92aef6b7ed65dda34922085c4629db1bfeb124a95c495a0fb8853b527"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-revoked",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-revoked",
      "order": {
        "id": "DEMO-ORDER-revoked",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-revoked",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-revoked",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-revoked",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-revoked",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-revoked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-revoked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "60",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "20",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-B-revoked",
          "label": "第二交付批",
          "orderLineId": "DEMO-LINE1-revoked",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-B-R2-revoked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-B-R1-revoked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "40",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-C-revoked",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-revoked",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-revoked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-revoked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-revoked",
          "orderLineId": "DEMO-LINE1-revoked",
          "seriesId": "DEMO-SERIES-A-revoked",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-revoked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-revoked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-revoked",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-revoked",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-revoked",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-revoked",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-revoked",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-revoked",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-revoked"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-revoked",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-revoked",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": {
        "id": "DEMO-REQUEST-revoked",
        "version": "2",
        "contentDigest": "fc7fefb92aef6b7ed65dda34922085c4629db1bfeb124a95c495a0fb8853b527",
        "content": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-revoked",
          "contentDigest": "fc7fefb92aef6b7ed65dda34922085c4629db1bfeb124a95c495a0fb8853b527"
        },
        "frozenBody": {
          "order": {
            "id": "DEMO-ORDER-revoked",
            "expectedVersion": "20"
          },
          "lineChanges": [
            {
              "orderLine": {
                "id": "DEMO-LINE1-revoked",
                "expectedVersion": "5"
              },
              "changeKind": "quantity",
              "newQuantity": {
                "value": "120",
                "uomId": "DEMO-UOM-PIECE"
              }
            }
          ],
          "customerEvidenceRevisionIds": [
            "DEMO-CUSTOMER-CHANGE-MAIL-revoked"
          ],
          "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
          "impactPreviewRef": "DEMO-IMPACT-PREVIEW-revoked",
          "commitmentChanges": [
            {
              "kind": "revise",
              "clientChangeKey": "KEEP-A",
              "orderLineId": "DEMO-LINE1-revoked",
              "series": {
                "id": "DEMO-SERIES-A-revoked",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-A-R2-revoked",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "quantity": {
                "value": "80",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-15",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-revoked",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "retire",
              "clientChangeKey": "RETIRE-B",
              "orderLineId": "DEMO-LINE1-revoked",
              "series": {
                "id": "DEMO-SERIES-B-revoked",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-B-R2-revoked",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "retirementEvidence": {
                "documentRevisionId": "DEMO-RETIRE-B-revoked",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "new",
              "clientBatchKey": "NEW-DECEMBER",
              "orderLineId": "DEMO-LINE1-revoked",
              "quantity": {
                "value": "40",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-20",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-revoked",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            }
          ],
          "changePolicyRevision": {
            "id": "DEMO-CHANGE-POLICY-R6",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "impactPreviewContent": {
            "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-revoked",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        "state": "approved"
      }
    },
    "intentDigest": "cf10514ddd81e94244a90bd9ef2c3b9779a0c7124183df400c776be534a4e0f8",
    "dependencyDigest": "9768141af58b14a001a7eb48144f1d309f9ab163d52187a9104ae5a841cc67ec",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-revoked",
      "impactSnapshotId": "DEMO-IMPACT-revoked",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-revoked",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-revoked",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-revoked",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-revoked"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-revoked"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-revoked",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-revoked",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-revoked",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-revoked",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-revoked",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-revoked",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-revoked",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-revoked",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-revoked",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-revoked",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-revoked",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": {
      "id": "DEMO-REQUEST-revoked",
      "version": "2",
      "state": "approved",
      "originalOrderVersion": "20",
      "contentDigest": "fc7fefb92aef6b7ed65dda34922085c4629db1bfeb124a95c495a0fb8853b527",
      "content": {
        "documentRevisionId": "DEMO-APPROVED-REQUEST-revoked",
        "contentDigest": "fc7fefb92aef6b7ed65dda34922085c4629db1bfeb124a95c495a0fb8853b527"
      },
      "frozenBody": {
        "order": {
          "id": "DEMO-ORDER-revoked",
          "expectedVersion": "20"
        },
        "lineChanges": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-revoked",
              "expectedVersion": "5"
            },
            "changeKind": "quantity",
            "newQuantity": {
              "value": "120",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "customerEvidenceRevisionIds": [
          "DEMO-CUSTOMER-CHANGE-MAIL-revoked"
        ],
        "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
        "impactPreviewRef": "DEMO-IMPACT-PREVIEW-revoked",
        "commitmentChanges": [
          {
            "kind": "revise",
            "clientChangeKey": "KEEP-A",
            "orderLineId": "DEMO-LINE1-revoked",
            "series": {
              "id": "DEMO-SERIES-A-revoked",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-A-R2-revoked",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "80",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-15",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-revoked",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "retire",
            "clientChangeKey": "RETIRE-B",
            "orderLineId": "DEMO-LINE1-revoked",
            "series": {
              "id": "DEMO-SERIES-B-revoked",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-B-R2-revoked",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "retirementEvidence": {
              "documentRevisionId": "DEMO-RETIRE-B-revoked",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "new",
            "clientBatchKey": "NEW-DECEMBER",
            "orderLineId": "DEMO-LINE1-revoked",
            "quantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-20",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-revoked",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          }
        ],
        "changePolicyRevision": {
          "id": "DEMO-CHANGE-POLICY-R6",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactPreviewContent": {
          "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-revoked",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      },
      "approvalRequestId": "DEMO-APPROVAL-REQUEST-revoked"
    }
  },
  "missing": {
    "id": "DEMO-LIFECYCLE-APPROVAL-missing",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-missing",
    "intent": {
      "command": "order.applyApprovedChange",
      "businessDate": "2026-10-26",
      "reason": "完整影响来源尚未读齐",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-missing",
          "expectedVersion": "20"
        },
        "changeRequest": {
          "id": "DEMO-REQUEST-missing",
          "expectedVersion": "2"
        },
        "impactSnapshotId": "DEMO-IMPACT-missing",
        "contentDigest": "d03ebb22646982c31b70299efd1f7642c35579f72ab4ca900f260cff31d8e054",
        "targetLineVersions": [
          {
            "id": "DEMO-LINE1-missing",
            "expectedVersion": "5"
          }
        ],
        "appliedAt": "2026-10-26T03:00:00.000000Z",
        "approvedRequestContent": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-missing",
          "contentDigest": "d03ebb22646982c31b70299efd1f7642c35579f72ab4ca900f260cff31d8e054"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-missing",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-missing",
      "order": {
        "id": "DEMO-ORDER-missing",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-missing",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-missing",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-missing",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-missing",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-missing",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-missing",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "60",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "20",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-B-missing",
          "label": "第二交付批",
          "orderLineId": "DEMO-LINE1-missing",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-B-R2-missing",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-B-R1-missing",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "40",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-C-missing",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-missing",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-missing",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-missing",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-missing",
          "orderLineId": "DEMO-LINE1-missing",
          "seriesId": "DEMO-SERIES-A-missing",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-missing",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-missing",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-missing",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-missing",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-missing",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-missing",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-missing",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-missing",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-missing"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-missing",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-missing",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": {
        "id": "DEMO-REQUEST-missing",
        "version": "2",
        "contentDigest": "d03ebb22646982c31b70299efd1f7642c35579f72ab4ca900f260cff31d8e054",
        "content": {
          "documentRevisionId": "DEMO-APPROVED-REQUEST-missing",
          "contentDigest": "d03ebb22646982c31b70299efd1f7642c35579f72ab4ca900f260cff31d8e054"
        },
        "frozenBody": {
          "order": {
            "id": "DEMO-ORDER-missing",
            "expectedVersion": "20"
          },
          "lineChanges": [
            {
              "orderLine": {
                "id": "DEMO-LINE1-missing",
                "expectedVersion": "5"
              },
              "changeKind": "quantity",
              "newQuantity": {
                "value": "120",
                "uomId": "DEMO-UOM-PIECE"
              }
            }
          ],
          "customerEvidenceRevisionIds": [
            "DEMO-CUSTOMER-CHANGE-MAIL-missing"
          ],
          "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
          "impactPreviewRef": "DEMO-IMPACT-PREVIEW-missing",
          "commitmentChanges": [
            {
              "kind": "revise",
              "clientChangeKey": "KEEP-A",
              "orderLineId": "DEMO-LINE1-missing",
              "series": {
                "id": "DEMO-SERIES-A-missing",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-A-R2-missing",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "quantity": {
                "value": "80",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-15",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-missing",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "retire",
              "clientChangeKey": "RETIRE-B",
              "orderLineId": "DEMO-LINE1-missing",
              "series": {
                "id": "DEMO-SERIES-B-missing",
                "expectedVersion": "6"
              },
              "previousCommitment": {
                "id": "DEMO-COMMITMENT-B-R2-missing",
                "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
                "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
              },
              "retirementEvidence": {
                "documentRevisionId": "DEMO-RETIRE-B-missing",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            },
            {
              "kind": "new",
              "clientBatchKey": "NEW-DECEMBER",
              "orderLineId": "DEMO-LINE1-missing",
              "quantity": {
                "value": "40",
                "uomId": "DEMO-UOM-PIECE"
              },
              "dueOn": "2026-12-20",
              "evidence": {
                "documentRevisionId": "DEMO-CUSTOMER-CHANGE-missing",
                "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
              }
            }
          ],
          "changePolicyRevision": {
            "id": "DEMO-CHANGE-POLICY-R6",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "impactPreviewContent": {
            "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-missing",
            "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
          }
        },
        "state": "approved"
      }
    },
    "intentDigest": "cffe2de8ca0be21957bfeff68d27bbc8a3afbbc716ad75ed2154ee14ebc1e32c",
    "dependencyDigest": "92651e3d951b93f58a47a189c64524de65b0e89792e5b72c417c85fa5e794215",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-missing",
      "impactSnapshotId": "DEMO-IMPACT-missing",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-missing",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-missing",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-missing",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-missing"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-missing"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-missing",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-missing",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-missing",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-missing",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-missing",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-missing",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-missing",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "已发20支 / 已结算640元",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-missing",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-missing",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-missing",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-missing",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": {
      "id": "DEMO-REQUEST-missing",
      "version": "2",
      "state": "approved",
      "originalOrderVersion": "20",
      "contentDigest": "d03ebb22646982c31b70299efd1f7642c35579f72ab4ca900f260cff31d8e054",
      "content": {
        "documentRevisionId": "DEMO-APPROVED-REQUEST-missing",
        "contentDigest": "d03ebb22646982c31b70299efd1f7642c35579f72ab4ca900f260cff31d8e054"
      },
      "frozenBody": {
        "order": {
          "id": "DEMO-ORDER-missing",
          "expectedVersion": "20"
        },
        "lineChanges": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-missing",
              "expectedVersion": "5"
            },
            "changeKind": "quantity",
            "newQuantity": {
              "value": "120",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "customerEvidenceRevisionIds": [
          "DEMO-CUSTOMER-CHANGE-MAIL-missing"
        ],
        "requestedEffectiveAt": "2026-10-26T03:00:00.000000Z",
        "impactPreviewRef": "DEMO-IMPACT-PREVIEW-missing",
        "commitmentChanges": [
          {
            "kind": "revise",
            "clientChangeKey": "KEEP-A",
            "orderLineId": "DEMO-LINE1-missing",
            "series": {
              "id": "DEMO-SERIES-A-missing",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-A-R2-missing",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "80",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-15",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-missing",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "retire",
            "clientChangeKey": "RETIRE-B",
            "orderLineId": "DEMO-LINE1-missing",
            "series": {
              "id": "DEMO-SERIES-B-missing",
              "expectedVersion": "6"
            },
            "previousCommitment": {
              "id": "DEMO-COMMITMENT-B-R2-missing",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "retirementEvidence": {
              "documentRevisionId": "DEMO-RETIRE-B-missing",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          },
          {
            "kind": "new",
            "clientBatchKey": "NEW-DECEMBER",
            "orderLineId": "DEMO-LINE1-missing",
            "quantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-12-20",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-CHANGE-missing",
              "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
            }
          }
        ],
        "changePolicyRevision": {
          "id": "DEMO-CHANGE-POLICY-R6",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactPreviewContent": {
          "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-missing",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        }
      },
      "approvalRequestId": "DEMO-APPROVAL-REQUEST-missing"
    }
  },
  "pause": {
    "id": "DEMO-LIFECYCLE-APPROVAL-pause",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-pause",
    "intent": {
      "command": "order.pause",
      "businessDate": "2026-10-26",
      "reason": "暂停第一行新增执行",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-pause",
          "expectedVersion": "20"
        },
        "lineScopes": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-pause",
              "expectedVersion": "5"
            },
            "remainingQuantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "impactSnapshotId": "DEMO-IMPACT-pause",
        "actionPolicyRevisionId": "DEMO-LIFECYCLE-POLICY-R3",
        "effectiveAt": "2026-10-26T03:00:00.000000Z"
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-pause",
      "order": {
        "id": "DEMO-ORDER-pause",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-pause",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-pause",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-pause",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-pause",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-pause",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-pause",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "80",
          "reverseShipment": "20",
          "returnReopen": "15",
          "ordinaryReturn": "8",
          "closed": "20",
          "alreadyReopened": "5"
        },
        {
          "id": "DEMO-SERIES-C-pause",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-pause",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-pause",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-pause",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-pause",
          "orderLineId": "DEMO-LINE1-pause",
          "seriesId": "DEMO-SERIES-A-pause",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-pause",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-pause",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-pause",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-pause",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-pause",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-pause",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发80支 / 原反向20支 / 获准退回重开15支；净履约45支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-pause",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-pause",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-pause"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-pause",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-pause",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": null
    },
    "intentDigest": "64a20b50b19e594a093f217535024836ede8b4128f609ab130b16c239ff61240",
    "dependencyDigest": "0e4091a035ba7b42ecd65ab708fc8dc7ccddc9de6ddd20fa0758fe47a5c40726",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-pause",
      "impactSnapshotId": "DEMO-IMPACT-pause",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-pause",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-pause",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-pause",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-pause"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-pause"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-pause",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-pause",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-pause",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-pause",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-pause",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-pause",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-pause",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发80支 / 原反向20支 / 获准退回重开15支；净履约45支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-pause",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-pause",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-pause",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-pause",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": null
  },
  "close": {
    "id": "DEMO-LIFECYCLE-APPROVAL-close",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-close",
    "intent": {
      "command": "order.close",
      "businessDate": "2026-10-26",
      "reason": "只关闭第一批10支余量",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-close",
          "expectedVersion": "20"
        },
        "lineScopes": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-close",
              "expectedVersion": "5"
            },
            "remainingQuantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "impactSnapshotId": "DEMO-IMPACT-close",
        "actionPolicyRevisionId": "DEMO-LIFECYCLE-POLICY-R3",
        "effectiveAt": "2026-10-26T03:00:00.000000Z",
        "policyRevision": {
          "id": "DEMO-LIFECYCLE-POLICY-R3",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-close",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        },
        "commitmentClosureSelection": [
          {
            "clientMovementKey": "FIRST",
            "orderLineId": "DEMO-LINE1-close",
            "series": {
              "id": "DEMO-SERIES-A-close",
              "expectedVersion": "6"
            },
            "currentCommitmentRevision": {
              "id": "DEMO-COMMITMENT-A-R2-close",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "10",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ]
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-close",
      "order": {
        "id": "DEMO-ORDER-close",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-close",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-close",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-close",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-close",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-close",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-close",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "80",
          "reverseShipment": "20",
          "returnReopen": "15",
          "ordinaryReturn": "8",
          "closed": "20",
          "alreadyReopened": "5"
        },
        {
          "id": "DEMO-SERIES-C-close",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-close",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-close",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-close",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-close",
          "orderLineId": "DEMO-LINE1-close",
          "seriesId": "DEMO-SERIES-A-close",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-close",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-close",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-close",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-close",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-close",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-close",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发80支 / 原反向20支 / 获准退回重开15支；净履约45支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-close",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-close",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-close"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-close",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-close",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": null
    },
    "intentDigest": "2b2d6f2dfa02efae02cd8476ef6b012be56fb7568b9cdcc4f0b834f6f92e046b",
    "dependencyDigest": "4c0490de393b50fadd409209ed83803080c49b2c47c931545819f952a9509f07",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-close",
      "impactSnapshotId": "DEMO-IMPACT-close",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-close",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-close",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-close",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-close"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-close"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-close",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-close",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-close",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-close",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-close",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-close",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-close",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发80支 / 原反向20支 / 获准退回重开15支；净履约45支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-close",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-close",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-close",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-close",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": null
  },
  "closeAll": {
    "id": "DEMO-LIFECYCLE-APPROVAL-closeAll",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-closeAll",
    "intent": {
      "command": "order.close",
      "businessDate": "2026-10-26",
      "reason": "按完整范围关闭全部余量",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-closeAll",
          "expectedVersion": "20"
        },
        "lineScopes": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-closeAll",
              "expectedVersion": "5"
            },
            "remainingQuantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            }
          },
          {
            "orderLine": {
              "id": "DEMO-LINE2-closeAll",
              "expectedVersion": "3"
            },
            "remainingQuantity": {
              "value": "20",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "impactSnapshotId": "DEMO-IMPACT-closeAll",
        "actionPolicyRevisionId": "DEMO-LIFECYCLE-POLICY-R3",
        "effectiveAt": "2026-10-26T03:00:00.000000Z",
        "policyRevision": {
          "id": "DEMO-LIFECYCLE-POLICY-R3",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-closeAll",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        },
        "commitmentClosureSelection": [
          {
            "clientMovementKey": "FIRST",
            "orderLineId": "DEMO-LINE1-closeAll",
            "series": {
              "id": "DEMO-SERIES-A-closeAll",
              "expectedVersion": "6"
            },
            "currentCommitmentRevision": {
              "id": "DEMO-COMMITMENT-A-R2-closeAll",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            }
          },
          {
            "clientMovementKey": "SECOND-LINE",
            "orderLineId": "DEMO-LINE2-closeAll",
            "series": {
              "id": "DEMO-SERIES-C-closeAll",
              "expectedVersion": "6"
            },
            "currentCommitmentRevision": {
              "id": "DEMO-COMMITMENT-C-R2-closeAll",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "20",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ]
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-closeAll",
      "order": {
        "id": "DEMO-ORDER-closeAll",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-closeAll",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-closeAll",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-closeAll",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-closeAll",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-closeAll",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-closeAll",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "80",
          "reverseShipment": "20",
          "returnReopen": "15",
          "ordinaryReturn": "8",
          "closed": "20",
          "alreadyReopened": "5"
        },
        {
          "id": "DEMO-SERIES-C-closeAll",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-closeAll",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-closeAll",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-closeAll",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-closeAll",
          "orderLineId": "DEMO-LINE1-closeAll",
          "seriesId": "DEMO-SERIES-A-closeAll",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-closeAll",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-closeAll",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-closeAll",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-closeAll",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-closeAll",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-closeAll",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发80支 / 原反向20支 / 获准退回重开15支；净履约45支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-closeAll",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-closeAll",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-closeAll"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-closeAll",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-closeAll",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": null
    },
    "intentDigest": "7e9b9b032a5d800294dee653e164c6900f876e0c39722518e1e861c59a1f6839",
    "dependencyDigest": "8da9c9e2949e61861bb49d2b3186ec971bce1e9723da137177b87bcfd9868576",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-closeAll",
      "impactSnapshotId": "DEMO-IMPACT-closeAll",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-closeAll",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-closeAll",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-closeAll",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-closeAll"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-closeAll"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-closeAll",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-closeAll",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-closeAll",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-closeAll",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-closeAll",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-closeAll",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-closeAll",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发80支 / 原反向20支 / 获准退回重开15支；净履约45支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-closeAll",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-closeAll",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-closeAll",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-closeAll",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": null
  },
  "closeZero": {
    "id": "DEMO-LIFECYCLE-APPROVAL-closeZero",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-closeZero",
    "intent": {
      "command": "order.close",
      "businessDate": "2026-10-26",
      "reason": "真零余量的有据终结",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-closeZero",
          "expectedVersion": "20"
        },
        "lineScopes": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-closeZero",
              "expectedVersion": "5"
            },
            "remainingQuantity": {
              "value": "0",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "impactSnapshotId": "DEMO-IMPACT-closeZero",
        "actionPolicyRevisionId": "DEMO-LIFECYCLE-POLICY-R3",
        "effectiveAt": "2026-10-26T03:00:00.000000Z",
        "policyRevision": {
          "id": "DEMO-LIFECYCLE-POLICY-R3",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-closeZero",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        },
        "commitmentClosureSelection": []
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-closeZero",
      "order": {
        "id": "DEMO-ORDER-closeZero",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-closeZero",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-closeZero",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "closed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-closeZero",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-closeZero",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-closeZero",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-closeZero",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "100",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        },
        {
          "id": "DEMO-SERIES-C-closeZero",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-closeZero",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-closeZero",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-closeZero",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "20",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-closeZero",
          "orderLineId": "DEMO-LINE1-closeZero",
          "seriesId": "DEMO-SERIES-A-closeZero",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-closeZero",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-closeZero",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-closeZero",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-closeZero",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-closeZero",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-closeZero",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发100支 / 原反向0支 / 获准退回重开0支；净履约100支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-closeZero",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-closeZero",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-closeZero"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-closeZero",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-closeZero",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": true,
      "request": null
    },
    "intentDigest": "99f8f15ec0902aaa563e9f980d5b62ba7d0599ff265d5103ec524302dbf6a5cb",
    "dependencyDigest": "5d7c96865612208265f48ae9947cfcab8993601261d0898b9dc9416fdb4fa90f",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-closeZero",
      "impactSnapshotId": "DEMO-IMPACT-closeZero",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-closeZero",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-closeZero",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-closeZero",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-closeZero"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-closeZero"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-closeZero",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-closeZero",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-closeZero",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-closeZero",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-closeZero",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-closeZero",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-closeZero",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发100支 / 原反向0支 / 获准退回重开0支；净履约100支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-closeZero",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": true,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-closeZero",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-closeZero",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-closeZero",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "closed"
        }
      ]
    },
    "originalRequest": null
  },
  "reopen": {
    "id": "DEMO-LIFECYCLE-APPROVAL-reopen",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-reopen",
    "intent": {
      "command": "order.reopen",
      "businessDate": "2026-10-26",
      "reason": "从原关闭恢复10支",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-reopen",
          "expectedVersion": "20"
        },
        "lineScopes": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-reopen",
              "expectedVersion": "5"
            },
            "remainingQuantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "impactSnapshotId": "DEMO-IMPACT-reopen",
        "actionPolicyRevisionId": "DEMO-LIFECYCLE-POLICY-R3",
        "effectiveAt": "2026-10-26T03:00:00.000000Z",
        "policyRevision": {
          "id": "DEMO-LIFECYCLE-POLICY-R3",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-reopen",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        },
        "originalClosureMovements": [
          {
            "clientMovementKey": "FIRST",
            "orderLineId": "DEMO-LINE1-reopen",
            "series": {
              "id": "DEMO-SERIES-A-reopen",
              "expectedVersion": "6"
            },
            "currentCommitmentRevision": {
              "id": "DEMO-COMMITMENT-A-R2-reopen",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "10",
              "uomId": "DEMO-UOM-PIECE"
            },
            "originalClose": {
              "id": "DEMO-CLOSE-ORIGINAL-reopen",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            }
          }
        ]
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-reopen",
      "order": {
        "id": "DEMO-ORDER-reopen",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-reopen",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-reopen",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-reopen",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-reopen",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-reopen",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-reopen",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "80",
          "reverseShipment": "20",
          "returnReopen": "15",
          "ordinaryReturn": "8",
          "closed": "20",
          "alreadyReopened": "5"
        },
        {
          "id": "DEMO-SERIES-C-reopen",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-reopen",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-reopen",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-reopen",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-reopen",
          "orderLineId": "DEMO-LINE1-reopen",
          "seriesId": "DEMO-SERIES-A-reopen",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-reopen",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-reopen",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-reopen",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-reopen",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-reopen",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-reopen",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发80支 / 原反向20支 / 获准退回重开15支；净履约45支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-reopen",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-reopen",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-reopen"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-reopen",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-reopen",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": null
    },
    "intentDigest": "744fdf781efddf5459242a7567fa9d17d2340b6e4effd4c4c74df43c3d31e0ca",
    "dependencyDigest": "7e19b3f6f9c6c044825c71555d706290971804fad57dff30063251792ccc4bb9",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-reopen",
      "impactSnapshotId": "DEMO-IMPACT-reopen",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-reopen",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-reopen",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-reopen",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-reopen"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-reopen"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-reopen",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-reopen",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-reopen",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-reopen",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-reopen",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-reopen",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-reopen",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发80支 / 原反向20支 / 获准退回重开15支；净履约45支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-reopen",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-reopen",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-reopen",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-reopen",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": null
  },
  "reopenSplit": {
    "id": "DEMO-LIFECYCLE-APPROVAL-reopenSplit",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-reopenSplit",
    "intent": {
      "command": "order.reopen",
      "businessDate": "2026-10-26",
      "reason": "两笔合计恢复原剩余15支",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-reopenSplit",
          "expectedVersion": "20"
        },
        "lineScopes": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-reopenSplit",
              "expectedVersion": "5"
            },
            "remainingQuantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "impactSnapshotId": "DEMO-IMPACT-reopenSplit",
        "actionPolicyRevisionId": "DEMO-LIFECYCLE-POLICY-R3",
        "effectiveAt": "2026-10-26T03:00:00.000000Z",
        "policyRevision": {
          "id": "DEMO-LIFECYCLE-POLICY-R3",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-reopenSplit",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        },
        "originalClosureMovements": [
          {
            "clientMovementKey": "FIRST",
            "orderLineId": "DEMO-LINE1-reopenSplit",
            "series": {
              "id": "DEMO-SERIES-A-reopenSplit",
              "expectedVersion": "6"
            },
            "currentCommitmentRevision": {
              "id": "DEMO-COMMITMENT-A-R2-reopenSplit",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "8",
              "uomId": "DEMO-UOM-PIECE"
            },
            "originalClose": {
              "id": "DEMO-CLOSE-ORIGINAL-reopenSplit",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            }
          },
          {
            "clientMovementKey": "SECOND",
            "orderLineId": "DEMO-LINE1-reopenSplit",
            "series": {
              "id": "DEMO-SERIES-A-reopenSplit",
              "expectedVersion": "6"
            },
            "currentCommitmentRevision": {
              "id": "DEMO-COMMITMENT-A-R2-reopenSplit",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "7",
              "uomId": "DEMO-UOM-PIECE"
            },
            "originalClose": {
              "id": "DEMO-CLOSE-ORIGINAL-reopenSplit",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            }
          }
        ]
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-reopenSplit",
      "order": {
        "id": "DEMO-ORDER-reopenSplit",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-reopenSplit",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-reopenSplit",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-reopenSplit",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-reopenSplit",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-reopenSplit",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-reopenSplit",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "80",
          "reverseShipment": "20",
          "returnReopen": "15",
          "ordinaryReturn": "8",
          "closed": "20",
          "alreadyReopened": "5"
        },
        {
          "id": "DEMO-SERIES-C-reopenSplit",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-reopenSplit",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-reopenSplit",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-reopenSplit",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-reopenSplit",
          "orderLineId": "DEMO-LINE1-reopenSplit",
          "seriesId": "DEMO-SERIES-A-reopenSplit",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-reopenSplit",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-reopenSplit",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-reopenSplit",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-reopenSplit",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-reopenSplit",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-reopenSplit",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发80支 / 原反向20支 / 获准退回重开15支；净履约45支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-reopenSplit",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-reopenSplit",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-reopenSplit"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-reopenSplit",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-reopenSplit",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": null
    },
    "intentDigest": "1094a5b6e9144339400e4aa1e20cd68b2fb1b09c00145383c51eb5950903a7ac",
    "dependencyDigest": "ea4a2cfdbc6be8fa005a120f77fc71533ab1b35efa071d70324594401f5c946e",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-reopenSplit",
      "impactSnapshotId": "DEMO-IMPACT-reopenSplit",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-reopenSplit",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-reopenSplit",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-reopenSplit",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-reopenSplit"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-reopenSplit"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-reopenSplit",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-reopenSplit",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-reopenSplit",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-reopenSplit",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-reopenSplit",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-reopenSplit",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-reopenSplit",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发80支 / 原反向20支 / 获准退回重开15支；净履约45支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-reopenSplit",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-reopenSplit",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-reopenSplit",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-reopenSplit",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": null
  },
  "reopenCustomerHold": {
    "id": "DEMO-LIFECYCLE-APPROVAL-reopenCustomerHold",
    "status": "approved",
    "approver": "方正 · 独立审查人",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-reopenCustomerHold",
    "intent": {
      "command": "order.reopen",
      "businessDate": "2026-10-26",
      "reason": "恢复原量也须重核客户条件",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-reopenCustomerHold",
          "expectedVersion": "20"
        },
        "lineScopes": [
          {
            "orderLine": {
              "id": "DEMO-LINE1-reopenCustomerHold",
              "expectedVersion": "5"
            },
            "remainingQuantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "impactSnapshotId": "DEMO-IMPACT-reopenCustomerHold",
        "actionPolicyRevisionId": "DEMO-LIFECYCLE-POLICY-R3",
        "effectiveAt": "2026-10-26T03:00:00.000000Z",
        "policyRevision": {
          "id": "DEMO-LIFECYCLE-POLICY-R3",
          "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
          "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        },
        "impactContent": {
          "documentRevisionId": "DEMO-IMPACT-CONTENT-reopenCustomerHold",
          "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
        },
        "originalClosureMovements": [
          {
            "clientMovementKey": "FIRST",
            "orderLineId": "DEMO-LINE1-reopenCustomerHold",
            "series": {
              "id": "DEMO-SERIES-A-reopenCustomerHold",
              "expectedVersion": "6"
            },
            "currentCommitmentRevision": {
              "id": "DEMO-COMMITMENT-A-R2-reopenCustomerHold",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            },
            "quantity": {
              "value": "10",
              "uomId": "DEMO-UOM-PIECE"
            },
            "originalClose": {
              "id": "DEMO-CLOSE-ORIGINAL-reopenCustomerHold",
              "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
              "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
            }
          }
        ]
      }
    },
    "dependency": {
      "sourceRevision": "DEMO-SOURCE-reopenCustomerHold",
      "order": {
        "id": "DEMO-ORDER-reopenCustomerHold",
        "version": "20",
        "state": "confirmed",
        "customer": "瑞景门窗有限公司",
        "legalEntity": "北辰铝业有限公司",
        "currency": "CNY",
        "lines": [
          {
            "id": "DEMO-LINE1-reopenCustomerHold",
            "version": "5",
            "label": "第一行 · 隔热型材",
            "quantity": "100",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-11-30",
            "specRevisionId": "DEMO-SPEC-CG60-R4",
            "termsId": "DEMO-TERMS-CG60-R2",
            "state": "confirmed"
          },
          {
            "id": "DEMO-LINE2-reopenCustomerHold",
            "version": "3",
            "label": "第二行 · 装配支架",
            "quantity": "20",
            "uom": "DEMO-UOM-PIECE",
            "dueOn": "2026-12-05",
            "specRevisionId": "DEMO-SPEC-BRACKET-R2",
            "termsId": "DEMO-TERMS-BRACKET-R1",
            "state": "confirmed"
          }
        ]
      },
      "series": [
        {
          "id": "DEMO-SERIES-A-reopenCustomerHold",
          "label": "第一交付批",
          "orderLineId": "DEMO-LINE1-reopenCustomerHold",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-A-R2-reopenCustomerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-A-R1-reopenCustomerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "80",
          "reverseShipment": "20",
          "returnReopen": "15",
          "ordinaryReturn": "8",
          "closed": "20",
          "alreadyReopened": "5"
        },
        {
          "id": "DEMO-SERIES-C-reopenCustomerHold",
          "label": "支架交付批",
          "orderLineId": "DEMO-LINE2-reopenCustomerHold",
          "version": "6",
          "lifecycle": "active",
          "retiredAt": null,
          "retiredByApplicationLineId": null,
          "retirementPolicyRevisionId": null,
          "head": {
            "id": "DEMO-COMMITMENT-C-R2-reopenCustomerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "previousHead": {
            "id": "DEMO-COMMITMENT-C-R1-reopenCustomerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "shipped": "0",
          "reverseShipment": "0",
          "returnReopen": "0",
          "ordinaryReturn": "8",
          "closed": "0",
          "alreadyReopened": "0"
        }
      ],
      "closureSources": [
        {
          "id": "DEMO-CLOSE-ORIGINAL-reopenCustomerHold",
          "orderLineId": "DEMO-LINE1-reopenCustomerHold",
          "seriesId": "DEMO-SERIES-A-reopenCustomerHold",
          "currentHead": {
            "id": "DEMO-COMMITMENT-A-R2-reopenCustomerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalCommitment": {
            "id": "DEMO-COMMITMENT-A-R1-reopenCustomerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          },
          "originalQuantity": "20",
          "alreadyReopened": "5",
          "uom": "DEMO-UOM-PIECE",
          "document": {
            "id": "DEMO-CLOSE-ORIGINAL-reopenCustomerHold",
            "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
            "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
          }
        }
      ],
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-reopenCustomerHold",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-reopenCustomerHold",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-reopenCustomerHold",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发80支 / 原反向20支 / 获准退回重开15支；净履约45支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-reopenCustomerHold",
          "actual": true
        }
      ],
      "impact": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-reopenCustomerHold",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customer": "eligible",
      "adverse": [],
      "engineering": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-reopenCustomerHold"
      },
      "allocation": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-reopenCustomerHold",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-reopenCustomerHold",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "request": null
    },
    "intentDigest": "ccec9d5a2c5e54bf08174701aae765ee11f51979b32dee696fdc62ed6abe6f6b",
    "dependencyDigest": "5885ed00ff7c5bd39f2551b862072a0b3dece649ff3c0909972a8e2acdbbac45",
    "originalSource": {
      "complete": true,
      "version": "DEMO-SOURCE-reopenCustomerHold",
      "impactSnapshotId": "DEMO-IMPACT-reopenCustomerHold",
      "impactContent": {
        "documentRevisionId": "DEMO-IMPACT-CONTENT-reopenCustomerHold",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "previewRef": "DEMO-IMPACT-PREVIEW-reopenCustomerHold",
      "previewContent": {
        "documentRevisionId": "DEMO-IMPACT-PREVIEW-CONTENT-reopenCustomerHold",
        "contentDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef"
      },
      "customerEvidence": [
        "DEMO-CUSTOMER-CHANGE-MAIL-reopenCustomerHold"
      ],
      "changePolicy": {
        "id": "DEMO-CHANGE-POLICY-R6",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "actionPolicy": {
        "id": "DEMO-LIFECYCLE-POLICY-R3",
        "contentSchemaRevisionId": "DEMO-CONTENT-SCHEMA",
        "contentDigest": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
      },
      "customerEligibility": "eligible",
      "engineeringEligible": true,
      "creditAssessment": {
        "required": true,
        "result": "eligible",
        "policyRevisionId": "DEMO-CREDIT-POLICY-R4",
        "reportId": "DEMO-CREDIT-REPORT-reopenCustomerHold"
      },
      "resourceRestored": false,
      "authorityScope": "瑞景门窗 / 北辰法人 / CG-60与本次业务用途",
      "currentAdverseSignals": [],
      "allocationCapture": {
        "status": "complete",
        "count": 0,
        "archive": {
          "id": "DEMO-ALLOCATION-ABSENCE-reopenCustomerHold",
          "schemaRevisionId": "DEMO-SCHEMA-ALLOCATION-ABSENCE-reopenCustomerHold",
          "sha256": "abababababababababababababababababababababababababababababababab"
        }
      },
      "impactCapture": {
        "id": "DEMO-WHOLE-IMPACT-reopenCustomerHold",
        "schemaRevisionId": "DEMO-SCHEMA-WHOLE-IMPACT-reopenCustomerHold",
        "sha256": "abababababababababababababababababababababababababababababababab"
      },
      "impactRows": [
        {
          "domain": "工程",
          "fact": "原规格第四版；改用第五版须独立工程发布",
          "at": "2026-10-26 10:40",
          "resolution": "已有准确受控处置原件",
          "receipt": "DEMO-ENGINEERING-DISPOSITION-reopenCustomerHold",
          "actual": true
        },
        {
          "domain": "计划与现场",
          "fact": "当前待排30支 / 当前在制开工20支 / 本次报工完工12支（与发货分轴）",
          "at": "2026-10-26 10:42",
          "resolution": "新变更只作用获准目标，已发生事实保留",
          "receipt": "DEMO-SHOP-DISPOSITION-reopenCustomerHold",
          "actual": true
        },
        {
          "domain": "物料与质量",
          "fact": "已领料25公斤 / 质量隔离3支",
          "at": "2026-10-26 10:44",
          "resolution": "各域保原实物与质量处置，未用报工抵承诺",
          "receipt": "DEMO-QUALITY-DISPOSITION-reopenCustomerHold",
          "actual": true
        },
        {
          "domain": "交付与财务",
          "fact": "原发80支 / 原反向20支 / 获准退回重开15支；净履约45支。已结算640元另列，不抵承诺量。",
          "at": "2026-10-26 10:46",
          "resolution": "原发货与原价税条款保留，未伪造退回退款",
          "receipt": "DEMO-FINANCE-DISPOSITION-reopenCustomerHold",
          "actual": true
        }
      ],
      "newExecution": null,
      "terminalTransitionAllowed": false,
      "previewSignatures": {
        "quantity": {
          "kind": "quantity",
          "quantity": "120"
        },
        "date": {
          "kind": "date",
          "dueOn": "2026-12-20"
        },
        "engineering": {
          "kind": "engineering",
          "specRevisionId": "DEMO-SPEC-CG60-R5"
        },
        "price": {
          "kind": "price",
          "pricePolicyRevisionId": "DEMO-SALES-PRICE-R3"
        }
      },
      "previewEffectiveAt": "2026-10-26T03:00:00.000000Z",
      "expectedPreviewSignature": {
        "kind": "quantity",
        "quantity": "120",
        "keepQuantity": "80",
        "newBatchQuantity": "40"
      }
    },
    "originalOrder": {
      "id": "DEMO-ORDER-reopenCustomerHold",
      "version": "20",
      "state": "confirmed",
      "customer": "瑞景门窗有限公司",
      "legalEntity": "北辰铝业有限公司",
      "currency": "CNY",
      "lines": [
        {
          "id": "DEMO-LINE1-reopenCustomerHold",
          "version": "5",
          "label": "第一行 · 隔热型材",
          "quantity": "100",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-11-30",
          "specRevisionId": "DEMO-SPEC-CG60-R4",
          "termsId": "DEMO-TERMS-CG60-R2",
          "state": "confirmed"
        },
        {
          "id": "DEMO-LINE2-reopenCustomerHold",
          "version": "3",
          "label": "第二行 · 装配支架",
          "quantity": "20",
          "uom": "DEMO-UOM-PIECE",
          "dueOn": "2026-12-05",
          "specRevisionId": "DEMO-SPEC-BRACKET-R2",
          "termsId": "DEMO-TERMS-BRACKET-R1",
          "state": "confirmed"
        }
      ]
    },
    "originalRequest": null
  }
};
function freeze(x){if(x&&typeof x==="object"){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
export const requestSnapshots=freeze(requests);export const approvalDocuments=freeze(approvals);
