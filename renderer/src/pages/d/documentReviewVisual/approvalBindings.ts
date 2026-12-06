// @ts-nocheck — 视觉稿移植（九十节）
// Independent fixed synthetic approvals. Never derive approval from prepare/current draft content.
// contentDigest is the SHA256 of this finite canonical summary, not a real signed DocRef/wire digest.
function canonical(v){if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';return JSON.stringify(v);}
function freeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}
const registry=freeze({
  "publication": {
    "identity": {
      "command": "document.publishRevision",
      "av": "AV458-0a2cfe2e7abfd464f282",
      "unit": "UNIT515-dffe25c6dbf5f7575fb7005a",
      "stage": "published"
    },
    "control": {
      "id": "RELEASE-REV-READY",
      "version": "3",
      "state": "pending",
      "owner": "DOCUMENT-OPS"
    },
    "target": {
      "kind": "document_revision",
      "id": "REV-READY",
      "contentHash": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
    },
    "draft": {
      "body": {
        "scope": "岗位操作说明 · 一厂",
        "from": "2026-10-26T08:00:00+08:00",
        "until": "2026-11-26T18:00:00+08:00",
        "dependency": "live_normative",
        "source": "SOURCE-CURRENT-VALID",
        "membership": "FIXED-MEMBERSHIP-OPS",
        "training": "TRAINING-IMPACT-OPS"
      },
      "contentDigest": "9a3e093d25aeb088b69494068309c00efa341923bb1421960fdf9a5a1feb7243",
      "frozen": true,
      "id": "PUB-DRAFT-READY",
      "version": "2",
      "approval": "APPROVAL-REV-READY-V2",
      "validation": "VALIDATION-READY",
      "dependencySnapshot": "DEPENDENCY-READY",
      "author": "AUTHOR-01",
      "reviewer": "REVIEWER-INDEPENDENT-02",
      "authorityScope": "DOC-OPS-PURPOSE-SCOPE",
      "authorityFrom": "2026-10-26T08:00:00+08:00",
      "authorityUntil": "2026-11-26T18:00:00+08:00"
    }
  },
  "acl": {
    "identity": {
      "command": "content.access.publish",
      "av": "AV458-6b55907d344437af821c",
      "unit": "UNIT515-5b5411d1e7aba6be824e7bb3",
      "stage": "acl_published"
    },
    "control": {
      "id": "ACL-DOCUMENT-OPS",
      "owner": "DOCUMENT-OPS",
      "version": "6",
      "state": "active",
      "currentRevisionId": "ACL-CURRENT-DOC-6"
    },
    "currentPolicy": {
      "allow": [
        "current_guidance",
        "historical_evidence",
        "domain_review"
      ],
      "deny": [
        "approved_export"
      ],
      "until": "2026-11-26T18:00:00+08:00"
    },
    "draft": {
      "body": {
        "ownerKind": "document",
        "ownerId": "DOCUMENT-OPS",
        "scope": "DOC-OPS-PURPOSE-SCOPE",
        "allow": [
          "current_guidance",
          "historical_evidence",
          "domain_review"
        ],
        "deny": [
          "approved_export"
        ],
        "fieldProfile": "DOC-SAFE",
        "from": "2026-10-26T08:00:00+08:00",
        "until": "2026-11-26T18:00:00+08:00",
        "allCurrentPaths": "PATHS-DOC-OPS-6",
        "grantableAssessment": "GRANTABLE-DOC-OPS-6"
      },
      "contentDigest": "06b6c0e3298a72c857e10572f47e9a9f6241793916eb8dd457cfdc849875efc3",
      "frozen": true,
      "id": "ACL-DRAFT-READY",
      "version": "2",
      "approval": "APPROVAL-ACL-READY-V2",
      "validation": "VALIDATION-ACL-DOC-2",
      "dependencySnapshot": "DEPENDENCY-ACL-DOC-6",
      "author": "AUTHOR-01",
      "reviewer": "REVIEWER-INDEPENDENT-02",
      "authorityScope": "DOC-OPS-PURPOSE-SCOPE",
      "authorityFrom": "2026-10-26T08:00:00+08:00",
      "authorityUntil": "2026-11-26T18:00:00+08:00"
    }
  }
});
export function fixture(name){return structuredClone(registry[name]);}
export function bindingMatches(name,candidate){return canonical(candidate)===canonical(registry[name]);}
