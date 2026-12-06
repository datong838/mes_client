// @ts-nocheck — 视觉稿移植（九十节）
// Independent fixed synthetic approvals. Never derive approval from prepare/current draft content.
// contentDigest is the SHA256 of this finite canonical summary, not a real signed DocRef/wire digest.
function canonical(v){if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';if(v&&typeof v==='object')return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';return JSON.stringify(v);}
function freeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}
const registry=freeze({
  "publication": {
    "identity": {
      "command": "wiki.publishApproved",
      "av": "AV458-52461abb2d5e38ca63d3",
      "unit": "UNIT515-53c02ab38ae99818b4581e63",
      "stage": "published"
    },
    "control": {
      "id": "RELEASE-REV-READY-4",
      "version": "3",
      "state": "pending",
      "owner": "ARTICLE-OPS"
    },
    "target": {
      "kind": "article_revision",
      "id": "REV-READY-4",
      "articleId": "ARTICLE-OPS",
      "parentArticleId": "ARTICLE-OPS",
      "contentHash": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"
    },
    "draft": {
      "body": {
        "code": "SOP-2026-081",
        "title": "装配前原版资料核对",
        "kind": "sop",
        "markdown": "先核对本工单获准图纸修订、物料标识与当前条件；缺项交原责任岗。本文不代生产放行或质量决定。",
        "applicability": "一厂装配岗 · 当前工艺范围",
        "from": "2026-10-26T08:00:00+08:00",
        "until": "2026-11-26T18:00:00+08:00"
      },
      "contentDigest": "03e361e39d05edf4895918e71546e0201e9d3107f80d73583c8c78350c13d7e2",
      "frozen": true,
      "id": "FROZEN-ARTICLE-4",
      "version": "2",
      "approval": "APPROVAL-ARTICLE-4",
      "validation": "VALIDATION-ARTICLE-4",
      "dependencySnapshot": "DEPENDENCY-ARTICLE-4",
      "author": "AUTHOR-01",
      "reviewer": "REVIEWER-02",
      "authorityScope": "WIKI-OPS-PURPOSE-SCOPE",
      "authorityFrom": "2026-10-26T08:00:00+08:00",
      "authorityUntil": "2026-11-26T18:00:00+08:00"
    }
  },
  "acl": {
    "identity": {
      "command": "content.access.publish",
      "av": "AV458-dd0e702b0fab1967cd63",
      "unit": "UNIT515-b4c412df800186ee32650d2f",
      "stage": "acl_published"
    },
    "control": {
      "id": "ACL-ARTICLE-OPS",
      "owner": "ARTICLE-OPS",
      "version": "6",
      "state": "active",
      "currentRevisionId": "ACL-CURRENT-WIKI-6"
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
        "ownerKind": "article",
        "ownerId": "ARTICLE-OPS",
        "scope": "WIKI-OPS-PURPOSE-SCOPE",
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
        "allCurrentPaths": "PATHS-WIKI-OPS-6",
        "grantableAssessment": "GRANTABLE-WIKI-OPS-6"
      },
      "contentDigest": "bc21a8d29ddaa40bc5babebaf1984c04b3b8d2898bc675788e38a7c6d58a4e8f",
      "frozen": true,
      "id": "ACL-WIKI-FROZEN",
      "version": "2",
      "approval": "APPROVAL-WIKI-ACL",
      "validation": "VALIDATION-ACL-WIKI-2",
      "dependencySnapshot": "DEPENDENCY-ACL-WIKI-6",
      "author": "AUTHOR-01",
      "reviewer": "REVIEWER-02",
      "authorityScope": "WIKI-OPS-PURPOSE-SCOPE",
      "authorityFrom": "2026-10-26T08:00:00+08:00",
      "authorityUntil": "2026-11-26T18:00:00+08:00"
    }
  },
  "membership": {
    "identity": {
      "command": "wiki.attachApprovedMembership",
      "av": "AV458-04d5a32bdbfde972860e",
      "unit": "UNIT515-67a6818ef3398f0e6771fcae",
      "stage": "membership_attached"
    },
    "library": {
      "id": "LIB-ROLE-QUALITY",
      "version": "4"
    },
    "target": {
      "revision": "REV-LIVE-3",
      "articleId": "ARTICLE-OPS",
      "hash": "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
      "controlVersion": "8",
      "state": "published",
      "approval": "APPROVAL-ARTICLE-3"
    },
    "plan": {
      "id": "MEMBERSHIP-PLAN-C4-REV3",
      "libraryId": "LIB-ROLE-QUALITY",
      "articleRevisionId": "REV-LIVE-3",
      "followCurrent": false,
      "viewIds": [
        "KBV-QUALITY"
      ],
      "applicability": "QUALITY-OPS-SCOPE",
      "approval": "APPROVAL-MEMBERSHIP-C4-REV3",
      "authorityFrom": "2026-10-26T08:00:00+08:00",
      "authorityUntil": "2026-11-26T18:00:00+08:00",
      "validation": "VALIDATION-MEMBERSHIP-C4",
      "dependencySnapshot": "DEPENDENCY-MEMBERSHIP-C4",
      "contentDigest": "9406f64b4fd7c38239c8c6a695aa182bdea7b17be0326237528967032d65adbd"
    }
  }
});
export function fixture(name){return structuredClone(registry[name]);}
export function bindingMatches(name,candidate){return canonical(candidate)===canonical(registry[name]);}
