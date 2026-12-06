// @ts-nocheck — 视觉稿移植（八十五节）
// Fixed synthetic prior action snapshots and independent approvals; no UI approval producer.
const snapshots={
  "close": {
    "id": "DEMO-ACTION-SNAPSHOT-close",
    "digest": "19c9a06ce2da5be15e7c693390cd32dad6c97eb0c2d77250286913346a0472f6",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-close",
      "inputSnapshotId": "DEMO-ACTION-INPUT-close",
      "purpose": "close",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-close",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-close",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-close",
        "assignmentId": "DEMO-ASSIGNMENT-close",
        "baseReleaseId": "DEMO-OLD-RELEASE-close",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-close",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-close-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-close-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-close-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-close-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-close-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-close-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-close-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-close-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-close-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-close-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-close-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-close-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-close",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-close",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-close",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-close"
      }
    }
  },
  "change": {
    "id": "DEMO-ACTION-SNAPSHOT-change",
    "digest": "8ca1518a80608ecc1c1963c7ccb50756f04f973fc7d3322027060282358b631c",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-change",
      "inputSnapshotId": "DEMO-ACTION-INPUT-change",
      "purpose": "change",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-change",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-change",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-change",
        "assignmentId": "DEMO-ASSIGNMENT-change",
        "baseReleaseId": "DEMO-OLD-RELEASE-change",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-change",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-change-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-change-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-change-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-change-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-change-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-change-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-change-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-change-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-change-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-change-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-change-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-change-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-change",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-change",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-change",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-change",
        "newReservationPlan": [
          {
            "candidateId": "DEMO-CANDIDATE-A-change",
            "quantity": "7",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-change"
          },
          {
            "candidateId": "DEMO-CANDIDATE-B-change",
            "quantity": "5",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-change"
          }
        ]
      }
    }
  },
  "changeConditional": {
    "id": "DEMO-ACTION-SNAPSHOT-changeConditional",
    "digest": "70627add3ad97261e891160dc602196b1dba549b362f46ba87836c87b1ef94cd",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-changeConditional",
      "inputSnapshotId": "DEMO-ACTION-INPUT-changeConditional",
      "purpose": "change",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeConditional",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeConditional",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeConditional",
        "assignmentId": "DEMO-ASSIGNMENT-changeConditional",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeConditional",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeConditional",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-changeConditional-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeConditional-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeConditional-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeConditional-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeConditional-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeConditional-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeConditional-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeConditional-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeConditional-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeConditional-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeConditional-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeConditional-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-changeConditional",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-changeConditional",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-changeConditional",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeConditional",
        "newReservationPlan": [
          {
            "candidateId": "DEMO-CANDIDATE-A-changeConditional",
            "quantity": "7",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeConditional"
          },
          {
            "candidateId": "DEMO-CANDIDATE-B-changeConditional",
            "quantity": "5",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeConditional"
          }
        ]
      }
    }
  },
  "changeQuantity": {
    "id": "DEMO-ACTION-SNAPSHOT-changeQuantity",
    "digest": "56b2fb98a5c4f6f8c379b578cd6e27495e3c585d5098eb2c77cb04c111386e79",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-changeQuantity",
      "inputSnapshotId": "DEMO-ACTION-INPUT-changeQuantity",
      "purpose": "change",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeQuantity",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeQuantity",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeQuantity",
        "assignmentId": "DEMO-ASSIGNMENT-changeQuantity",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeQuantity",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeQuantity",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-changeQuantity-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeQuantity-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeQuantity-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeQuantity-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeQuantity-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeQuantity-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeQuantity-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeQuantity-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeQuantity-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeQuantity-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeQuantity-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeQuantity-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-changeQuantity",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-changeQuantity",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-changeQuantity",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeQuantity",
        "newReservationPlan": [
          {
            "candidateId": "DEMO-CANDIDATE-A-changeQuantity",
            "quantity": "7",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeQuantity"
          },
          {
            "candidateId": "DEMO-CANDIDATE-B-changeQuantity",
            "quantity": "5",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeQuantity"
          }
        ]
      }
    }
  },
  "changeCandidate": {
    "id": "DEMO-ACTION-SNAPSHOT-changeCandidate",
    "digest": "d56b5431806af39ee642c3bffa0070d859a2e5449ae64cdae95df1d61c086707",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-changeCandidate",
      "inputSnapshotId": "DEMO-ACTION-INPUT-changeCandidate",
      "purpose": "change",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeCandidate",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeCandidate",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeCandidate",
        "assignmentId": "DEMO-ASSIGNMENT-changeCandidate",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeCandidate",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeCandidate",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-changeCandidate-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCandidate-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCandidate-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCandidate-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCandidate-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCandidate-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCandidate-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCandidate-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCandidate-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCandidate-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCandidate-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCandidate-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-changeCandidate",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-changeCandidate",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-changeCandidate",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeCandidate",
        "newReservationPlan": [
          {
            "candidateId": "DEMO-CANDIDATE-A-changeCandidate",
            "quantity": "7",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeCandidate"
          },
          {
            "candidateId": "DEMO-CANDIDATE-B-changeCandidate",
            "quantity": "5",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeCandidate"
          }
        ]
      }
    }
  },
  "changeResource": {
    "id": "DEMO-ACTION-SNAPSHOT-changeResource",
    "digest": "de8af39f2c07c53a229a1f916903042f8c6eb9614ebe4844d8cde3f3d65c35bf",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-changeResource",
      "inputSnapshotId": "DEMO-ACTION-INPUT-changeResource",
      "purpose": "change",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeResource",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeResource",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeResource",
        "assignmentId": "DEMO-ASSIGNMENT-changeResource",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeResource",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeResource",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-changeResource-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeResource-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeResource-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeResource-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeResource-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeResource-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeResource-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeResource-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeResource-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeResource-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeResource-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeResource-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-changeResource",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-changeResource",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-changeResource",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeResource",
        "newReservationPlan": [
          {
            "candidateId": "DEMO-CANDIDATE-A-changeResource",
            "quantity": "7",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeResource"
          },
          {
            "candidateId": "DEMO-CANDIDATE-B-changeResource",
            "quantity": "5",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeResource"
          }
        ]
      }
    }
  },
  "changeMaterial": {
    "id": "DEMO-ACTION-SNAPSHOT-changeMaterial",
    "digest": "7777a48bfac088427a4d5ee55d651ea70615e1027e8fce16bd7a50b58e75cfa4",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-changeMaterial",
      "inputSnapshotId": "DEMO-ACTION-INPUT-changeMaterial",
      "purpose": "change",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeMaterial",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeMaterial",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeMaterial",
        "assignmentId": "DEMO-ASSIGNMENT-changeMaterial",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeMaterial",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeMaterial",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-changeMaterial-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeMaterial-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeMaterial-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeMaterial-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeMaterial-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeMaterial-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeMaterial-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeMaterial-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeMaterial-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeMaterial-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeMaterial-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeMaterial-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-changeMaterial",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-changeMaterial",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-changeMaterial",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeMaterial",
        "newReservationPlan": [
          {
            "candidateId": "DEMO-CANDIDATE-A-changeMaterial",
            "quantity": "7",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeMaterial"
          },
          {
            "candidateId": "DEMO-CANDIDATE-B-changeMaterial",
            "quantity": "5",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeMaterial"
          }
        ]
      }
    }
  },
  "changeCustomer": {
    "id": "DEMO-ACTION-SNAPSHOT-changeCustomer",
    "digest": "af789c69842df6d1b01dfa54f7d09d9439f6f0d61ce5685c20690ccfab849392",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-changeCustomer",
      "inputSnapshotId": "DEMO-ACTION-INPUT-changeCustomer",
      "purpose": "change",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeCustomer",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeCustomer",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeCustomer",
        "assignmentId": "DEMO-ASSIGNMENT-changeCustomer",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeCustomer",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeCustomer",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-changeCustomer-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCustomer-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCustomer-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCustomer-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCustomer-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCustomer-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCustomer-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCustomer-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCustomer-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCustomer-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCustomer-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeCustomer-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-changeCustomer",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-changeCustomer",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-changeCustomer",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeCustomer",
        "newReservationPlan": [
          {
            "candidateId": "DEMO-CANDIDATE-A-changeCustomer",
            "quantity": "7",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeCustomer"
          },
          {
            "candidateId": "DEMO-CANDIDATE-B-changeCustomer",
            "quantity": "5",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeCustomer"
          }
        ]
      }
    }
  },
  "changeOldEmployee": {
    "id": "DEMO-ACTION-SNAPSHOT-changeOldEmployee",
    "digest": "4f58a4f0c78804b69e60d2c08d9dffac8806e9470ea982bd3d9cadabd78cb66d",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-changeOldEmployee",
      "inputSnapshotId": "DEMO-ACTION-INPUT-changeOldEmployee",
      "purpose": "change",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeOldEmployee",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeOldEmployee",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeOldEmployee",
        "assignmentId": "DEMO-ASSIGNMENT-changeOldEmployee",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeOldEmployee",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeOldEmployee",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-changeOldEmployee-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeOldEmployee-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeOldEmployee-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeOldEmployee-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeOldEmployee-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeOldEmployee-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeOldEmployee-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeOldEmployee-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeOldEmployee-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeOldEmployee-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeOldEmployee-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-changeOldEmployee-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-changeOldEmployee",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-changeOldEmployee",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-changeOldEmployee",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeOldEmployee",
        "newReservationPlan": [
          {
            "candidateId": "DEMO-CANDIDATE-A-changeOldEmployee",
            "quantity": "7",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeOldEmployee"
          },
          {
            "candidateId": "DEMO-CANDIDATE-B-changeOldEmployee",
            "quantity": "5",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-changeOldEmployee"
          }
        ]
      }
    }
  },
  "newSnapshot": {
    "id": "DEMO-ACTION-SNAPSHOT-newSnapshot",
    "digest": "03f0a62857c2379f90b536ed7b83f03763087fb9669f4b2488e6aa0105b2a2ff",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-newSnapshot",
      "inputSnapshotId": "DEMO-ACTION-INPUT-newSnapshot",
      "purpose": "change",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-newSnapshot",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-newSnapshot",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-newSnapshot",
        "assignmentId": "DEMO-ASSIGNMENT-newSnapshot",
        "baseReleaseId": "DEMO-OLD-RELEASE-newSnapshot",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-newSnapshot",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-newSnapshot-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newSnapshot-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newSnapshot-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newSnapshot-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newSnapshot-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newSnapshot-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newSnapshot-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newSnapshot-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newSnapshot-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newSnapshot-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newSnapshot-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newSnapshot-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-newSnapshot",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-newSnapshot",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-newSnapshot",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-newSnapshot",
        "newReservationPlan": [
          {
            "candidateId": "DEMO-CANDIDATE-A-newSnapshot",
            "quantity": "7",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-newSnapshot"
          },
          {
            "candidateId": "DEMO-CANDIDATE-B-newSnapshot",
            "quantity": "5",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-newSnapshot"
          }
        ]
      }
    }
  },
  "expired": {
    "id": "DEMO-ACTION-SNAPSHOT-expired",
    "digest": "8557f2960f0e0f1a7221ac87e803ed8eaf993f2ed16ac61afb91a20afe9f11c3",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T02:59:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-expired",
      "inputSnapshotId": "DEMO-ACTION-INPUT-expired",
      "purpose": "close",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-expired",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-expired",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-expired",
        "assignmentId": "DEMO-ASSIGNMENT-expired",
        "baseReleaseId": "DEMO-OLD-RELEASE-expired",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-expired",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-expired-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-expired-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-expired-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-expired-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-expired-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-expired-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-expired-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-expired-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-expired-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-expired-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-expired-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-expired-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-expired",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-expired",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-expired",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-expired"
      }
    }
  },
  "newActual": {
    "id": "DEMO-ACTION-SNAPSHOT-newActual",
    "digest": "1251783d162cf6438e966190374c33dd11ea51219642470b1ac317a96bf81ea1",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-newActual",
      "inputSnapshotId": "DEMO-ACTION-INPUT-newActual",
      "purpose": "close",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-newActual",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-newActual",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-newActual",
        "assignmentId": "DEMO-ASSIGNMENT-newActual",
        "baseReleaseId": "DEMO-OLD-RELEASE-newActual",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-newActual",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-newActual-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newActual-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newActual-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newActual-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newActual-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newActual-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newActual-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newActual-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newActual-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newActual-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newActual-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-newActual-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-newActual",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-newActual",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-newActual",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-newActual"
      }
    }
  },
  "wrongPurpose": {
    "id": "DEMO-ACTION-SNAPSHOT-wrongPurpose",
    "digest": "2bc5a6f4eafc2d8a7921701be92620cbcee15ae89b62ebb51c0cc8ff5455f39d",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-wrongPurpose",
      "inputSnapshotId": "DEMO-ACTION-INPUT-wrongPurpose",
      "purpose": "change",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-wrongPurpose",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-wrongPurpose",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-wrongPurpose",
        "assignmentId": "DEMO-ASSIGNMENT-wrongPurpose",
        "baseReleaseId": "DEMO-OLD-RELEASE-wrongPurpose",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-wrongPurpose",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-wrongPurpose-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-wrongPurpose-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-wrongPurpose-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-wrongPurpose-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-wrongPurpose-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-wrongPurpose-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-wrongPurpose-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-wrongPurpose-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-wrongPurpose-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-wrongPurpose-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-wrongPurpose-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-wrongPurpose-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-wrongPurpose",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-wrongPurpose",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-wrongPurpose",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-wrongPurpose"
      }
    }
  },
  "closeAll": {
    "id": "DEMO-ACTION-SNAPSHOT-closeAll",
    "digest": "1d4ae73109f870ae10f0772b9bb7fcf2ce8c4f05be94b431a32fd56e062b33c8",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-closeAll",
      "inputSnapshotId": "DEMO-ACTION-INPUT-closeAll",
      "purpose": "close",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-closeAll",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-closeAll",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-closeAll",
        "assignmentId": "DEMO-ASSIGNMENT-closeAll",
        "baseReleaseId": "DEMO-OLD-RELEASE-closeAll",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-closeAll",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-closeAll-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeAll-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeAll-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeAll-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeAll-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeAll-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeAll-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeAll-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeAll-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeAll-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeAll-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeAll-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-closeAll",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-closeAll",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-closeAll",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-closeAll"
      }
    }
  },
  "closeNoMaterial": {
    "id": "DEMO-ACTION-SNAPSHOT-closeNoMaterial",
    "digest": "422a5728e38e4b5021cc54bfcfd3ee55b8083a6c1d25762240354e0aca61e47e",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-closeNoMaterial",
      "inputSnapshotId": "DEMO-ACTION-INPUT-closeNoMaterial",
      "purpose": "close",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-closeNoMaterial",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-closeNoMaterial",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-closeNoMaterial",
        "assignmentId": "DEMO-ASSIGNMENT-closeNoMaterial",
        "baseReleaseId": "DEMO-OLD-RELEASE-closeNoMaterial",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-closeNoMaterial",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-closeNoMaterial-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeNoMaterial-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeNoMaterial-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeNoMaterial-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeNoMaterial-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeNoMaterial-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeNoMaterial-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeNoMaterial-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeNoMaterial-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeNoMaterial-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeNoMaterial-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeNoMaterial-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-closeNoMaterial",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": null,
      "material": null
    }
  },
  "closeOver": {
    "id": "DEMO-ACTION-SNAPSHOT-closeOver",
    "digest": "f882e5adbcd21122e746f9d8dee6784573d98a4d7498626cb5f39206c4362ff0",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-closeOver",
      "inputSnapshotId": "DEMO-ACTION-INPUT-closeOver",
      "purpose": "close",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-closeOver",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-closeOver",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-closeOver",
        "assignmentId": "DEMO-ASSIGNMENT-closeOver",
        "baseReleaseId": "DEMO-OLD-RELEASE-closeOver",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-closeOver",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-closeOver-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeOver-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeOver-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeOver-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeOver-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeOver-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeOver-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeOver-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeOver-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeOver-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeOver-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeOver-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-closeOver",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-closeOver",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-closeOver",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-closeOver"
      }
    }
  },
  "closeSplit": {
    "id": "DEMO-ACTION-SNAPSHOT-closeSplit",
    "digest": "c620b3156a457ba171e1dd40d1009e5936c8467dc424f9dc07c9559208404b33",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-closeSplit",
      "inputSnapshotId": "DEMO-ACTION-INPUT-closeSplit",
      "purpose": "close",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-closeSplit",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-closeSplit",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-closeSplit",
        "assignmentId": "DEMO-ASSIGNMENT-closeSplit",
        "baseReleaseId": "DEMO-OLD-RELEASE-closeSplit",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-closeSplit",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-closeSplit-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeSplit-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeSplit-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeSplit-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeSplit-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeSplit-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeSplit-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeSplit-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeSplit-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeSplit-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeSplit-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeSplit-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-closeSplit",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-closeSplit",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-closeSplit",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-closeSplit"
      }
    }
  },
  "closeFormerEmployee": {
    "id": "DEMO-ACTION-SNAPSHOT-closeFormerEmployee",
    "digest": "4fd1e32a4e3df369fb4b900d1be0dd0b104ecae99bf8852ec3a8c99fd7fbe169",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-closeFormerEmployee",
      "inputSnapshotId": "DEMO-ACTION-INPUT-closeFormerEmployee",
      "purpose": "close",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-closeFormerEmployee",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "inactive"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-closeFormerEmployee",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-closeFormerEmployee",
        "assignmentId": "DEMO-ASSIGNMENT-closeFormerEmployee",
        "baseReleaseId": "DEMO-OLD-RELEASE-closeFormerEmployee",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-closeFormerEmployee",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-closeFormerEmployee-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeFormerEmployee-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeFormerEmployee-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeFormerEmployee-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeFormerEmployee-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeFormerEmployee-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeFormerEmployee-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeFormerEmployee-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeFormerEmployee-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeFormerEmployee-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeFormerEmployee-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeFormerEmployee-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-closeFormerEmployee",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-closeFormerEmployee",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-closeFormerEmployee",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-closeFormerEmployee"
      }
    }
  },
  "closeMissing": {
    "id": "DEMO-ACTION-SNAPSHOT-closeMissing",
    "digest": "53056449c53e4418ed1fa4d841930c08e9e42f8d31f7bea98330e11d7ca18601",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "incomplete",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-closeMissing",
      "inputSnapshotId": "DEMO-ACTION-INPUT-closeMissing",
      "purpose": "close",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-closeMissing",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": null,
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-closeMissing",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-closeMissing",
        "assignmentId": "DEMO-ASSIGNMENT-closeMissing",
        "baseReleaseId": "DEMO-OLD-RELEASE-closeMissing",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-closeMissing",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-closeMissing-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeMissing-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeMissing-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeMissing-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeMissing-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeMissing-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeMissing-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeMissing-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeMissing-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeMissing-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-closeMissing-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-closeMissing",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-closeMissing",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-closeMissing",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-closeMissing"
      }
    }
  },
  "reopen": {
    "id": "DEMO-ACTION-SNAPSHOT-reopen",
    "digest": "7cae41daf196143ad06e5fafa4160fbb8b3a5cfb7f1b493277092d3c080f71a2",
    "purpose": "reopen",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-reopen",
      "inputSnapshotId": "DEMO-ACTION-INPUT-reopen",
      "purpose": "reopen",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-reopen",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-reopen",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopen",
        "assignmentId": "DEMO-ASSIGNMENT-reopen",
        "baseReleaseId": "DEMO-OLD-RELEASE-reopen",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-reopen",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-reopen-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopen-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopen-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopen-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopen-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopen-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopen-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopen-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopen-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopen-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopen-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopen-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-reopen",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-reopen",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-reopen",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-reopen"
      }
    }
  },
  "reopenSplit": {
    "id": "DEMO-ACTION-SNAPSHOT-reopenSplit",
    "digest": "41f7f3b121a4f6f6673cde788d0103507c8b4cb6340dff592a6889442ab332f5",
    "purpose": "reopen",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-reopenSplit",
      "inputSnapshotId": "DEMO-ACTION-INPUT-reopenSplit",
      "purpose": "reopen",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-reopenSplit",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-reopenSplit",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopenSplit",
        "assignmentId": "DEMO-ASSIGNMENT-reopenSplit",
        "baseReleaseId": "DEMO-OLD-RELEASE-reopenSplit",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-reopenSplit",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-reopenSplit-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenSplit-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenSplit-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenSplit-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenSplit-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenSplit-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenSplit-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenSplit-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenSplit-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenSplit-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenSplit-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenSplit-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-reopenSplit",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-reopenSplit",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-reopenSplit",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-reopenSplit"
      }
    }
  },
  "reopenOver": {
    "id": "DEMO-ACTION-SNAPSHOT-reopenOver",
    "digest": "aadef8846ad28f35763e5d6adcb186ab5060b6a0421c128e838436ee3c26e0cf",
    "purpose": "reopen",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-reopenOver",
      "inputSnapshotId": "DEMO-ACTION-INPUT-reopenOver",
      "purpose": "reopen",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-reopenOver",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-reopenOver",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopenOver",
        "assignmentId": "DEMO-ASSIGNMENT-reopenOver",
        "baseReleaseId": "DEMO-OLD-RELEASE-reopenOver",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-reopenOver",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-reopenOver-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenOver-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenOver-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenOver-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenOver-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenOver-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenOver-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenOver-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenOver-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenOver-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenOver-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenOver-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-reopenOver",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-reopenOver",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-reopenOver",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-reopenOver"
      }
    }
  },
  "reopenStale": {
    "id": "DEMO-ACTION-SNAPSHOT-reopenStale",
    "digest": "e1ade6345f9f5d8d84f70e14d6a8e794bf421f2c1fca68abc7e415d8f433fdff",
    "purpose": "reopen",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-reopenStale",
      "inputSnapshotId": "DEMO-ACTION-INPUT-reopenStale",
      "purpose": "reopen",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-reopenStale",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-reopenStale",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopenStale",
        "assignmentId": "DEMO-ASSIGNMENT-reopenStale",
        "baseReleaseId": "DEMO-OLD-RELEASE-reopenStale",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-reopenStale",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-reopenStale-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenStale-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenStale-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenStale-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenStale-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenStale-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenStale-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenStale-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenStale-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenStale-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenStale-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-reopenStale-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-reopenStale",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-reopenStale",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-reopenStale",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-reopenStale"
      }
    }
  },
  "revoked": {
    "id": "DEMO-ACTION-SNAPSHOT-revoked",
    "digest": "f9dedd1da34601f2d20e15f673887daf425fcc6bd965d547e06a53a67688f9f3",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-revoked",
      "inputSnapshotId": "DEMO-ACTION-INPUT-revoked",
      "purpose": "close",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-revoked",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-revoked",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-revoked",
        "assignmentId": "DEMO-ASSIGNMENT-revoked",
        "baseReleaseId": "DEMO-OLD-RELEASE-revoked",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-revoked",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-revoked-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-revoked-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-revoked-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-revoked-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-revoked-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-revoked-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-revoked-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-revoked-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-revoked-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-revoked-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-revoked-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-revoked-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-revoked",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-revoked",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-revoked",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-revoked"
      }
    }
  },
  "unknown": {
    "id": "DEMO-ACTION-SNAPSHOT-unknown",
    "digest": "ef1af3ff59b40f456436567b605163ecb80166c2384d5a0506a4163bd532d485",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DEMO-OLD-RELEASE-unknown",
      "inputSnapshotId": "DEMO-ACTION-INPUT-unknown",
      "purpose": "change",
      "assignment": {
        "id": "DEMO-ASSIGNMENT-unknown",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-unknown",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-unknown",
        "assignmentId": "DEMO-ASSIGNMENT-unknown",
        "baseReleaseId": "DEMO-OLD-RELEASE-unknown",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-unknown",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DEMO-SOURCE-unknown-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-unknown-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-unknown-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-unknown-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-unknown-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-unknown-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-unknown-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-unknown-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-unknown-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-unknown-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-unknown-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DEMO-SOURCE-unknown-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DEMO-ACTUAL-HOLD-unknown",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DEMO-FUTURE-BOOKING-unknown",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DEMO-RESERVATION-unknown",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-unknown",
        "newReservationPlan": [
          {
            "candidateId": "DEMO-CANDIDATE-A-unknown",
            "quantity": "7",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-unknown"
          },
          {
            "candidateId": "DEMO-CANDIDATE-B-unknown",
            "quantity": "5",
            "uomId": "DEMO-UOM-KG",
            "balanceId": "DEMO-STOCK-BALANCE-unknown"
          }
        ]
      }
    }
  }
};
const approvals={
  "close": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-close",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-close",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "关闭原余量中的10支",
      "payload": {
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-close",
        "actionDigest": "19c9a06ce2da5be15e7c693390cd32dad6c97eb0c2d77250286913346a0472f6",
        "assignments": [
          {
            "assignment": {
              "id": "DEMO-ASSIGNMENT-close",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "10",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-close",
        "digest": "19c9a06ce2da5be15e7c693390cd32dad6c97eb0c2d77250286913346a0472f6",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-close",
          "inputSnapshotId": "DEMO-ACTION-INPUT-close",
          "purpose": "close",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-close",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-close",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-close",
            "assignmentId": "DEMO-ASSIGNMENT-close",
            "baseReleaseId": "DEMO-OLD-RELEASE-close",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-close",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-close-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-close-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-close-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-close-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-close-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-close-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-close-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-close-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-close-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-close-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-close-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-close-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-close",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-close",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-close",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-close"
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-close",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-close",
        "inputSnapshotId": "DEMO-ACTION-INPUT-close",
        "releaseId": "DEMO-OLD-RELEASE-close",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-close",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-close",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-close",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-close",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-close"
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-close",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-close",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-close",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-close",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-close",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-close",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-close",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-close-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-close-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-close-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-close-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-close-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-close-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-close-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-close-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-close-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-close-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-close-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-close-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-close",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-close",
        "assignmentId": "DEMO-ASSIGNMENT-close",
        "baseReleaseId": "DEMO-OLD-RELEASE-close",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-close",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-close",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-close",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-close",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "953ce68460c3a17924ade7f30e4266e3dcf35dcf9c38c6ba02a6168dd8e60464",
    "dependencyDigest": "3b79b1108a967edcfb2407015336eab4c98d49fd23123317518df4703290cd44"
  },
  "change": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-change",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-change",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "把20支余量重排为12＋8",
      "payload": {
        "newCandidateRevision": {
          "id": "DEMO-CANDIDATE-REV-change",
          "expectedVersion": "3"
        },
        "simulationId": "DEMO-SIMULATION-change",
        "inputSnapshotId": "DEMO-NEW-SIM-INPUT-change",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DEMO-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DEMO-START-POLICY-R5",
        "commitmentMode": "confirmed",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-change",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-change",
        "actionDigest": "8ca1518a80608ecc1c1963c7ccb50756f04f973fc7d3322027060282358b631c",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DEMO-ASSIGNMENT-change",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DEMO-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DEMO-CANDIDATE-A-change",
              "DEMO-CANDIDATE-B-change"
            ]
          }
        ],
        "changePolicyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-change",
        "digest": "8ca1518a80608ecc1c1963c7ccb50756f04f973fc7d3322027060282358b631c",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-change",
          "inputSnapshotId": "DEMO-ACTION-INPUT-change",
          "purpose": "change",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-change",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-change",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-change",
            "assignmentId": "DEMO-ASSIGNMENT-change",
            "baseReleaseId": "DEMO-OLD-RELEASE-change",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-change",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-change-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-change-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-change-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-change-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-change-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-change-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-change-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-change-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-change-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-change-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-change-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-change-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-change",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-change",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-change",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-change",
            "newReservationPlan": [
              {
                "candidateId": "DEMO-CANDIDATE-A-change",
                "quantity": "7",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-change"
              },
              {
                "candidateId": "DEMO-CANDIDATE-B-change",
                "quantity": "5",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-change"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-change",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-change",
        "inputSnapshotId": "DEMO-ACTION-INPUT-change",
        "releaseId": "DEMO-OLD-RELEASE-change",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-change",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-change",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-change",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-change",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-change",
          "newReservationPlan": [
            {
              "candidateId": "DEMO-CANDIDATE-A-change",
              "quantity": "7",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-change"
            },
            {
              "candidateId": "DEMO-CANDIDATE-B-change",
              "quantity": "5",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-change"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-change",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-change",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-change",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-change",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-change",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-change",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-change",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-change-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-change-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-change-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-change-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-change-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-change-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-change-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-change-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-change-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-change-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-change-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-change-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-change",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-change",
        "assignmentId": "DEMO-ASSIGNMENT-change",
        "baseReleaseId": "DEMO-OLD-RELEASE-change",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-change",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-change",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-change",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-change",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "01568774723b181f29bb25a89e9791824e6f680a3eaf0f1200dd7f6624904c59",
    "dependencyDigest": "2322e847c1f5952429221883694b9d7354b5f51cae8db70237ad3fffb4c11f20"
  },
  "changeConditional": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-changeConditional",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-changeConditional",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "有据未来条件承诺重排",
      "payload": {
        "newCandidateRevision": {
          "id": "DEMO-CANDIDATE-REV-changeConditional",
          "expectedVersion": "3"
        },
        "simulationId": "DEMO-SIMULATION-changeConditional",
        "inputSnapshotId": "DEMO-NEW-SIM-INPUT-changeConditional",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DEMO-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DEMO-START-POLICY-R5",
        "commitmentMode": "allow_conditional",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-changeConditional",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-changeConditional",
        "actionDigest": "70627add3ad97261e891160dc602196b1dba549b362f46ba87836c87b1ef94cd",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DEMO-ASSIGNMENT-changeConditional",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DEMO-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DEMO-CANDIDATE-A-changeConditional",
              "DEMO-CANDIDATE-B-changeConditional"
            ]
          }
        ],
        "changePolicyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-changeConditional",
        "digest": "70627add3ad97261e891160dc602196b1dba549b362f46ba87836c87b1ef94cd",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-changeConditional",
          "inputSnapshotId": "DEMO-ACTION-INPUT-changeConditional",
          "purpose": "change",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-changeConditional",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-changeConditional",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeConditional",
            "assignmentId": "DEMO-ASSIGNMENT-changeConditional",
            "baseReleaseId": "DEMO-OLD-RELEASE-changeConditional",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-changeConditional",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-changeConditional-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeConditional-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeConditional-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeConditional-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeConditional-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeConditional-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeConditional-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeConditional-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeConditional-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeConditional-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeConditional-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeConditional-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-changeConditional",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-changeConditional",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-changeConditional",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeConditional",
            "newReservationPlan": [
              {
                "candidateId": "DEMO-CANDIDATE-A-changeConditional",
                "quantity": "7",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-changeConditional"
              },
              {
                "candidateId": "DEMO-CANDIDATE-B-changeConditional",
                "quantity": "5",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-changeConditional"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeConditional",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-changeConditional",
        "inputSnapshotId": "DEMO-ACTION-INPUT-changeConditional",
        "releaseId": "DEMO-OLD-RELEASE-changeConditional",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-changeConditional",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "conditional_occupied",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-changeConditional",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-changeConditional",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-changeConditional",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeConditional",
          "newReservationPlan": [
            {
              "candidateId": "DEMO-CANDIDATE-A-changeConditional",
              "quantity": "7",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-changeConditional"
            },
            {
              "candidateId": "DEMO-CANDIDATE-B-changeConditional",
              "quantity": "5",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-changeConditional"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-changeConditional",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-changeConditional",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-changeConditional",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-changeConditional",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-changeConditional",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": {
            "kind": "actual_hold_clear",
            "resource": "挤压机二号",
            "deadline": "2026-10-27T00:00:00.000000Z",
            "policy": "已有固定政策允许有据未来条件承诺",
            "actualFulfilled": false
          }
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-changeConditional",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-changeConditional",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-changeConditional-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeConditional-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeConditional-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeConditional-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeConditional-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeConditional-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeConditional-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeConditional-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeConditional-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeConditional-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeConditional-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeConditional-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeConditional",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeConditional",
        "assignmentId": "DEMO-ASSIGNMENT-changeConditional",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeConditional",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeConditional",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-changeConditional",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-changeConditional",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-changeConditional",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "bcd74acbb91dde9bd30d9e81a7cd289771a3cdbe1c9917ad3fb6c867d2e0bbaf",
    "dependencyDigest": "670d18a1eabc5580abf2d3437ebd390b8f5cb4e066de1bc4c7e3d3e8e044e3bb"
  },
  "changeCandidate": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-changeCandidate",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-changeCandidate",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "换候选不能沿旧批准",
      "payload": {
        "newCandidateRevision": {
          "id": "DEMO-CANDIDATE-REV-changeCandidate",
          "expectedVersion": "3"
        },
        "simulationId": "DEMO-SIMULATION-changeCandidate",
        "inputSnapshotId": "DEMO-NEW-SIM-INPUT-changeCandidate",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DEMO-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DEMO-START-POLICY-R5",
        "commitmentMode": "confirmed",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-changeCandidate",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-changeCandidate",
        "actionDigest": "d56b5431806af39ee642c3bffa0070d859a2e5449ae64cdae95df1d61c086707",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DEMO-ASSIGNMENT-changeCandidate",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DEMO-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DEMO-CANDIDATE-A-changeCandidate",
              "DEMO-CANDIDATE-B-changeCandidate"
            ]
          }
        ],
        "changePolicyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-changeCandidate",
        "digest": "d56b5431806af39ee642c3bffa0070d859a2e5449ae64cdae95df1d61c086707",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-changeCandidate",
          "inputSnapshotId": "DEMO-ACTION-INPUT-changeCandidate",
          "purpose": "change",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-changeCandidate",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-changeCandidate",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeCandidate",
            "assignmentId": "DEMO-ASSIGNMENT-changeCandidate",
            "baseReleaseId": "DEMO-OLD-RELEASE-changeCandidate",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-changeCandidate",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-changeCandidate-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCandidate-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCandidate-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCandidate-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCandidate-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCandidate-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCandidate-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCandidate-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCandidate-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCandidate-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCandidate-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCandidate-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-changeCandidate",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-changeCandidate",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-changeCandidate",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeCandidate",
            "newReservationPlan": [
              {
                "candidateId": "DEMO-CANDIDATE-A-changeCandidate",
                "quantity": "7",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-changeCandidate"
              },
              {
                "candidateId": "DEMO-CANDIDATE-B-changeCandidate",
                "quantity": "5",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-changeCandidate"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeCandidate",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-changeCandidate",
        "inputSnapshotId": "DEMO-ACTION-INPUT-changeCandidate",
        "releaseId": "DEMO-OLD-RELEASE-changeCandidate",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-changeCandidate",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-changeCandidate",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-changeCandidate",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-changeCandidate",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeCandidate",
          "newReservationPlan": [
            {
              "candidateId": "DEMO-CANDIDATE-A-changeCandidate",
              "quantity": "7",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-changeCandidate"
            },
            {
              "candidateId": "DEMO-CANDIDATE-B-changeCandidate",
              "quantity": "5",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-changeCandidate"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-changeCandidate",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-changeCandidate",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-changeCandidate",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-changeCandidate",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-changeCandidate",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-changeCandidate",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-changeCandidate",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-changeCandidate-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCandidate-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCandidate-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCandidate-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCandidate-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCandidate-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCandidate-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCandidate-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCandidate-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCandidate-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCandidate-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCandidate-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeCandidate",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeCandidate",
        "assignmentId": "DEMO-ASSIGNMENT-changeCandidate",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeCandidate",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeCandidate",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-changeCandidate",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-changeCandidate",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-changeCandidate",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "cd5a4eac327bb6b567fe60a93ba442a99090bcafe6c4cd6114eb7494fba8d65a",
    "dependencyDigest": "77cea32743a579b71b860df894ba735d223c34166453654188fdc00df35a51bb"
  },
  "changeResource": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-changeResource",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-changeResource",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "新资源状态尚未确定",
      "payload": {
        "newCandidateRevision": {
          "id": "DEMO-CANDIDATE-REV-changeResource",
          "expectedVersion": "3"
        },
        "simulationId": "DEMO-SIMULATION-changeResource",
        "inputSnapshotId": "DEMO-NEW-SIM-INPUT-changeResource",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DEMO-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DEMO-START-POLICY-R5",
        "commitmentMode": "confirmed",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-changeResource",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-changeResource",
        "actionDigest": "de8af39f2c07c53a229a1f916903042f8c6eb9614ebe4844d8cde3f3d65c35bf",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DEMO-ASSIGNMENT-changeResource",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DEMO-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DEMO-CANDIDATE-A-changeResource",
              "DEMO-CANDIDATE-B-changeResource"
            ]
          }
        ],
        "changePolicyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-changeResource",
        "digest": "de8af39f2c07c53a229a1f916903042f8c6eb9614ebe4844d8cde3f3d65c35bf",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-changeResource",
          "inputSnapshotId": "DEMO-ACTION-INPUT-changeResource",
          "purpose": "change",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-changeResource",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-changeResource",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeResource",
            "assignmentId": "DEMO-ASSIGNMENT-changeResource",
            "baseReleaseId": "DEMO-OLD-RELEASE-changeResource",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-changeResource",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-changeResource-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeResource-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeResource-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeResource-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeResource-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeResource-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeResource-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeResource-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeResource-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeResource-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeResource-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeResource-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-changeResource",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-changeResource",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-changeResource",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeResource",
            "newReservationPlan": [
              {
                "candidateId": "DEMO-CANDIDATE-A-changeResource",
                "quantity": "7",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-changeResource"
              },
              {
                "candidateId": "DEMO-CANDIDATE-B-changeResource",
                "quantity": "5",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-changeResource"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeResource",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-changeResource",
        "inputSnapshotId": "DEMO-ACTION-INPUT-changeResource",
        "releaseId": "DEMO-OLD-RELEASE-changeResource",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-changeResource",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-changeResource",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-changeResource",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-changeResource",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeResource",
          "newReservationPlan": [
            {
              "candidateId": "DEMO-CANDIDATE-A-changeResource",
              "quantity": "7",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-changeResource"
            },
            {
              "candidateId": "DEMO-CANDIDATE-B-changeResource",
              "quantity": "5",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-changeResource"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-changeResource",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-changeResource",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-changeResource",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-changeResource",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-changeResource",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-changeResource",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-changeResource",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-changeResource-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeResource-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeResource-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeResource-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeResource-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeResource-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeResource-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeResource-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeResource-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeResource-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeResource-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeResource-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeResource",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeResource",
        "assignmentId": "DEMO-ASSIGNMENT-changeResource",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeResource",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeResource",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-changeResource",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-changeResource",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-changeResource",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "e3bd997a6932899cffd54a2cbf978163e30c1ef2302d93864f93ab4459416d3a",
    "dependencyDigest": "590f6463d639090721f32f84ce5aa83e7bc393313e7420a7e21e14568d1bb876"
  },
  "changeMaterial": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-changeMaterial",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-changeMaterial",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "材料在外归属未齐",
      "payload": {
        "newCandidateRevision": {
          "id": "DEMO-CANDIDATE-REV-changeMaterial",
          "expectedVersion": "3"
        },
        "simulationId": "DEMO-SIMULATION-changeMaterial",
        "inputSnapshotId": "DEMO-NEW-SIM-INPUT-changeMaterial",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DEMO-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DEMO-START-POLICY-R5",
        "commitmentMode": "confirmed",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-changeMaterial",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-changeMaterial",
        "actionDigest": "7777a48bfac088427a4d5ee55d651ea70615e1027e8fce16bd7a50b58e75cfa4",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DEMO-ASSIGNMENT-changeMaterial",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DEMO-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DEMO-CANDIDATE-A-changeMaterial",
              "DEMO-CANDIDATE-B-changeMaterial"
            ]
          }
        ],
        "changePolicyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-changeMaterial",
        "digest": "7777a48bfac088427a4d5ee55d651ea70615e1027e8fce16bd7a50b58e75cfa4",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-changeMaterial",
          "inputSnapshotId": "DEMO-ACTION-INPUT-changeMaterial",
          "purpose": "change",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-changeMaterial",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-changeMaterial",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeMaterial",
            "assignmentId": "DEMO-ASSIGNMENT-changeMaterial",
            "baseReleaseId": "DEMO-OLD-RELEASE-changeMaterial",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-changeMaterial",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-changeMaterial-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeMaterial-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeMaterial-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeMaterial-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeMaterial-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeMaterial-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeMaterial-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeMaterial-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeMaterial-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeMaterial-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeMaterial-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeMaterial-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-changeMaterial",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-changeMaterial",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-changeMaterial",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeMaterial",
            "newReservationPlan": [
              {
                "candidateId": "DEMO-CANDIDATE-A-changeMaterial",
                "quantity": "7",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-changeMaterial"
              },
              {
                "candidateId": "DEMO-CANDIDATE-B-changeMaterial",
                "quantity": "5",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-changeMaterial"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeMaterial",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-changeMaterial",
        "inputSnapshotId": "DEMO-ACTION-INPUT-changeMaterial",
        "releaseId": "DEMO-OLD-RELEASE-changeMaterial",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-changeMaterial",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-changeMaterial",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-changeMaterial",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-changeMaterial",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeMaterial",
          "newReservationPlan": [
            {
              "candidateId": "DEMO-CANDIDATE-A-changeMaterial",
              "quantity": "7",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-changeMaterial"
            },
            {
              "candidateId": "DEMO-CANDIDATE-B-changeMaterial",
              "quantity": "5",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-changeMaterial"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-changeMaterial",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-changeMaterial",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-changeMaterial",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-changeMaterial",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-changeMaterial",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-changeMaterial",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-changeMaterial",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-changeMaterial-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeMaterial-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeMaterial-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeMaterial-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeMaterial-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeMaterial-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeMaterial-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeMaterial-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeMaterial-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeMaterial-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeMaterial-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeMaterial-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeMaterial",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeMaterial",
        "assignmentId": "DEMO-ASSIGNMENT-changeMaterial",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeMaterial",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeMaterial",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-changeMaterial",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-changeMaterial",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-changeMaterial",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "6517a3a138332e0e8f30031c3313a2ad7507f10a349a9dd90a568693fd0a5bde",
    "dependencyDigest": "83458e51c0c364581198c6bb0a2f3012139125d632af6141927a09f86cdfe6ca"
  },
  "changeCustomer": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-changeCustomer",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-changeCustomer",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "新客户用途已有冻结",
      "payload": {
        "newCandidateRevision": {
          "id": "DEMO-CANDIDATE-REV-changeCustomer",
          "expectedVersion": "3"
        },
        "simulationId": "DEMO-SIMULATION-changeCustomer",
        "inputSnapshotId": "DEMO-NEW-SIM-INPUT-changeCustomer",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DEMO-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DEMO-START-POLICY-R5",
        "commitmentMode": "confirmed",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-changeCustomer",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-changeCustomer",
        "actionDigest": "af789c69842df6d1b01dfa54f7d09d9439f6f0d61ce5685c20690ccfab849392",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DEMO-ASSIGNMENT-changeCustomer",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DEMO-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DEMO-CANDIDATE-A-changeCustomer",
              "DEMO-CANDIDATE-B-changeCustomer"
            ]
          }
        ],
        "changePolicyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-changeCustomer",
        "digest": "af789c69842df6d1b01dfa54f7d09d9439f6f0d61ce5685c20690ccfab849392",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-changeCustomer",
          "inputSnapshotId": "DEMO-ACTION-INPUT-changeCustomer",
          "purpose": "change",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-changeCustomer",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-changeCustomer",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeCustomer",
            "assignmentId": "DEMO-ASSIGNMENT-changeCustomer",
            "baseReleaseId": "DEMO-OLD-RELEASE-changeCustomer",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-changeCustomer",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-changeCustomer-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCustomer-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCustomer-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCustomer-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCustomer-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCustomer-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCustomer-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCustomer-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCustomer-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCustomer-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCustomer-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeCustomer-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-changeCustomer",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-changeCustomer",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-changeCustomer",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeCustomer",
            "newReservationPlan": [
              {
                "candidateId": "DEMO-CANDIDATE-A-changeCustomer",
                "quantity": "7",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-changeCustomer"
              },
              {
                "candidateId": "DEMO-CANDIDATE-B-changeCustomer",
                "quantity": "5",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-changeCustomer"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeCustomer",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-changeCustomer",
        "inputSnapshotId": "DEMO-ACTION-INPUT-changeCustomer",
        "releaseId": "DEMO-OLD-RELEASE-changeCustomer",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-changeCustomer",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-changeCustomer",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-changeCustomer",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-changeCustomer",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeCustomer",
          "newReservationPlan": [
            {
              "candidateId": "DEMO-CANDIDATE-A-changeCustomer",
              "quantity": "7",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-changeCustomer"
            },
            {
              "candidateId": "DEMO-CANDIDATE-B-changeCustomer",
              "quantity": "5",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-changeCustomer"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-changeCustomer",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-changeCustomer",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-changeCustomer",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-changeCustomer",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-changeCustomer",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-changeCustomer",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-changeCustomer",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-changeCustomer-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCustomer-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCustomer-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCustomer-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCustomer-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCustomer-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCustomer-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCustomer-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCustomer-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCustomer-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCustomer-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeCustomer-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeCustomer",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeCustomer",
        "assignmentId": "DEMO-ASSIGNMENT-changeCustomer",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeCustomer",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeCustomer",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-changeCustomer",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-changeCustomer",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-changeCustomer",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "f3703eebeddc7e52584285bdd369616b3cfaf6ab723d451c1cc0223b2a2a8a14",
    "dependencyDigest": "11933c12609543000dc0afb86f39ed8d3ccd18f555471e85f5dcc1b2b54ad38e"
  },
  "changeOldEmployee": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-changeOldEmployee",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-changeOldEmployee",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "新分配人员当前资格失效",
      "payload": {
        "newCandidateRevision": {
          "id": "DEMO-CANDIDATE-REV-changeOldEmployee",
          "expectedVersion": "3"
        },
        "simulationId": "DEMO-SIMULATION-changeOldEmployee",
        "inputSnapshotId": "DEMO-NEW-SIM-INPUT-changeOldEmployee",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DEMO-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DEMO-START-POLICY-R5",
        "commitmentMode": "confirmed",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-changeOldEmployee",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-changeOldEmployee",
        "actionDigest": "4f58a4f0c78804b69e60d2c08d9dffac8806e9470ea982bd3d9cadabd78cb66d",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DEMO-ASSIGNMENT-changeOldEmployee",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DEMO-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DEMO-CANDIDATE-A-changeOldEmployee",
              "DEMO-CANDIDATE-B-changeOldEmployee"
            ]
          }
        ],
        "changePolicyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-changeOldEmployee",
        "digest": "4f58a4f0c78804b69e60d2c08d9dffac8806e9470ea982bd3d9cadabd78cb66d",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-changeOldEmployee",
          "inputSnapshotId": "DEMO-ACTION-INPUT-changeOldEmployee",
          "purpose": "change",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-changeOldEmployee",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-changeOldEmployee",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeOldEmployee",
            "assignmentId": "DEMO-ASSIGNMENT-changeOldEmployee",
            "baseReleaseId": "DEMO-OLD-RELEASE-changeOldEmployee",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-changeOldEmployee",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-changeOldEmployee-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeOldEmployee-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeOldEmployee-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeOldEmployee-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeOldEmployee-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeOldEmployee-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeOldEmployee-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeOldEmployee-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeOldEmployee-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeOldEmployee-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeOldEmployee-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-changeOldEmployee-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-changeOldEmployee",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-changeOldEmployee",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-changeOldEmployee",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeOldEmployee",
            "newReservationPlan": [
              {
                "candidateId": "DEMO-CANDIDATE-A-changeOldEmployee",
                "quantity": "7",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-changeOldEmployee"
              },
              {
                "candidateId": "DEMO-CANDIDATE-B-changeOldEmployee",
                "quantity": "5",
                "uomId": "DEMO-UOM-KG",
                "balanceId": "DEMO-STOCK-BALANCE-changeOldEmployee"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-changeOldEmployee",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-changeOldEmployee",
        "inputSnapshotId": "DEMO-ACTION-INPUT-changeOldEmployee",
        "releaseId": "DEMO-OLD-RELEASE-changeOldEmployee",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-changeOldEmployee",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-changeOldEmployee",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-changeOldEmployee",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-changeOldEmployee",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-changeOldEmployee",
          "newReservationPlan": [
            {
              "candidateId": "DEMO-CANDIDATE-A-changeOldEmployee",
              "quantity": "7",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-changeOldEmployee"
            },
            {
              "candidateId": "DEMO-CANDIDATE-B-changeOldEmployee",
              "quantity": "5",
              "uomId": "DEMO-UOM-KG",
              "balanceId": "DEMO-STOCK-BALANCE-changeOldEmployee"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-changeOldEmployee",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-changeOldEmployee",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-changeOldEmployee",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-changeOldEmployee",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-changeOldEmployee",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-changeOldEmployee",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-changeOldEmployee",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-changeOldEmployee-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeOldEmployee-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeOldEmployee-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeOldEmployee-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeOldEmployee-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeOldEmployee-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeOldEmployee-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeOldEmployee-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeOldEmployee-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeOldEmployee-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeOldEmployee-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-changeOldEmployee-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-changeOldEmployee",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-changeOldEmployee",
        "assignmentId": "DEMO-ASSIGNMENT-changeOldEmployee",
        "baseReleaseId": "DEMO-OLD-RELEASE-changeOldEmployee",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-changeOldEmployee",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-changeOldEmployee",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-changeOldEmployee",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-changeOldEmployee",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "7b248fd3af1412e3ee20cb5944cc0a1b56cfb819820643f41761d8c2dcb79e9c",
    "dependencyDigest": "2b27c507b3b7f7c6eb8e7fba3af3d207208cc197394f36f94151017547c454c3"
  },
  "expired": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-expired",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-expired",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "原当时状态记录已到期",
      "payload": {
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-expired",
        "actionDigest": "8557f2960f0e0f1a7221ac87e803ed8eaf993f2ed16ac61afb91a20afe9f11c3",
        "assignments": [
          {
            "assignment": {
              "id": "DEMO-ASSIGNMENT-expired",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "10",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-expired",
        "digest": "8557f2960f0e0f1a7221ac87e803ed8eaf993f2ed16ac61afb91a20afe9f11c3",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T02:59:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-expired",
          "inputSnapshotId": "DEMO-ACTION-INPUT-expired",
          "purpose": "close",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-expired",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-expired",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-expired",
            "assignmentId": "DEMO-ASSIGNMENT-expired",
            "baseReleaseId": "DEMO-OLD-RELEASE-expired",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-expired",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-expired-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-expired-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-expired-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-expired-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-expired-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-expired-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-expired-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-expired-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-expired-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-expired-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-expired-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-expired-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-expired",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-expired",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-expired",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-expired"
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-expired",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-expired",
        "inputSnapshotId": "DEMO-ACTION-INPUT-expired",
        "releaseId": "DEMO-OLD-RELEASE-expired",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-expired",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-expired",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-expired",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-expired",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-expired"
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-expired",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-expired",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-expired",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-expired",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-expired",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-expired",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-expired",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-expired-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-expired-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-expired-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-expired-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-expired-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-expired-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-expired-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-expired-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-expired-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-expired-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-expired-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-expired-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-expired",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-expired",
        "assignmentId": "DEMO-ASSIGNMENT-expired",
        "baseReleaseId": "DEMO-OLD-RELEASE-expired",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-expired",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-expired",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-expired",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-expired",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "1c7dc44f14c2874c6224ef689f22b50892d4da8e97a9091ef3175e8f60e19ebf",
    "dependencyDigest": "64f7d51895e513ecdd5780ef995acc417bc919f962ffe9beb9d686b4a0bf5655"
  },
  "newActual": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-newActual",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-newActual",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "捕获后新增完成事实",
      "payload": {
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-newActual",
        "actionDigest": "1251783d162cf6438e966190374c33dd11ea51219642470b1ac317a96bf81ea1",
        "assignments": [
          {
            "assignment": {
              "id": "DEMO-ASSIGNMENT-newActual",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "10",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-newActual",
        "digest": "1251783d162cf6438e966190374c33dd11ea51219642470b1ac317a96bf81ea1",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-newActual",
          "inputSnapshotId": "DEMO-ACTION-INPUT-newActual",
          "purpose": "close",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-newActual",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-newActual",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-newActual",
            "assignmentId": "DEMO-ASSIGNMENT-newActual",
            "baseReleaseId": "DEMO-OLD-RELEASE-newActual",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-newActual",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-newActual-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-newActual-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-newActual-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-newActual-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-newActual-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-newActual-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-newActual-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-newActual-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-newActual-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-newActual-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-newActual-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-newActual-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-newActual",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-newActual",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-newActual",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-newActual"
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-newActual",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-newActual",
        "inputSnapshotId": "DEMO-ACTION-INPUT-newActual",
        "releaseId": "DEMO-OLD-RELEASE-newActual",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-newActual",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-newActual",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-newActual",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-newActual",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-newActual"
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-newActual",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-newActual",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-newActual",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-newActual",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-newActual",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-newActual",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-newActual",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-newActual-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-newActual-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-newActual-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-newActual-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-newActual-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-newActual-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-newActual-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-newActual-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-newActual-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-newActual-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-newActual-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-newActual-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-newActual",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-newActual",
        "assignmentId": "DEMO-ASSIGNMENT-newActual",
        "baseReleaseId": "DEMO-OLD-RELEASE-newActual",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-newActual",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-newActual",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-newActual",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-newActual",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "8cf6f668922c330b49c19087c2568682ead331862e697e5c28e221e5d9e88b4d",
    "dependencyDigest": "9afd0bf7ca5ab01d2d184dff00bb59f25b94484b104037afa036a812f396d59f"
  },
  "closeAll": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-closeAll",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-closeAll",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "关闭全部原可处理30支",
      "payload": {
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-closeAll",
        "actionDigest": "1d4ae73109f870ae10f0772b9bb7fcf2ce8c4f05be94b431a32fd56e062b33c8",
        "assignments": [
          {
            "assignment": {
              "id": "DEMO-ASSIGNMENT-closeAll",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "30",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-closeAll",
        "digest": "1d4ae73109f870ae10f0772b9bb7fcf2ce8c4f05be94b431a32fd56e062b33c8",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-closeAll",
          "inputSnapshotId": "DEMO-ACTION-INPUT-closeAll",
          "purpose": "close",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-closeAll",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-closeAll",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-closeAll",
            "assignmentId": "DEMO-ASSIGNMENT-closeAll",
            "baseReleaseId": "DEMO-OLD-RELEASE-closeAll",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-closeAll",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-closeAll-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeAll-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeAll-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeAll-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeAll-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeAll-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeAll-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeAll-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeAll-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeAll-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeAll-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeAll-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-closeAll",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-closeAll",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-closeAll",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-closeAll"
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-closeAll",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-closeAll",
        "inputSnapshotId": "DEMO-ACTION-INPUT-closeAll",
        "releaseId": "DEMO-OLD-RELEASE-closeAll",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-closeAll",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-closeAll",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-closeAll",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-closeAll",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-closeAll"
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-closeAll",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-closeAll",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-closeAll",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-closeAll",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-closeAll",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-closeAll",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-closeAll",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-closeAll-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeAll-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeAll-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeAll-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeAll-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeAll-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeAll-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeAll-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeAll-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeAll-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeAll-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeAll-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-closeAll",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-closeAll",
        "assignmentId": "DEMO-ASSIGNMENT-closeAll",
        "baseReleaseId": "DEMO-OLD-RELEASE-closeAll",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-closeAll",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-closeAll",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-closeAll",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-closeAll",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "8963d09b70e72848e00de301885ed6a5e95903f871865d4a8e4e024df331b49b",
    "dependencyDigest": "5ba13339563e319aaeaf8f985e10935ffb58e773b2d403153570455c9a601a13"
  },
  "closeNoMaterial": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-closeNoMaterial",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-closeNoMaterial",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "有据无材料预约副作用",
      "payload": {
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-closeNoMaterial",
        "actionDigest": "422a5728e38e4b5021cc54bfcfd3ee55b8083a6c1d25762240354e0aca61e47e",
        "assignments": [
          {
            "assignment": {
              "id": "DEMO-ASSIGNMENT-closeNoMaterial",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "10",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-closeNoMaterial",
        "digest": "422a5728e38e4b5021cc54bfcfd3ee55b8083a6c1d25762240354e0aca61e47e",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-closeNoMaterial",
          "inputSnapshotId": "DEMO-ACTION-INPUT-closeNoMaterial",
          "purpose": "close",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-closeNoMaterial",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-closeNoMaterial",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-closeNoMaterial",
            "assignmentId": "DEMO-ASSIGNMENT-closeNoMaterial",
            "baseReleaseId": "DEMO-OLD-RELEASE-closeNoMaterial",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-closeNoMaterial",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-closeNoMaterial-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeNoMaterial-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeNoMaterial-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeNoMaterial-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeNoMaterial-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeNoMaterial-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeNoMaterial-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeNoMaterial-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeNoMaterial-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeNoMaterial-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeNoMaterial-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeNoMaterial-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-closeNoMaterial",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": null,
          "material": null
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-closeNoMaterial",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-closeNoMaterial",
        "inputSnapshotId": "DEMO-ACTION-INPUT-closeNoMaterial",
        "releaseId": "DEMO-OLD-RELEASE-closeNoMaterial",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-closeNoMaterial",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-closeNoMaterial",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": null,
        "material": null,
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-closeNoMaterial",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-closeNoMaterial",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-closeNoMaterial",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-closeNoMaterial",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-closeNoMaterial",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-closeNoMaterial",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-closeNoMaterial",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-closeNoMaterial-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeNoMaterial-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeNoMaterial-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeNoMaterial-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeNoMaterial-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeNoMaterial-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeNoMaterial-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeNoMaterial-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeNoMaterial-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeNoMaterial-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeNoMaterial-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeNoMaterial-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": {
          "revisionId": "DEMO-NO-MATERIAL-EFFECT-closeNoMaterial",
          "schemaRevisionId": "DEMO-ARCHIVE-SCHEMA",
          "sha256": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        }
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-closeNoMaterial",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-closeNoMaterial",
        "assignmentId": "DEMO-ASSIGNMENT-closeNoMaterial",
        "baseReleaseId": "DEMO-OLD-RELEASE-closeNoMaterial",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-closeNoMaterial",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-closeNoMaterial",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-closeNoMaterial",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-closeNoMaterial",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "1073447ca69a1cecc432e66b19cbb133e7df6295b1e393430919cee8fdd94e1e",
    "dependencyDigest": "fc92d8080f4ee1bcb399da22ac055a2472fe3526d411fe10a0f00a46df71a7ac"
  },
  "closeFormerEmployee": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-closeFormerEmployee",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-closeFormerEmployee",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "旧人员停用不抹可关闭余量",
      "payload": {
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-closeFormerEmployee",
        "actionDigest": "4fd1e32a4e3df369fb4b900d1be0dd0b104ecae99bf8852ec3a8c99fd7fbe169",
        "assignments": [
          {
            "assignment": {
              "id": "DEMO-ASSIGNMENT-closeFormerEmployee",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "10",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-closeFormerEmployee",
        "digest": "4fd1e32a4e3df369fb4b900d1be0dd0b104ecae99bf8852ec3a8c99fd7fbe169",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-closeFormerEmployee",
          "inputSnapshotId": "DEMO-ACTION-INPUT-closeFormerEmployee",
          "purpose": "close",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-closeFormerEmployee",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "inactive"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-closeFormerEmployee",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-closeFormerEmployee",
            "assignmentId": "DEMO-ASSIGNMENT-closeFormerEmployee",
            "baseReleaseId": "DEMO-OLD-RELEASE-closeFormerEmployee",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-closeFormerEmployee",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-closeFormerEmployee-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeFormerEmployee-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeFormerEmployee-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeFormerEmployee-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeFormerEmployee-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeFormerEmployee-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeFormerEmployee-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeFormerEmployee-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeFormerEmployee-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeFormerEmployee-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeFormerEmployee-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-closeFormerEmployee-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-closeFormerEmployee",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-closeFormerEmployee",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-closeFormerEmployee",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-closeFormerEmployee"
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-closeFormerEmployee",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "inactive"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-closeFormerEmployee",
        "inputSnapshotId": "DEMO-ACTION-INPUT-closeFormerEmployee",
        "releaseId": "DEMO-OLD-RELEASE-closeFormerEmployee",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-closeFormerEmployee",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-closeFormerEmployee",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-closeFormerEmployee",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-closeFormerEmployee",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-closeFormerEmployee"
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-closeFormerEmployee",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-closeFormerEmployee",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-closeFormerEmployee",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-closeFormerEmployee",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-closeFormerEmployee",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-closeFormerEmployee",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-closeFormerEmployee",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-closeFormerEmployee-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeFormerEmployee-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeFormerEmployee-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeFormerEmployee-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeFormerEmployee-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeFormerEmployee-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeFormerEmployee-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeFormerEmployee-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeFormerEmployee-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeFormerEmployee-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeFormerEmployee-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-closeFormerEmployee-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-closeFormerEmployee",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-closeFormerEmployee",
        "assignmentId": "DEMO-ASSIGNMENT-closeFormerEmployee",
        "baseReleaseId": "DEMO-OLD-RELEASE-closeFormerEmployee",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-closeFormerEmployee",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-closeFormerEmployee",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-closeFormerEmployee",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-closeFormerEmployee",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "b3218d4c47618a7d34952b3059673dfc068a998dee90f5a4c3525a965c8efec5",
    "dependencyDigest": "bbf4a87181351debb085f1681653af355c7c3a75658100af9cd8876f09b24476"
  },
  "reopen": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-reopen",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-reopen",
    "intent": {
      "command": "schedule.reopen",
      "businessDate": "2026-10-26",
      "reason": "原关闭恢复5支为新意图",
      "payload": {
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-reopen",
        "actionDigest": "7cae41daf196143ad06e5fafa4160fbb8b3a5cfb7f1b493277092d3c080f71a2",
        "items": [
          {
            "closureItemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopen",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-reopen",
              "expectedVersion": "4"
            },
            "quantity": {
              "value": "5",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-reopen",
        "digest": "7cae41daf196143ad06e5fafa4160fbb8b3a5cfb7f1b493277092d3c080f71a2",
        "purpose": "reopen",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-reopen",
          "inputSnapshotId": "DEMO-ACTION-INPUT-reopen",
          "purpose": "reopen",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-reopen",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-reopen",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopen",
            "assignmentId": "DEMO-ASSIGNMENT-reopen",
            "baseReleaseId": "DEMO-OLD-RELEASE-reopen",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-reopen",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-reopen-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopen-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopen-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopen-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopen-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopen-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopen-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopen-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopen-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopen-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopen-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopen-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-reopen",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-reopen",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-reopen",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-reopen"
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-reopen",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-reopen",
        "inputSnapshotId": "DEMO-ACTION-INPUT-reopen",
        "releaseId": "DEMO-OLD-RELEASE-reopen",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-reopen",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-reopen",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-reopen",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-reopen",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-reopen"
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-reopen",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-reopen",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-reopen",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-reopen",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-reopen",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-reopen",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-reopen",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-reopen-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopen-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopen-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopen-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopen-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopen-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopen-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopen-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopen-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopen-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopen-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopen-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-reopen",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopen",
        "assignmentId": "DEMO-ASSIGNMENT-reopen",
        "baseReleaseId": "DEMO-OLD-RELEASE-reopen",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-reopen",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-reopen",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-reopen",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-reopen",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "506b39f564af4f2717ed1216149a153215da50ad37b9b6fbae2435baf68ef35a",
    "dependencyDigest": "3bd4958edba9fc3a4e3621512a77f9dcfecf4c63e1d0077c5d2e60c1d7cb0746"
  },
  "reopenSplit": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-reopenSplit",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-reopenSplit",
    "intent": {
      "command": "schedule.reopen",
      "businessDate": "2026-10-26",
      "reason": "同原关闭3＋2合并恢复",
      "payload": {
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-reopenSplit",
        "actionDigest": "41f7f3b121a4f6f6673cde788d0103507c8b4cb6340dff592a6889442ab332f5",
        "items": [
          {
            "closureItemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopenSplit",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-reopenSplit",
              "expectedVersion": "4"
            },
            "quantity": {
              "value": "3",
              "uomId": "DEMO-UOM-PIECE"
            }
          },
          {
            "closureItemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopenSplit",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-reopenSplit",
              "expectedVersion": "4"
            },
            "quantity": {
              "value": "2",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-reopenSplit",
        "digest": "41f7f3b121a4f6f6673cde788d0103507c8b4cb6340dff592a6889442ab332f5",
        "purpose": "reopen",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-reopenSplit",
          "inputSnapshotId": "DEMO-ACTION-INPUT-reopenSplit",
          "purpose": "reopen",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-reopenSplit",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-reopenSplit",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopenSplit",
            "assignmentId": "DEMO-ASSIGNMENT-reopenSplit",
            "baseReleaseId": "DEMO-OLD-RELEASE-reopenSplit",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-reopenSplit",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-reopenSplit-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenSplit-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenSplit-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenSplit-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenSplit-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenSplit-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenSplit-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenSplit-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenSplit-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenSplit-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenSplit-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenSplit-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-reopenSplit",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-reopenSplit",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-reopenSplit",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-reopenSplit"
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-reopenSplit",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-reopenSplit",
        "inputSnapshotId": "DEMO-ACTION-INPUT-reopenSplit",
        "releaseId": "DEMO-OLD-RELEASE-reopenSplit",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-reopenSplit",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-reopenSplit",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-reopenSplit",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-reopenSplit",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-reopenSplit"
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-reopenSplit",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-reopenSplit",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-reopenSplit",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-reopenSplit",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-reopenSplit",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-reopenSplit",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-reopenSplit",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-reopenSplit-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenSplit-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenSplit-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenSplit-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenSplit-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenSplit-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenSplit-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenSplit-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenSplit-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenSplit-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenSplit-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenSplit-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-reopenSplit",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopenSplit",
        "assignmentId": "DEMO-ASSIGNMENT-reopenSplit",
        "baseReleaseId": "DEMO-OLD-RELEASE-reopenSplit",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-reopenSplit",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-reopenSplit",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-reopenSplit",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-reopenSplit",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "2f02c1f90c748a3330f357001c76a805e92e76eae04baea11770065e03dd7d84",
    "dependencyDigest": "406147009528b5fb6da59aef0cdda095d7544bc3a00bf6c656e9bf749375012a"
  },
  "reopenStale": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-reopenStale",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-reopenStale",
    "intent": {
      "command": "schedule.reopen",
      "businessDate": "2026-10-26",
      "reason": "原关闭容量版本已变化",
      "payload": {
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-reopenStale",
        "actionDigest": "e1ade6345f9f5d8d84f70e14d6a8e794bf421f2c1fca68abc7e415d8f433fdff",
        "items": [
          {
            "closureItemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopenStale",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-reopenStale",
              "expectedVersion": "4"
            },
            "quantity": {
              "value": "5",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-reopenStale",
        "digest": "e1ade6345f9f5d8d84f70e14d6a8e794bf421f2c1fca68abc7e415d8f433fdff",
        "purpose": "reopen",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-reopenStale",
          "inputSnapshotId": "DEMO-ACTION-INPUT-reopenStale",
          "purpose": "reopen",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-reopenStale",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-reopenStale",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopenStale",
            "assignmentId": "DEMO-ASSIGNMENT-reopenStale",
            "baseReleaseId": "DEMO-OLD-RELEASE-reopenStale",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-reopenStale",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-reopenStale-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenStale-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenStale-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenStale-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenStale-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenStale-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenStale-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenStale-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenStale-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenStale-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenStale-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-reopenStale-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-reopenStale",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-reopenStale",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-reopenStale",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-reopenStale"
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-reopenStale",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-reopenStale",
        "inputSnapshotId": "DEMO-ACTION-INPUT-reopenStale",
        "releaseId": "DEMO-OLD-RELEASE-reopenStale",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-reopenStale",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-reopenStale",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-reopenStale",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-reopenStale",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-reopenStale"
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-reopenStale",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-reopenStale",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-reopenStale",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-reopenStale",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-reopenStale",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-reopenStale",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-reopenStale",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-reopenStale-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenStale-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenStale-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenStale-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenStale-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenStale-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenStale-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenStale-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenStale-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenStale-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenStale-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-reopenStale-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-reopenStale",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-reopenStale",
        "assignmentId": "DEMO-ASSIGNMENT-reopenStale",
        "baseReleaseId": "DEMO-OLD-RELEASE-reopenStale",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-reopenStale",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-reopenStale",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-reopenStale",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-reopenStale",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "5125bb77f32b0ff71d329175d0ef6c6b7e06abab33f78319a37aaf1c81d2f02d",
    "dependencyDigest": "1792c68896ef4879bfc617e975b5f9b2767bfcd4ab07ade94634792654654f07"
  },
  "revoked": {
    "id": "DEMO-REMAINDER-INDEPENDENT-APPROVAL-revoked",
    "status": "revoked",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DEMO-INDEPENDENT-REVIEW-revoked",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "独立批准已撤销",
      "payload": {
        "actionSnapshotId": "DEMO-ACTION-SNAPSHOT-revoked",
        "actionDigest": "f9dedd1da34601f2d20e15f673887daf425fcc6bd965d547e06a53a67688f9f3",
        "assignments": [
          {
            "assignment": {
              "id": "DEMO-ASSIGNMENT-revoked",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "10",
              "uomId": "DEMO-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DEMO-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DEMO-ACTION-SNAPSHOT-revoked",
        "digest": "f9dedd1da34601f2d20e15f673887daf425fcc6bd965d547e06a53a67688f9f3",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DEMO-OLD-RELEASE-revoked",
          "inputSnapshotId": "DEMO-ACTION-INPUT-revoked",
          "purpose": "close",
          "assignment": {
            "id": "DEMO-ASSIGNMENT-revoked",
            "version": "8",
            "workOperationId": "DEMO-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DEMO-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DEMO-ORIGINAL-CLOSURE-revoked",
            "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-revoked",
            "assignmentId": "DEMO-ASSIGNMENT-revoked",
            "baseReleaseId": "DEMO-OLD-RELEASE-revoked",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DEMO-UOM-PIECE",
            "capacity": {
              "id": "DEMO-CLOSURE-CAPACITY-revoked",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DEMO-SOURCE-revoked-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-revoked-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-revoked-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-revoked-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-revoked-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-revoked-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-revoked-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-revoked-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-revoked-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-revoked-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-revoked-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DEMO-SOURCE-revoked-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DEMO-ACTUAL-HOLD-revoked",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DEMO-FUTURE-BOOKING-revoked",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DEMO-RESERVATION-revoked",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-revoked"
          }
        }
      },
      "assignment": {
        "id": "DEMO-ASSIGNMENT-revoked",
        "version": "8",
        "workOperationId": "DEMO-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DEMO-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "source": {
        "complete": true,
        "version": "DEMO-CURRENT-SOURCE-revoked",
        "inputSnapshotId": "DEMO-ACTION-INPUT-revoked",
        "releaseId": "DEMO-OLD-RELEASE-revoked",
        "releasedRevision": {
          "id": "DEMO-OLD-SCHEDULE-REV-revoked",
          "expectedVersion": "7"
        },
        "policyId": "DEMO-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DEMO-ACTUAL-HOLD-revoked",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DEMO-FUTURE-BOOKING-revoked",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DEMO-RESERVATION-revoked",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DEMO-RETAINED-MATERIAL-DUTY-revoked"
        },
        "candidate": {
          "revision": {
            "id": "DEMO-CANDIDATE-REV-revoked",
            "expectedVersion": "3"
          },
          "simulationId": "DEMO-SIMULATION-revoked",
          "inputSnapshotId": "DEMO-NEW-SIM-INPUT-revoked",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DEMO-CANDIDATE-A-revoked",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            },
            {
              "id": "DEMO-CANDIDATE-B-revoked",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DEMO-WORK-CG60",
              "uom": "DEMO-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DEMO-COMPLETION-REPORT-revoked",
          "allocationId": "DEMO-COMPLETION-ALLOCATION-revoked",
          "canonicalMainQuantity": "40",
          "uomId": "DEMO-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DEMO-SOURCE-revoked-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-revoked-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-revoked-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-revoked-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-revoked-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-revoked-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-revoked-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-revoked-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-revoked-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-revoked-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-revoked-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DEMO-SOURCE-revoked-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DEMO-ORIGINAL-CLOSURE-revoked",
        "itemId": "DEMO-ORIGINAL-CLOSURE-ITEM-revoked",
        "assignmentId": "DEMO-ASSIGNMENT-revoked",
        "baseReleaseId": "DEMO-OLD-RELEASE-revoked",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DEMO-UOM-PIECE",
        "capacity": {
          "id": "DEMO-CLOSURE-CAPACITY-revoked",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DEMO-PRIOR-REOPEN-LINE-revoked",
        "quantity": "5",
        "used": "3",
        "uom": "DEMO-UOM-PIECE",
        "consumptions": [
          {
            "id": "DEMO-REOPEN-CONSUMPTION-revoked",
            "newReleaseItemId": "DEMO-PRIOR-NEW-ITEM-revoked",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "188e7e99bd36263baac3ecc64f1426726f5769429cbac16a0750394d71bbf60a",
    "dependencyDigest": "d8819cdc085396fbb6b47354cb0e31f614eea05d54879c58c12394b3e1096e30"
  }
};
function freeze(x){if(x&&typeof x==="object"){Object.values(x).forEach(freeze);Object.freeze(x);}return x;}
export const actionSnapshots=freeze(snapshots);export const approvalDocuments=freeze(approvals);
