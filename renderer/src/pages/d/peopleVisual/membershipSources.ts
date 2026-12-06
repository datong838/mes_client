// @ts-nocheck — 视觉稿移植（九十节）
// Fixed synthetic independent source records; no real writer, approval, collector or native envelope.
export default {
  "scope": "independent_local_synthetic_membership_not_real_approval",
  "tenantId": "19040000-0000-4000-8000-000000000100",
  "observedAt": "2026-10-28T00:00:00.000000+08:00",
  "resource": {
    "id": "19040000-0000-4000-8000-000000000001",
    "tenant_id": "19040000-0000-4000-8000-000000000100",
    "site_id": "19040000-0000-4000-8000-000000000002",
    "kind": "team",
    "state": "active",
    "version": "9007199254741093",
    "constraints_epoch": "9007199254741193"
  },
  "actorAccountId": "19040000-0000-4000-8000-000000000101",
  "accounts": [
    {
      "id": "19040000-0000-4000-8000-000000000101",
      "personId": "19040000-0000-4000-8000-000000000111"
    },
    {
      "id": "19040000-0000-4000-8000-000000000105",
      "personId": "19040000-0000-4000-8000-000000000115"
    },
    {
      "id": "19040000-0000-4000-8000-000000000106",
      "personId": "19040000-0000-4000-8000-000000000115"
    }
  ],
  "policy": {
    "id": "19040000-0000-4000-8000-000000000070",
    "approved": false,
    "localOnly": true,
    "allowRetrospectiveWithinOriginal": true,
    "requireIncreasingEffectiveAt": true,
    "retainBookingAndHold": true,
    "grantsStart": false
  },
  "members": [
    {
      "id": "19040000-0000-4000-8000-000000000021",
      "tenant_id": "19040000-0000-4000-8000-000000000100",
      "team_resource_id": "19040000-0000-4000-8000-000000000001",
      "employee_id": "19040000-0000-4000-8000-000000000011",
      "effective_from": "2026-10-01T00:00:00.000000+08:00",
      "valid_until": "2026-10-31T00:00:00.000000+08:00",
      "policy_revision_id": "19040000-0000-4000-8000-000000000070",
      "evidence_revision_id": "19040000-0000-4000-8000-000000000071",
      "approval_id": "19040000-0000-4000-8000-000000000072"
    },
    {
      "id": "19040000-0000-4000-8000-000000000022",
      "tenant_id": "19040000-0000-4000-8000-000000000100",
      "team_resource_id": "19040000-0000-4000-8000-000000000001",
      "employee_id": "19040000-0000-4000-8000-000000000012",
      "effective_from": "2026-11-01T00:00:00.000000+08:00",
      "valid_until": "2026-12-01T00:00:00.000000+08:00",
      "policy_revision_id": "19040000-0000-4000-8000-000000000070",
      "evidence_revision_id": "19040000-0000-4000-8000-000000000071",
      "approval_id": "19040000-0000-4000-8000-000000000072"
    },
    {
      "id": "19040000-0000-4000-8000-000000000023",
      "tenant_id": "19040000-0000-4000-8000-000000000100",
      "team_resource_id": "19040000-0000-4000-8000-000000000001",
      "employee_id": "19040000-0000-4000-8000-000000000013",
      "effective_from": "2026-10-01T00:00:00.000000+08:00",
      "valid_until": "2026-10-31T00:00:00.000000+08:00",
      "policy_revision_id": "19040000-0000-4000-8000-000000000070",
      "evidence_revision_id": "19040000-0000-4000-8000-000000000071",
      "approval_id": "19040000-0000-4000-8000-000000000072"
    },
    {
      "id": "19040000-0000-4000-8000-000000000024",
      "tenant_id": "19040000-0000-4000-8000-000000000100",
      "team_resource_id": "19040000-0000-4000-8000-000000000001",
      "employee_id": "19040000-0000-4000-8000-000000000014",
      "effective_from": "2026-10-01T00:00:00.000000+08:00",
      "valid_until": "2026-10-31T00:00:00.000000+08:00",
      "policy_revision_id": "19040000-0000-4000-8000-000000000070",
      "evidence_revision_id": "19040000-0000-4000-8000-000000000071",
      "approval_id": "19040000-0000-4000-8000-000000000072"
    }
  ],
  "resolutions": [
    {
      "id": "19040000-0000-4000-8000-000000000301",
      "tenant_id": "19040000-0000-4000-8000-000000000100",
      "member_id": "19040000-0000-4000-8000-000000000023",
      "team_resource_id": "19040000-0000-4000-8000-000000000001",
      "employee_id": "19040000-0000-4000-8000-000000000013",
      "sequence_no": "1",
      "previous_sequence_no": null,
      "previous_resolution_id": null,
      "action": "close",
      "effective_at": "2026-10-08T00:00:00.000000+08:00",
      "policy_revision_id": "19040000-0000-4000-8000-000000000070",
      "approval_id": "19040000-0000-4000-8000-000000000073",
      "evidence_revision_id": "19040000-0000-4000-8000-000000000074",
      "impact_snapshot_id": "19040000-0000-4000-8000-000000000075",
      "receipt_id": "19040000-0000-4000-8000-000000000076"
    }
  ],
  "bookings": [
    {
      "id": "19040000-0000-4000-8000-000000000201",
      "tenant_id": "19040000-0000-4000-8000-000000000100",
      "resource_id": "19040000-0000-4000-8000-000000000001",
      "starts_at": "2026-10-20T00:00:00.000000+08:00",
      "ends_at": "2026-10-21T00:00:00.000000+08:00",
      "is_active": true,
      "version": "9007199254741293",
      "constraints_epoch": "9007199254741193"
    }
  ],
  "liveHolds": [
    {
      "id": "19040000-0000-4000-8000-000000000202",
      "tenant_id": "19040000-0000-4000-8000-000000000100",
      "resource_id": "19040000-0000-4000-8000-000000000001",
      "started_at": "2026-10-19T00:00:00.000000+08:00",
      "cleared_at": null,
      "is_active": true,
      "version": "9007199254741393"
    }
  ],
  "assignmentFrames": [
    {
      "id": "19040000-0000-4000-8000-000000000203",
      "scope": "local_synthetic_read_projection",
      "version": "9007199254741493",
      "employeeId": "19040000-0000-4000-8000-000000000011",
      "from": "2026-10-01T00:00:00.000000+08:00",
      "until": "2026-10-31T00:00:00.000000+08:00"
    }
  ],
  "qualifications": [
    {
      "id": "19040000-0000-4000-8000-000000000204",
      "employeeId": "19040000-0000-4000-8000-000000000011",
      "operationTypeId": "19040000-0000-4000-8000-000000000205",
      "validFrom": "2026-10-01",
      "validTo": null,
      "version": "9007199254741593"
    }
  ],
  "historicalLabor": [
    {
      "id": "19040000-0000-4000-8000-000000000206",
      "amount": "88.000000",
      "sourceVersion": "9007199254741693"
    }
  ],
  "historicalPayroll": [
    {
      "id": "19040000-0000-4000-8000-000000000207",
      "amount": "2800.0000",
      "sourceVersion": "9007199254741793"
    }
  ],
  "scenarios": [
    {
      "name": "closeA",
      "label": "甲成员10日退出",
      "business": {
        "businessDate": "2026-10-28",
        "reason": "甲成员10日退出，保留原成员和资源占用，另核实际开工",
        "approvalRef": "19040000-0000-4000-8000-000000000700",
        "payload": {
          "resource": {
            "id": "19040000-0000-4000-8000-000000000001",
            "expectedVersion": "9007199254741093"
          },
          "memberId": "19040000-0000-4000-8000-000000000021",
          "action": "close",
          "effectiveAt": "2026-10-10T00:00:00.000000+08:00",
          "impactSnapshotId": "19040000-0000-4000-8000-000000000400",
          "policyRevisionId": "19040000-0000-4000-8000-000000000070",
          "evidenceRevisionId": "19040000-0000-4000-8000-000000000500"
        }
      },
      "impact": {
        "id": "19040000-0000-4000-8000-000000000400",
        "resourceId": "19040000-0000-4000-8000-000000000001",
        "resourceVersion": "9007199254741093",
        "constraintsEpoch": "9007199254741193",
        "memberId": "19040000-0000-4000-8000-000000000021",
        "action": "close",
        "effectiveAt": "2026-10-10T00:00:00.000000+08:00",
        "complete": true,
        "bookings": [
          "19040000-0000-4000-8000-000000000201"
        ],
        "liveHolds": [
          "19040000-0000-4000-8000-000000000202"
        ],
        "assignmentFrames": [
          "19040000-0000-4000-8000-000000000203"
        ],
        "qualifications": [
          "19040000-0000-4000-8000-000000000204"
        ],
        "disposition": "retain_original_booking_and_hold_require_independent_next_start_checks",
        "trustedIssuer": false
      },
      "evidence": {
        "id": "19040000-0000-4000-8000-000000000500",
        "rootId": "19040000-0000-4000-8000-000000000600",
        "schemaId": "local.synthetic.membership-evidence.1",
        "body": {
          "resourceId": "19040000-0000-4000-8000-000000000001",
          "memberId": "19040000-0000-4000-8000-000000000021",
          "action": "close",
          "effectiveAt": "2026-10-10T00:00:00.000000+08:00",
          "observedAt": "2026-10-28T00:00:00.000000+08:00",
          "reason": "甲成员10日退出，保留原成员和资源占用，另核实际开工"
        },
        "trustedIssuer": false,
        "contentDigest": "1c13c1d136608c65559023f90bc470f397204db1f1011b6e827ce03f71144f46"
      },
      "approval": {
        "id": "19040000-0000-4000-8000-000000000700",
        "commandCode": "resource.resolveTeamMembership",
        "actionVariantKey": "AV460-b2af487efd084a86f7a9",
        "approverAccountId": "19040000-0000-4000-8000-000000000105",
        "intentDigest": "16a7f99a448ce4d22055fe0922f1f983a8414dc32813aa63c0b829b4ca0fde99",
        "state": "accepted_local_scenario",
        "trustedIssuer": false,
        "current": true
      }
    },
    {
      "name": "restoreA",
      "label": "甲成员15日复归",
      "business": {
        "businessDate": "2026-10-28",
        "reason": "甲成员15日复归，保留原成员和资源占用，另核实际开工",
        "approvalRef": "19040000-0000-4000-8000-000000000701",
        "payload": {
          "resource": {
            "id": "19040000-0000-4000-8000-000000000001",
            "expectedVersion": "9007199254741094"
          },
          "memberId": "19040000-0000-4000-8000-000000000021",
          "action": "restore",
          "effectiveAt": "2026-10-15T00:00:00.000000+08:00",
          "impactSnapshotId": "19040000-0000-4000-8000-000000000401",
          "policyRevisionId": "19040000-0000-4000-8000-000000000070",
          "evidenceRevisionId": "19040000-0000-4000-8000-000000000501"
        }
      },
      "impact": {
        "id": "19040000-0000-4000-8000-000000000401",
        "resourceId": "19040000-0000-4000-8000-000000000001",
        "resourceVersion": "9007199254741094",
        "constraintsEpoch": "9007199254741194",
        "memberId": "19040000-0000-4000-8000-000000000021",
        "action": "restore",
        "effectiveAt": "2026-10-15T00:00:00.000000+08:00",
        "complete": true,
        "bookings": [
          "19040000-0000-4000-8000-000000000201"
        ],
        "liveHolds": [
          "19040000-0000-4000-8000-000000000202"
        ],
        "assignmentFrames": [
          "19040000-0000-4000-8000-000000000203"
        ],
        "qualifications": [
          "19040000-0000-4000-8000-000000000204"
        ],
        "disposition": "retain_original_booking_and_hold_require_independent_next_start_checks",
        "trustedIssuer": false
      },
      "evidence": {
        "id": "19040000-0000-4000-8000-000000000501",
        "rootId": "19040000-0000-4000-8000-000000000601",
        "schemaId": "local.synthetic.membership-evidence.1",
        "body": {
          "resourceId": "19040000-0000-4000-8000-000000000001",
          "memberId": "19040000-0000-4000-8000-000000000021",
          "action": "restore",
          "effectiveAt": "2026-10-15T00:00:00.000000+08:00",
          "observedAt": "2026-10-28T00:00:00.000000+08:00",
          "reason": "甲成员15日复归，保留原成员和资源占用，另核实际开工"
        },
        "trustedIssuer": false,
        "contentDigest": "b1f5cd0a6cac21e727d7f69f9caa7bc83ad134ee1e42e91eac2c613ce02e282b"
      },
      "approval": {
        "id": "19040000-0000-4000-8000-000000000701",
        "commandCode": "resource.resolveTeamMembership",
        "actionVariantKey": "AV460-b2af487efd084a86f7a9",
        "approverAccountId": "19040000-0000-4000-8000-000000000105",
        "intentDigest": "2a0360f4228d9a55ba9e915522c0efccebe090df4db2ffa5ee4d06fa1bf93183",
        "state": "accepted_local_scenario",
        "trustedIssuer": false,
        "current": true
      }
    },
    {
      "name": "cancelB",
      "label": "乙成员开始前取消",
      "business": {
        "businessDate": "2026-10-28",
        "reason": "乙成员开始前取消，保留原成员和资源占用，另核实际开工",
        "approvalRef": "19040000-0000-4000-8000-000000000702",
        "payload": {
          "resource": {
            "id": "19040000-0000-4000-8000-000000000001",
            "expectedVersion": "9007199254741095"
          },
          "memberId": "19040000-0000-4000-8000-000000000022",
          "action": "cancel_before_start",
          "effectiveAt": "2026-11-01T00:00:00.000000+08:00",
          "impactSnapshotId": "19040000-0000-4000-8000-000000000402",
          "policyRevisionId": "19040000-0000-4000-8000-000000000070",
          "evidenceRevisionId": "19040000-0000-4000-8000-000000000502"
        }
      },
      "impact": {
        "id": "19040000-0000-4000-8000-000000000402",
        "resourceId": "19040000-0000-4000-8000-000000000001",
        "resourceVersion": "9007199254741095",
        "constraintsEpoch": "9007199254741195",
        "memberId": "19040000-0000-4000-8000-000000000022",
        "action": "cancel_before_start",
        "effectiveAt": "2026-11-01T00:00:00.000000+08:00",
        "complete": true,
        "bookings": [
          "19040000-0000-4000-8000-000000000201"
        ],
        "liveHolds": [
          "19040000-0000-4000-8000-000000000202"
        ],
        "assignmentFrames": [
          "19040000-0000-4000-8000-000000000203"
        ],
        "qualifications": [
          "19040000-0000-4000-8000-000000000204"
        ],
        "disposition": "retain_original_booking_and_hold_require_independent_next_start_checks",
        "trustedIssuer": false
      },
      "evidence": {
        "id": "19040000-0000-4000-8000-000000000502",
        "rootId": "19040000-0000-4000-8000-000000000602",
        "schemaId": "local.synthetic.membership-evidence.1",
        "body": {
          "resourceId": "19040000-0000-4000-8000-000000000001",
          "memberId": "19040000-0000-4000-8000-000000000022",
          "action": "cancel_before_start",
          "effectiveAt": "2026-11-01T00:00:00.000000+08:00",
          "observedAt": "2026-10-28T00:00:00.000000+08:00",
          "reason": "乙成员开始前取消，保留原成员和资源占用，另核实际开工"
        },
        "trustedIssuer": false,
        "contentDigest": "3a15ec3847d083ee4c72df93346dbdd3d6f17a03f9be185d052889cf1584684c"
      },
      "approval": {
        "id": "19040000-0000-4000-8000-000000000702",
        "commandCode": "resource.resolveTeamMembership",
        "actionVariantKey": "AV460-b2af487efd084a86f7a9",
        "approverAccountId": "19040000-0000-4000-8000-000000000105",
        "intentDigest": "f3dd3614462a3640a93dd04873fc00785edbdb7250e50e3a344d2f3b9ec1dcba",
        "state": "accepted_local_scenario",
        "trustedIssuer": false,
        "current": true
      }
    },
    {
      "name": "closeD",
      "label": "丁成员退出待核",
      "business": {
        "businessDate": "2026-10-28",
        "reason": "丁成员退出待核，保留原成员和资源占用，另核实际开工",
        "approvalRef": "19040000-0000-4000-8000-000000000703",
        "payload": {
          "resource": {
            "id": "19040000-0000-4000-8000-000000000001",
            "expectedVersion": "9007199254741096"
          },
          "memberId": "19040000-0000-4000-8000-000000000024",
          "action": "close",
          "effectiveAt": "2026-10-20T00:00:00.000000+08:00",
          "impactSnapshotId": "19040000-0000-4000-8000-000000000403",
          "policyRevisionId": "19040000-0000-4000-8000-000000000070",
          "evidenceRevisionId": "19040000-0000-4000-8000-000000000503"
        }
      },
      "impact": {
        "id": "19040000-0000-4000-8000-000000000403",
        "resourceId": "19040000-0000-4000-8000-000000000001",
        "resourceVersion": "9007199254741096",
        "constraintsEpoch": "9007199254741196",
        "memberId": "19040000-0000-4000-8000-000000000024",
        "action": "close",
        "effectiveAt": "2026-10-20T00:00:00.000000+08:00",
        "complete": true,
        "bookings": [
          "19040000-0000-4000-8000-000000000201"
        ],
        "liveHolds": [
          "19040000-0000-4000-8000-000000000202"
        ],
        "assignmentFrames": [
          "19040000-0000-4000-8000-000000000203"
        ],
        "qualifications": [
          "19040000-0000-4000-8000-000000000204"
        ],
        "disposition": "retain_original_booking_and_hold_require_independent_next_start_checks",
        "trustedIssuer": false
      },
      "evidence": {
        "id": "19040000-0000-4000-8000-000000000503",
        "rootId": "19040000-0000-4000-8000-000000000603",
        "schemaId": "local.synthetic.membership-evidence.1",
        "body": {
          "resourceId": "19040000-0000-4000-8000-000000000001",
          "memberId": "19040000-0000-4000-8000-000000000024",
          "action": "close",
          "effectiveAt": "2026-10-20T00:00:00.000000+08:00",
          "observedAt": "2026-10-28T00:00:00.000000+08:00",
          "reason": "丁成员退出待核，保留原成员和资源占用，另核实际开工"
        },
        "trustedIssuer": false,
        "contentDigest": "7ae1e2f7137553e3023436c0d0e80364573086941639d3e7d2d083b29efc3dee"
      },
      "approval": {
        "id": "19040000-0000-4000-8000-000000000703",
        "commandCode": "resource.resolveTeamMembership",
        "actionVariantKey": "AV460-b2af487efd084a86f7a9",
        "approverAccountId": "19040000-0000-4000-8000-000000000105",
        "intentDigest": "9dc264167a422434da544098b798bd719eeb66c402ac6f33c722ebdebc36b5e8",
        "state": "accepted_local_scenario",
        "trustedIssuer": false,
        "current": true
      }
    }
  ]
};
