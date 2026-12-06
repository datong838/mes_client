// @ts-nocheck — 视觉稿移植（九十三节）
const deepFreeze = (v) => {
  if (v && typeof v === "object") {
    Object.values(v).forEach(deepFreeze);
    Object.freeze(v);
  }
  return v;
};
export const approvalDocuments = deepFreeze({
  "materializeR7": {
    "approvalId": "DEMO-INDEPENDENT-APPROVAL-materializeR7",
    "command": "order.materializeDraft",
    "reviewer": "孟远 · 独立业务审核（合成已完成原件）",
    "status": "approved",
    "reportId": "DEMO-COMPLETE-REPORT-materializeR7",
    "dependencyId": "DEMO-DEPS-materializeR7",
    "dependencyDigest": "94522b43785eb5068d4b07f861375f10ab1a96b0872d0391ed7bb71b87ed9949",
    "frozenIntentDigest": "6967f0ae2edb775021d1a8a06b48b78d5a2c94b2292659d30f2c2565a79265fb",
    "business": {
      "businessDate": "2026-10-26",
      "reason": "承接明远正式采购原件，两行按真实单位及条款办理",
      "payload": {
        "draft": {
          "id": "DEMO-ORDER-DRAFT-R7",
          "expectedVersion": "7"
        },
        "contentDigest": "0aa1408142a28c3bde217228c9cce4a836a7d4e908d4cbc21f90c838533e2054",
        "dependencySnapshotId": "DEMO-DEPS-materializeR7",
        "validationReportId": "DEMO-COMPLETE-REPORT-materializeR7"
      }
    },
    "sourceT": "DEMO-ORDER-T7",
    "sourceDraftBody": {
      "businessDate": "2026-10-26",
      "reason": "承接明远正式采购原件，两行按真实单位及条款办理",
      "payload": {
        "legalEntity": {
          "id": "DEMO-LEGAL-A",
          "expectedVersion": "4"
        },
        "site": {
          "id": "DEMO-SITE-1",
          "expectedVersion": "3"
        },
        "customer": {
          "id": "DEMO-CUSTOMER-MY",
          "expectedVersion": "5"
        },
        "customerOrderNo": "MY-PO-202610-027",
        "orderedOn": "2026-10-25",
        "currencyCode": "CNY",
        "lines": [
          {
            "clientLineKey": "PROFILE-L1",
            "item": {
              "id": "DEMO-ITEM-6063",
              "expectedVersion": "4"
            },
            "specRevision": {
              "id": "DEMO-SPEC-MY-R6",
              "expectedVersion": "6"
            },
            "quantity": {
              "value": "100",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-11-15",
            "pricingMode": "unit",
            "priceBasis": "piece",
            "priceUomId": "DEMO-UOM-PIECE",
            "expectedUnitPrice": "32.12345678",
            "pricePolicyRevision": {
              "id": "DEMO-PRICE-R4",
              "expectedVersion": "4"
            },
            "taxBasis": "exclusive",
            "taxRate": "0.13"
          },
          {
            "clientLineKey": "BRACKET-L2",
            "item": {
              "id": "DEMO-ITEM-BRACKET",
              "expectedVersion": "3"
            },
            "quantity": {
              "value": "50",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-11-20",
            "pricingMode": "fixed_total",
            "priceBasis": "fixed_total",
            "expectedTotalAmount": "1500",
            "amountPolicyRevisionId": "DEMO-AMOUNT-POLICY-R2",
            "taxBasis": "exclusive",
            "taxRate": "0.13"
          }
        ],
        "customerEvidenceRevisionIds": [
          "DEMO-CUSTOMER-PO-R3"
        ],
        "draftPolicyRevisionId": "DEMO-ORDER-DRAFT-POLICY-R3"
      }
    }
  },
  "confirmTwoDates": {
    "approvalId": "DEMO-INDEPENDENT-APPROVAL-confirmTwoDates",
    "command": "order.confirm",
    "reviewer": "孟远 · 独立业务审核（合成已完成原件）",
    "status": "approved",
    "reportId": "DEMO-COMPLETE-REPORT-confirmTwoDates",
    "dependencyId": "DEMO-DEPS-confirmTwoDates",
    "dependencyDigest": "0f99c3c766e8badf15ccb92806eace4286c980f782aee2ac07087e1aa34df03e",
    "frozenIntentDigest": "45a0807b3b41f9e27a12a2235906569d4d5a26a1fc4823a2fe745300bd52781b",
    "business": {
      "businessDate": "2026-10-26",
      "reason": "按独立获准40＋60支批次确认交付承诺",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-MY-030",
          "expectedVersion": "12"
        },
        "lines": [
          {
            "id": "DEMO-ORDER-MY-L1",
            "expectedVersion": "5",
            "commercialTermsRevisionId": "DEMO-TERMS-MY-R4"
          }
        ],
        "commitmentPolicyRevisionId": "DEMO-COMMITMENT-POLICY-R4",
        "commitmentBatches": [
          {
            "kind": "new",
            "clientBatchKey": "MY-BATCH-A",
            "orderLineId": "DEMO-ORDER-MY-L1",
            "quantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-11-15",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-BATCH-A-R2",
              "contentDigest": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
            }
          },
          {
            "kind": "new",
            "clientBatchKey": "MY-BATCH-B",
            "orderLineId": "DEMO-ORDER-MY-L1",
            "quantity": {
              "value": "60",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-11-20",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-BATCH-B-R2",
              "contentDigest": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
            }
          }
        ],
        "commitmentPolicyRevision": {
          "id": "DEMO-COMMITMENT-POLICY-DOC-R4",
          "contentSchemaRevisionId": "DEMO-POLICY-SCHEMA-R3",
          "contentDigest": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"
        },
        "effectiveAt": "2026-10-26T10:00:00+08:00"
      }
    }
  },
  "confirmSameDate": {
    "approvalId": "DEMO-INDEPENDENT-APPROVAL-confirmSameDate",
    "command": "order.confirm",
    "reviewer": "孟远 · 独立业务审核（合成已完成原件）",
    "status": "approved",
    "reportId": "DEMO-COMPLETE-REPORT-confirmSameDate",
    "dependencyId": "DEMO-DEPS-confirmSameDate",
    "dependencyDigest": "d9df49050ffe7fc7c91b7727f27349bae24ffc630a1fdec6de331055a62e376c",
    "frozenIntentDigest": "d2b049d095877444b0ee25e999a75ef2bc654876f22986745ca4122f29019574",
    "business": {
      "businessDate": "2026-10-26",
      "reason": "按独立获准40＋60支批次确认交付承诺",
      "payload": {
        "order": {
          "id": "DEMO-ORDER-MY-030",
          "expectedVersion": "12"
        },
        "lines": [
          {
            "id": "DEMO-ORDER-MY-L1",
            "expectedVersion": "5",
            "commercialTermsRevisionId": "DEMO-TERMS-MY-R4"
          }
        ],
        "commitmentPolicyRevisionId": "DEMO-COMMITMENT-POLICY-R4",
        "commitmentBatches": [
          {
            "kind": "new",
            "clientBatchKey": "MY-BATCH-A",
            "orderLineId": "DEMO-ORDER-MY-L1",
            "quantity": {
              "value": "40",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-11-15",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-BATCH-A-R2",
              "contentDigest": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
            }
          },
          {
            "kind": "new",
            "clientBatchKey": "MY-BATCH-B",
            "orderLineId": "DEMO-ORDER-MY-L1",
            "quantity": {
              "value": "60",
              "uomId": "DEMO-UOM-PIECE"
            },
            "dueOn": "2026-11-15",
            "evidence": {
              "documentRevisionId": "DEMO-CUSTOMER-BATCH-B-R2",
              "contentDigest": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
            }
          }
        ],
        "commitmentPolicyRevision": {
          "id": "DEMO-COMMITMENT-POLICY-DOC-R4",
          "contentSchemaRevisionId": "DEMO-POLICY-SCHEMA-R3",
          "contentDigest": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc"
        },
        "effectiveAt": "2026-10-26T10:00:00+08:00"
      }
    }
  },
  "unitTerms": {
    "approvalId": "DEMO-INDEPENDENT-APPROVAL-unitTerms",
    "command": "order.publishCommercialTerms",
    "reviewer": "孟远 · 独立业务审核（合成已完成原件）",
    "status": "approved",
    "reportId": "DEMO-COMPLETE-REPORT-unitTerms",
    "dependencyId": "DEMO-DEPS-unitTerms",
    "dependencyDigest": "f95231d22d0337b7273c43da614928961fe44cdd96193ccf453f209753476db2",
    "frozenIntentDigest": "c8d35e85f4493c03056905d1e784123ea8017dbf60f58a8b7e6af1f051410686",
    "business": {
      "businessDate": "2026-10-26",
      "reason": "按原获准实际100支范围发布新单位价",
      "payload": {
        "orderLine": {
          "id": "DEMO-ORDER-MY-L1",
          "expectedVersion": "5"
        },
        "previousTermsId": "DEMO-TERMS-MY-R4",
        "scopeQuantity": {
          "value": "100",
          "uomId": "DEMO-UOM-PIECE"
        },
        "pricingMode": "unit",
        "priceBasis": "piece",
        "priceUomId": "DEMO-UOM-PIECE",
        "unitPrice": "33.12345678",
        "pricePolicyRevisionId": "DEMO-PRICE-POLICY-R5",
        "currencyCode": "CNY",
        "taxBasis": "exclusive",
        "taxRate": "0.13",
        "roundingPolicyRevisionId": "DEMO-ROUND-R3",
        "algorithmRevisionId": "DEMO-AMOUNT-ALGORITHM-R3",
        "evidenceRevisionId": "DEMO-CUSTOMER-TERMS-R3",
        "sourceDigest": "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd"
      }
    }
  },
  "fixedTerms": {
    "approvalId": "DEMO-INDEPENDENT-APPROVAL-fixedTerms",
    "command": "order.publishCommercialTerms",
    "reviewer": "孟远 · 独立业务审核（合成已完成原件）",
    "status": "approved",
    "reportId": "DEMO-COMPLETE-REPORT-fixedTerms",
    "dependencyId": "DEMO-DEPS-fixedTerms",
    "dependencyDigest": "3f4624ac8f950d5da25ed17e5d7d58a68eb18a8616a32efcea21983daee9d578",
    "frozenIntentDigest": "79e26fdab47f0d0cb58fd82c28de1d77f4adfa2d9f2a60c8532a83765ecd9bc0",
    "business": {
      "businessDate": "2026-10-26",
      "reason": "按原获准实际100支范围发布固定总额",
      "payload": {
        "orderLine": {
          "id": "DEMO-ORDER-MY-L1",
          "expectedVersion": "5"
        },
        "previousTermsId": "DEMO-TERMS-MY-R4",
        "scopeQuantity": {
          "value": "100",
          "uomId": "DEMO-UOM-PIECE"
        },
        "pricingMode": "fixed_total",
        "priceBasis": "fixed_total",
        "fixedTotalAmount": "3000",
        "amountPolicyRevisionId": "DEMO-AMOUNT-POLICY-R3",
        "currencyCode": "CNY",
        "taxBasis": "exclusive",
        "taxRate": "0.13",
        "roundingPolicyRevisionId": "DEMO-ROUND-R3",
        "algorithmRevisionId": "DEMO-AMOUNT-ALGORITHM-R3",
        "evidenceRevisionId": "DEMO-CUSTOMER-TERMS-R3",
        "sourceDigest": "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd"
      }
    }
  }
});
