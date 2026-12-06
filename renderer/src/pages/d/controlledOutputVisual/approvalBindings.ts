// @ts-nocheck — 视觉稿移植（九十一节）
function canonical(v){if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';return JSON.stringify(v);}
function freeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}
const registry=freeze({
  "dataset": {
    "identity": {
      "command": "dataset.publish",
      "av": "AV458-08a51514a3d456f66c6d",
      "unit": "UNIT515-317d824a5ad50d8e2f3f6aa4",
      "caller": "interactive_main"
    },
    "target": {
      "id": "DS-READY",
      "version": "3",
      "status": "draft",
      "draftId": "DS-DRAFT-READY",
      "body": {
        "code": "DS-OPS-NEW",
        "name": "获准批次库存输出",
        "resolverKey": "ops.inventory.snapshot.v1",
        "resolverManifestRevisionId": "RESOLVER-OPS-1",
        "parameterContractRevisionId": "PARAM-CONTRACT-OPS-1",
        "parameterQueryRevisionId": "PARAM-QUERY-OPS-1",
        "accessPolicyRevisionId": "ACCESS-OPS-1",
        "columns": [
          {
            "name": "lot",
            "title": "批次",
            "valueType": "text",
            "nullable": false,
            "fieldPurpose": "operations"
          },
          {
            "name": "quantity",
            "title": "数量",
            "valueType": "decimal",
            "precision": 20,
            "scale": 6,
            "uomId": "UOM-KG",
            "nullable": false,
            "fieldPurpose": "operations"
          }
        ]
      },
      "digest": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "approval": "APPROVAL-DATASET-3",
      "dependency": "DEPENDENCY-DATASET-3",
      "validation": "VALIDATION-DATASET-3",
      "reviewer": "INDEPENDENT-REVIEWER",
      "author": "DATASET-AUTHOR",
      "scope": "OPS-FIELD-SCOPE",
      "from": "2026-10-26T08:00:00+08:00",
      "until": "2026-11-26T18:00:00+08:00",
      "resolverRevisionId": "RESOLVER-ALGORITHM-REV-1"
    }
  },
  "template": {
    "identity": {
      "command": "template.publish",
      "av": "AV458-7dd9500d15fba4c706d8",
      "unit": "UNIT515-efbc259a3c704ad7d7bf6703",
      "caller": "interactive_main"
    },
    "target": {
      "id": "REPORT-DEF-READY",
      "version": "4",
      "status": "draft",
      "draftId": "TEMPLATE-DRAFT-READY",
      "body": {
        "code": "TPL-OPS-NEW",
        "name": "批次库存阅读模板",
        "templateKind": "report",
        "datasetRevision": {
          "id": "DS-PUBLISHED",
          "version": "7"
        },
        "documentRevisionId": "TEMPLATE-BYTES-CLEAN",
        "documentDigest": "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
        "layoutContractRevisionId": "LAYOUT-A4-PDF-1",
        "renderer": "RENDERER-PDF-1",
        "locale": "zh-CN",
        "fontPolicy": "FONT-CJK-FIXED-1"
      },
      "digest": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      "approval": "APPROVAL-TEMPLATE-4",
      "dependency": "DEPENDENCY-TEMPLATE-4",
      "validation": "VALIDATION-TEMPLATE-4",
      "reviewer": "INDEPENDENT-REVIEWER",
      "author": "TEMPLATE-AUTHOR",
      "scope": "OPS-FIELD-SCOPE",
      "from": "2026-10-26T08:00:00+08:00",
      "until": "2026-11-26T18:00:00+08:00",
      "revisionNo": 2
    }
  },
  "reprint": {
    "identity": {
      "command": "label.reprintApproved",
      "av": "AV460-eade2d4286c26859b69e",
      "unit": "UNIT515-7db7ee50f186d89de6af36d5",
      "caller": "interactive_subtask"
    },
    "originalJob": {
      "id": "JOB-LABEL-READY",
      "version": "5",
      "template": "REPORT-DEF-LABEL-PUBLISHED",
      "state": "ready"
    },
    "originalExecution": {
      "id": "EXECUTION-ORIGINAL",
      "version": "3",
      "state": "succeeded",
      "labelObject": "LABEL-LOT42",
      "evidence": "EXECUTION-EVIDENCE-RECEIVED"
    },
    "intent": {
      "labelObjectId": "LABEL-LOT42",
      "templateRevisionId": "REPORT-DEF-LABEL-PUBLISHED",
      "copyCount": 2,
      "reprintPurpose": "replace_damaged_label",
      "terminalId": "TERMINAL-DESKTOP-01",
      "printerBindingId": "PRINTER-BOUND-01"
    },
    "approval": {
      "id": "APPROVAL-REPRINT-LOT42-2",
      "scope": "OPS-LABEL-SCOPE",
      "dependency": "DEPENDENCY-REPRINT-LOT42",
      "report": "REVIEW-REPRINT-LOT42",
      "from": "2026-10-26T08:00:00+08:00",
      "until": "2026-10-26T18:00:00+08:00"
    }
  },
  "sealedComplete": {
    "id": "SNAPSHOT-COMPLETE",
    "digest": "ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff",
    "subject": "SUBJECT-SNAPSHOT-COMPLETE",
    "complete": true,
    "rowCount": "2",
    "scope": "OPS-FIELD-SCOPE",
    "dataset": "DS-PUBLISHED",
    "datasetVersion": "7",
    "datasetDigest": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
    "parameterQuery": "PARAM-QUERY-OPS-1",
    "parameters": "固定原asOf/站点/源水位",
    "asOf": "2026-10-26T09:00:00+08:00"
  },
  "sealedEmpty": {
    "id": "SNAPSHOT-EMPTY",
    "digest": "1111111111111111111111111111111111111111111111111111111111111111",
    "subject": "SUBJECT-SNAPSHOT-EMPTY",
    "complete": true,
    "rowCount": "0",
    "scope": "OPS-FIELD-SCOPE",
    "dataset": "DS-PUBLISHED",
    "datasetVersion": "7",
    "datasetDigest": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
    "parameterQuery": "PARAM-QUERY-OPS-1",
    "parameters": "真实完整空集/表头，非缺源",
    "asOf": "2026-10-26T09:00:00+08:00"
  },
  "sealedMissing": {
    "id": "SNAPSHOT-DIAGNOSTIC",
    "digest": "2222222222222222222222222222222222222222222222222222222222222222",
    "subject": "SUBJECT-SNAPSHOT-DIAGNOSTIC",
    "complete": false,
    "rowCount": null,
    "scope": "OPS-FIELD-SCOPE",
    "dataset": "DS-PUBLISHED",
    "datasetVersion": "7",
    "datasetDigest": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
    "parameterQuery": "PARAM-QUERY-OPS-1",
    "parameters": "缺一个来源分片；正式准入阻断",
    "asOf": "2026-10-26T09:00:00+08:00"
  },
  "datasetConsumer": {
    "id": "DS-PUBLISHED",
    "version": "7",
    "status": "published",
    "body": {
      "code": "DS-OPS-NEW",
      "name": "获准批次库存输出",
      "resolverKey": "ops.inventory.snapshot.v1",
      "resolverManifestRevisionId": "RESOLVER-OPS-1",
      "parameterContractRevisionId": "PARAM-CONTRACT-OPS-1",
      "parameterQueryRevisionId": "PARAM-QUERY-OPS-1",
      "accessPolicyRevisionId": "ACCESS-OPS-1",
      "columns": [
        {
          "name": "lot",
          "title": "批次",
          "valueType": "text",
          "nullable": false,
          "fieldPurpose": "operations"
        },
        {
          "name": "quantity",
          "title": "数量",
          "valueType": "decimal",
          "precision": 20,
          "scale": 6,
          "uomId": "UOM-KG",
          "nullable": false,
          "fieldPurpose": "operations"
        }
      ]
    },
    "digest": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
    "resolverRevisionId": "RESOLVER-ALGORITHM-REV-1"
  },
  "templateConsumer": {
    "id": "REPORT-DEF-PUBLISHED",
    "version": "8",
    "status": "published",
    "body": {
      "code": "TPL-OPS-NEW",
      "name": "批次库存阅读模板",
      "templateKind": "report",
      "datasetRevision": {
        "id": "DS-PUBLISHED",
        "version": "7"
      },
      "documentRevisionId": "TEMPLATE-BYTES-CLEAN",
      "documentDigest": "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
      "layoutContractRevisionId": "LAYOUT-A4-PDF-1",
      "renderer": "RENDERER-PDF-1",
      "locale": "zh-CN",
      "fontPolicy": "FONT-CJK-FIXED-1"
    },
    "digest": "dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd",
    "revisionNo": 1
  },
  "templateLabel": {
    "identity": {
      "command": "template.publish",
      "av": "AV458-7dd9500d15fba4c706d8",
      "unit": "UNIT515-efbc259a3c704ad7d7bf6703",
      "caller": "interactive_main"
    },
    "target": {
      "id": "REPORT-DEF-LABEL-READY",
      "version": "4",
      "status": "draft",
      "draftId": "LABEL-DRAFT-READY",
      "body": {
        "code": "TPL-LABEL-APPROVED",
        "name": "批次标签模板",
        "templateKind": "label",
        "datasetRevision": {
          "id": "DS-PUBLISHED",
          "version": "7"
        },
        "documentRevisionId": "TEMPLATE-BYTES-CLEAN",
        "documentDigest": "eeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee",
        "layoutContractRevisionId": "LAYOUT-LABEL-60-1",
        "renderer": "RENDERER-LABEL-1",
        "locale": "zh-CN",
        "fontPolicy": "FONT-CJK-FIXED-1"
      },
      "digest": "863c2ce3e265db0d278082a9e6a6ea7ea1e12357daed8a5df94d3f66cc48fcff",
      "approval": "APPROVAL-LABEL-TEMPLATE-4",
      "dependency": "DEPENDENCY-LABEL-TEMPLATE-4",
      "validation": "VALIDATION-LABEL-TEMPLATE-4",
      "reviewer": "INDEPENDENT-REVIEWER",
      "author": "TEMPLATE-AUTHOR",
      "scope": "OPS-FIELD-SCOPE",
      "from": "2026-10-26T08:00:00+08:00",
      "until": "2026-11-26T18:00:00+08:00",
      "revisionNo": 1
    }
  }
});
export const matches=(name,candidate)=>canonical(candidate)===canonical(registry[name]);
export const fixture=name=>structuredClone(registry[name]);
export {canonical};
