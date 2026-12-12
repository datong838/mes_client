// @ts-nocheck — 视觉稿移植（八十五节）
// Fixed synthetic prior action snapshots and independent approvals; no UI approval producer.
const snapshots={
  "close": {
    "id": "DRILL-ACTION-SNAPSHOT-close",
    "digest": "19c9a06ce2da5be15e7c693390cd32dad6c97eb0c2d77250286913346a0472f6",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-close",
      "inputSnapshotId": "DRILL-ACTION-INPUT-close",
      "purpose": "close",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-close",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-close",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-close",
        "assignmentId": "DRILL-ASSIGNMENT-close",
        "baseReleaseId": "DRILL-OLD-RELEASE-close",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-close",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-close-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-close-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-close-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-close-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-close-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-close-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-close-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-close-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-close-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-close-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-close-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-close-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-close",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-close",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-close",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-close"
      }
    }
  },
  "change": {
    "id": "DRILL-ACTION-SNAPSHOT-change",
    "digest": "8ca1518a80608ecc1c1963c7ccb50756f04f973fc7d3322027060282358b631c",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-change",
      "inputSnapshotId": "DRILL-ACTION-INPUT-change",
      "purpose": "change",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-change",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-change",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-change",
        "assignmentId": "DRILL-ASSIGNMENT-change",
        "baseReleaseId": "DRILL-OLD-RELEASE-change",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-change",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-change-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-change-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-change-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-change-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-change-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-change-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-change-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-change-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-change-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-change-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-change-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-change-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-change",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-change",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-change",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-change",
        "newReservationPlan": [
          {
            "candidateId": "DRILL-CANDIDATE-A-change",
            "quantity": "7",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-change"
          },
          {
            "candidateId": "DRILL-CANDIDATE-B-change",
            "quantity": "5",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-change"
          }
        ]
      }
    }
  },
  "changeConditional": {
    "id": "DRILL-ACTION-SNAPSHOT-changeConditional",
    "digest": "70627add3ad97261e891160dc602196b1dba549b362f46ba87836c87b1ef94cd",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-changeConditional",
      "inputSnapshotId": "DRILL-ACTION-INPUT-changeConditional",
      "purpose": "change",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeConditional",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeConditional",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeConditional",
        "assignmentId": "DRILL-ASSIGNMENT-changeConditional",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeConditional",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeConditional",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-changeConditional-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeConditional-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeConditional-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeConditional-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeConditional-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeConditional-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeConditional-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeConditional-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeConditional-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeConditional-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeConditional-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeConditional-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-changeConditional",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-changeConditional",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-changeConditional",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeConditional",
        "newReservationPlan": [
          {
            "candidateId": "DRILL-CANDIDATE-A-changeConditional",
            "quantity": "7",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeConditional"
          },
          {
            "candidateId": "DRILL-CANDIDATE-B-changeConditional",
            "quantity": "5",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeConditional"
          }
        ]
      }
    }
  },
  "changeQuantity": {
    "id": "DRILL-ACTION-SNAPSHOT-changeQuantity",
    "digest": "56b2fb98a5c4f6f8c379b578cd6e27495e3c585d5098eb2c77cb04c111386e79",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-changeQuantity",
      "inputSnapshotId": "DRILL-ACTION-INPUT-changeQuantity",
      "purpose": "change",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeQuantity",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeQuantity",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeQuantity",
        "assignmentId": "DRILL-ASSIGNMENT-changeQuantity",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeQuantity",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeQuantity",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-changeQuantity-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeQuantity-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeQuantity-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeQuantity-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeQuantity-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeQuantity-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeQuantity-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeQuantity-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeQuantity-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeQuantity-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeQuantity-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeQuantity-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-changeQuantity",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-changeQuantity",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-changeQuantity",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeQuantity",
        "newReservationPlan": [
          {
            "candidateId": "DRILL-CANDIDATE-A-changeQuantity",
            "quantity": "7",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeQuantity"
          },
          {
            "candidateId": "DRILL-CANDIDATE-B-changeQuantity",
            "quantity": "5",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeQuantity"
          }
        ]
      }
    }
  },
  "changeCandidate": {
    "id": "DRILL-ACTION-SNAPSHOT-changeCandidate",
    "digest": "d56b5431806af39ee642c3bffa0070d859a2e5449ae64cdae95df1d61c086707",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-changeCandidate",
      "inputSnapshotId": "DRILL-ACTION-INPUT-changeCandidate",
      "purpose": "change",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeCandidate",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeCandidate",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeCandidate",
        "assignmentId": "DRILL-ASSIGNMENT-changeCandidate",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeCandidate",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeCandidate",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-changeCandidate-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCandidate-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCandidate-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCandidate-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCandidate-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCandidate-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCandidate-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCandidate-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCandidate-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCandidate-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCandidate-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCandidate-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-changeCandidate",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-changeCandidate",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-changeCandidate",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeCandidate",
        "newReservationPlan": [
          {
            "candidateId": "DRILL-CANDIDATE-A-changeCandidate",
            "quantity": "7",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeCandidate"
          },
          {
            "candidateId": "DRILL-CANDIDATE-B-changeCandidate",
            "quantity": "5",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeCandidate"
          }
        ]
      }
    }
  },
  "changeResource": {
    "id": "DRILL-ACTION-SNAPSHOT-changeResource",
    "digest": "de8af39f2c07c53a229a1f916903042f8c6eb9614ebe4844d8cde3f3d65c35bf",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-changeResource",
      "inputSnapshotId": "DRILL-ACTION-INPUT-changeResource",
      "purpose": "change",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeResource",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeResource",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeResource",
        "assignmentId": "DRILL-ASSIGNMENT-changeResource",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeResource",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeResource",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-changeResource-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeResource-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeResource-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeResource-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeResource-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeResource-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeResource-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeResource-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeResource-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeResource-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeResource-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeResource-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-changeResource",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-changeResource",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-changeResource",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeResource",
        "newReservationPlan": [
          {
            "candidateId": "DRILL-CANDIDATE-A-changeResource",
            "quantity": "7",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeResource"
          },
          {
            "candidateId": "DRILL-CANDIDATE-B-changeResource",
            "quantity": "5",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeResource"
          }
        ]
      }
    }
  },
  "changeMaterial": {
    "id": "DRILL-ACTION-SNAPSHOT-changeMaterial",
    "digest": "7777a48bfac088427a4d5ee55d651ea70615e1027e8fce16bd7a50b58e75cfa4",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-changeMaterial",
      "inputSnapshotId": "DRILL-ACTION-INPUT-changeMaterial",
      "purpose": "change",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeMaterial",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeMaterial",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeMaterial",
        "assignmentId": "DRILL-ASSIGNMENT-changeMaterial",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeMaterial",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeMaterial",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-changeMaterial-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeMaterial-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeMaterial-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeMaterial-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeMaterial-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeMaterial-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeMaterial-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeMaterial-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeMaterial-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeMaterial-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeMaterial-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeMaterial-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-changeMaterial",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-changeMaterial",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-changeMaterial",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeMaterial",
        "newReservationPlan": [
          {
            "candidateId": "DRILL-CANDIDATE-A-changeMaterial",
            "quantity": "7",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeMaterial"
          },
          {
            "candidateId": "DRILL-CANDIDATE-B-changeMaterial",
            "quantity": "5",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeMaterial"
          }
        ]
      }
    }
  },
  "changeCustomer": {
    "id": "DRILL-ACTION-SNAPSHOT-changeCustomer",
    "digest": "af789c69842df6d1b01dfa54f7d09d9439f6f0d61ce5685c20690ccfab849392",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-changeCustomer",
      "inputSnapshotId": "DRILL-ACTION-INPUT-changeCustomer",
      "purpose": "change",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeCustomer",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeCustomer",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeCustomer",
        "assignmentId": "DRILL-ASSIGNMENT-changeCustomer",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeCustomer",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeCustomer",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-changeCustomer-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCustomer-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCustomer-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCustomer-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCustomer-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCustomer-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCustomer-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCustomer-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCustomer-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCustomer-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCustomer-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeCustomer-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-changeCustomer",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-changeCustomer",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-changeCustomer",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeCustomer",
        "newReservationPlan": [
          {
            "candidateId": "DRILL-CANDIDATE-A-changeCustomer",
            "quantity": "7",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeCustomer"
          },
          {
            "candidateId": "DRILL-CANDIDATE-B-changeCustomer",
            "quantity": "5",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeCustomer"
          }
        ]
      }
    }
  },
  "changeOldEmployee": {
    "id": "DRILL-ACTION-SNAPSHOT-changeOldEmployee",
    "digest": "4f58a4f0c78804b69e60d2c08d9dffac8806e9470ea982bd3d9cadabd78cb66d",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-changeOldEmployee",
      "inputSnapshotId": "DRILL-ACTION-INPUT-changeOldEmployee",
      "purpose": "change",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeOldEmployee",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeOldEmployee",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeOldEmployee",
        "assignmentId": "DRILL-ASSIGNMENT-changeOldEmployee",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeOldEmployee",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeOldEmployee",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-changeOldEmployee-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeOldEmployee-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeOldEmployee-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeOldEmployee-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeOldEmployee-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeOldEmployee-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeOldEmployee-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeOldEmployee-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeOldEmployee-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeOldEmployee-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeOldEmployee-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-changeOldEmployee-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-changeOldEmployee",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-changeOldEmployee",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-changeOldEmployee",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeOldEmployee",
        "newReservationPlan": [
          {
            "candidateId": "DRILL-CANDIDATE-A-changeOldEmployee",
            "quantity": "7",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeOldEmployee"
          },
          {
            "candidateId": "DRILL-CANDIDATE-B-changeOldEmployee",
            "quantity": "5",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-changeOldEmployee"
          }
        ]
      }
    }
  },
  "newSnapshot": {
    "id": "DRILL-ACTION-SNAPSHOT-newSnapshot",
    "digest": "03f0a62857c2379f90b536ed7b83f03763087fb9669f4b2488e6aa0105b2a2ff",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-newSnapshot",
      "inputSnapshotId": "DRILL-ACTION-INPUT-newSnapshot",
      "purpose": "change",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-newSnapshot",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-newSnapshot",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-newSnapshot",
        "assignmentId": "DRILL-ASSIGNMENT-newSnapshot",
        "baseReleaseId": "DRILL-OLD-RELEASE-newSnapshot",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-newSnapshot",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-newSnapshot-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newSnapshot-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newSnapshot-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newSnapshot-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newSnapshot-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newSnapshot-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newSnapshot-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newSnapshot-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newSnapshot-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newSnapshot-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newSnapshot-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newSnapshot-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-newSnapshot",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-newSnapshot",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-newSnapshot",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-newSnapshot",
        "newReservationPlan": [
          {
            "candidateId": "DRILL-CANDIDATE-A-newSnapshot",
            "quantity": "7",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-newSnapshot"
          },
          {
            "candidateId": "DRILL-CANDIDATE-B-newSnapshot",
            "quantity": "5",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-newSnapshot"
          }
        ]
      }
    }
  },
  "expired": {
    "id": "DRILL-ACTION-SNAPSHOT-expired",
    "digest": "8557f2960f0e0f1a7221ac87e803ed8eaf993f2ed16ac61afb91a20afe9f11c3",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T02:59:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-expired",
      "inputSnapshotId": "DRILL-ACTION-INPUT-expired",
      "purpose": "close",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-expired",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-expired",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-expired",
        "assignmentId": "DRILL-ASSIGNMENT-expired",
        "baseReleaseId": "DRILL-OLD-RELEASE-expired",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-expired",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-expired-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-expired-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-expired-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-expired-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-expired-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-expired-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-expired-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-expired-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-expired-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-expired-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-expired-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-expired-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-expired",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-expired",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-expired",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-expired"
      }
    }
  },
  "newActual": {
    "id": "DRILL-ACTION-SNAPSHOT-newActual",
    "digest": "1251783d162cf6438e966190374c33dd11ea51219642470b1ac317a96bf81ea1",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-newActual",
      "inputSnapshotId": "DRILL-ACTION-INPUT-newActual",
      "purpose": "close",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-newActual",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-newActual",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-newActual",
        "assignmentId": "DRILL-ASSIGNMENT-newActual",
        "baseReleaseId": "DRILL-OLD-RELEASE-newActual",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-newActual",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-newActual-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newActual-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newActual-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newActual-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newActual-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newActual-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newActual-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newActual-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newActual-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newActual-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newActual-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-newActual-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-newActual",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-newActual",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-newActual",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-newActual"
      }
    }
  },
  "wrongPurpose": {
    "id": "DRILL-ACTION-SNAPSHOT-wrongPurpose",
    "digest": "2bc5a6f4eafc2d8a7921701be92620cbcee15ae89b62ebb51c0cc8ff5455f39d",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-wrongPurpose",
      "inputSnapshotId": "DRILL-ACTION-INPUT-wrongPurpose",
      "purpose": "change",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-wrongPurpose",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-wrongPurpose",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-wrongPurpose",
        "assignmentId": "DRILL-ASSIGNMENT-wrongPurpose",
        "baseReleaseId": "DRILL-OLD-RELEASE-wrongPurpose",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-wrongPurpose",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-wrongPurpose-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-wrongPurpose-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-wrongPurpose-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-wrongPurpose-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-wrongPurpose-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-wrongPurpose-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-wrongPurpose-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-wrongPurpose-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-wrongPurpose-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-wrongPurpose-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-wrongPurpose-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-wrongPurpose-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-wrongPurpose",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-wrongPurpose",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-wrongPurpose",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-wrongPurpose"
      }
    }
  },
  "closeAll": {
    "id": "DRILL-ACTION-SNAPSHOT-closeAll",
    "digest": "1d4ae73109f870ae10f0772b9bb7fcf2ce8c4f05be94b431a32fd56e062b33c8",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-closeAll",
      "inputSnapshotId": "DRILL-ACTION-INPUT-closeAll",
      "purpose": "close",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-closeAll",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-closeAll",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-closeAll",
        "assignmentId": "DRILL-ASSIGNMENT-closeAll",
        "baseReleaseId": "DRILL-OLD-RELEASE-closeAll",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-closeAll",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-closeAll-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeAll-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeAll-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeAll-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeAll-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeAll-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeAll-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeAll-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeAll-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeAll-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeAll-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeAll-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-closeAll",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-closeAll",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-closeAll",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-closeAll"
      }
    }
  },
  "closeNoMaterial": {
    "id": "DRILL-ACTION-SNAPSHOT-closeNoMaterial",
    "digest": "422a5728e38e4b5021cc54bfcfd3ee55b8083a6c1d25762240354e0aca61e47e",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-closeNoMaterial",
      "inputSnapshotId": "DRILL-ACTION-INPUT-closeNoMaterial",
      "purpose": "close",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-closeNoMaterial",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-closeNoMaterial",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-closeNoMaterial",
        "assignmentId": "DRILL-ASSIGNMENT-closeNoMaterial",
        "baseReleaseId": "DRILL-OLD-RELEASE-closeNoMaterial",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-closeNoMaterial",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-closeNoMaterial-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeNoMaterial-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeNoMaterial-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeNoMaterial-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeNoMaterial-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeNoMaterial-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeNoMaterial-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeNoMaterial-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeNoMaterial-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeNoMaterial-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeNoMaterial-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeNoMaterial-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-closeNoMaterial",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": null,
      "material": null
    }
  },
  "closeOver": {
    "id": "DRILL-ACTION-SNAPSHOT-closeOver",
    "digest": "f882e5adbcd21122e746f9d8dee6784573d98a4d7498626cb5f39206c4362ff0",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-closeOver",
      "inputSnapshotId": "DRILL-ACTION-INPUT-closeOver",
      "purpose": "close",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-closeOver",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-closeOver",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-closeOver",
        "assignmentId": "DRILL-ASSIGNMENT-closeOver",
        "baseReleaseId": "DRILL-OLD-RELEASE-closeOver",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-closeOver",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-closeOver-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeOver-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeOver-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeOver-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeOver-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeOver-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeOver-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeOver-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeOver-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeOver-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeOver-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeOver-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-closeOver",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-closeOver",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-closeOver",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-closeOver"
      }
    }
  },
  "closeSplit": {
    "id": "DRILL-ACTION-SNAPSHOT-closeSplit",
    "digest": "c620b3156a457ba171e1dd40d1009e5936c8467dc424f9dc07c9559208404b33",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-closeSplit",
      "inputSnapshotId": "DRILL-ACTION-INPUT-closeSplit",
      "purpose": "close",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-closeSplit",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-closeSplit",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-closeSplit",
        "assignmentId": "DRILL-ASSIGNMENT-closeSplit",
        "baseReleaseId": "DRILL-OLD-RELEASE-closeSplit",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-closeSplit",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-closeSplit-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeSplit-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeSplit-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeSplit-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeSplit-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeSplit-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeSplit-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeSplit-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeSplit-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeSplit-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeSplit-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeSplit-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-closeSplit",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-closeSplit",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-closeSplit",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-closeSplit"
      }
    }
  },
  "closeFormerEmployee": {
    "id": "DRILL-ACTION-SNAPSHOT-closeFormerEmployee",
    "digest": "4fd1e32a4e3df369fb4b900d1be0dd0b104ecae99bf8852ec3a8c99fd7fbe169",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-closeFormerEmployee",
      "inputSnapshotId": "DRILL-ACTION-INPUT-closeFormerEmployee",
      "purpose": "close",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-closeFormerEmployee",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "inactive"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-closeFormerEmployee",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-closeFormerEmployee",
        "assignmentId": "DRILL-ASSIGNMENT-closeFormerEmployee",
        "baseReleaseId": "DRILL-OLD-RELEASE-closeFormerEmployee",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-closeFormerEmployee",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-closeFormerEmployee-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeFormerEmployee-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeFormerEmployee-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeFormerEmployee-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeFormerEmployee-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeFormerEmployee-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeFormerEmployee-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeFormerEmployee-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeFormerEmployee-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeFormerEmployee-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeFormerEmployee-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeFormerEmployee-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-closeFormerEmployee",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-closeFormerEmployee",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-closeFormerEmployee",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-closeFormerEmployee"
      }
    }
  },
  "closeMissing": {
    "id": "DRILL-ACTION-SNAPSHOT-closeMissing",
    "digest": "53056449c53e4418ed1fa4d841930c08e9e42f8d31f7bea98330e11d7ca18601",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "incomplete",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-closeMissing",
      "inputSnapshotId": "DRILL-ACTION-INPUT-closeMissing",
      "purpose": "close",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-closeMissing",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": null,
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-closeMissing",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-closeMissing",
        "assignmentId": "DRILL-ASSIGNMENT-closeMissing",
        "baseReleaseId": "DRILL-OLD-RELEASE-closeMissing",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-closeMissing",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-closeMissing-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeMissing-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeMissing-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeMissing-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeMissing-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeMissing-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeMissing-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeMissing-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeMissing-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeMissing-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-closeMissing-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-closeMissing",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-closeMissing",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-closeMissing",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-closeMissing"
      }
    }
  },
  "reopen": {
    "id": "DRILL-ACTION-SNAPSHOT-reopen",
    "digest": "7cae41daf196143ad06e5fafa4160fbb8b3a5cfb7f1b493277092d3c080f71a2",
    "purpose": "reopen",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-reopen",
      "inputSnapshotId": "DRILL-ACTION-INPUT-reopen",
      "purpose": "reopen",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-reopen",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-reopen",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopen",
        "assignmentId": "DRILL-ASSIGNMENT-reopen",
        "baseReleaseId": "DRILL-OLD-RELEASE-reopen",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-reopen",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-reopen-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopen-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopen-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopen-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopen-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopen-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopen-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopen-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopen-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopen-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopen-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopen-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-reopen",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-reopen",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-reopen",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-reopen"
      }
    }
  },
  "reopenSplit": {
    "id": "DRILL-ACTION-SNAPSHOT-reopenSplit",
    "digest": "41f7f3b121a4f6f6673cde788d0103507c8b4cb6340dff592a6889442ab332f5",
    "purpose": "reopen",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-reopenSplit",
      "inputSnapshotId": "DRILL-ACTION-INPUT-reopenSplit",
      "purpose": "reopen",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-reopenSplit",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-reopenSplit",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopenSplit",
        "assignmentId": "DRILL-ASSIGNMENT-reopenSplit",
        "baseReleaseId": "DRILL-OLD-RELEASE-reopenSplit",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-reopenSplit",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-reopenSplit-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenSplit-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenSplit-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenSplit-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenSplit-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenSplit-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenSplit-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenSplit-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenSplit-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenSplit-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenSplit-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenSplit-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-reopenSplit",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-reopenSplit",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-reopenSplit",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-reopenSplit"
      }
    }
  },
  "reopenOver": {
    "id": "DRILL-ACTION-SNAPSHOT-reopenOver",
    "digest": "aadef8846ad28f35763e5d6adcb186ab5060b6a0421c128e838436ee3c26e0cf",
    "purpose": "reopen",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-reopenOver",
      "inputSnapshotId": "DRILL-ACTION-INPUT-reopenOver",
      "purpose": "reopen",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-reopenOver",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-reopenOver",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopenOver",
        "assignmentId": "DRILL-ASSIGNMENT-reopenOver",
        "baseReleaseId": "DRILL-OLD-RELEASE-reopenOver",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-reopenOver",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-reopenOver-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenOver-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenOver-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenOver-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenOver-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenOver-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenOver-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenOver-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenOver-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenOver-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenOver-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenOver-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-reopenOver",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-reopenOver",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-reopenOver",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-reopenOver"
      }
    }
  },
  "reopenStale": {
    "id": "DRILL-ACTION-SNAPSHOT-reopenStale",
    "digest": "e1ade6345f9f5d8d84f70e14d6a8e794bf421f2c1fca68abc7e415d8f433fdff",
    "purpose": "reopen",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-reopenStale",
      "inputSnapshotId": "DRILL-ACTION-INPUT-reopenStale",
      "purpose": "reopen",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-reopenStale",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-reopenStale",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopenStale",
        "assignmentId": "DRILL-ASSIGNMENT-reopenStale",
        "baseReleaseId": "DRILL-OLD-RELEASE-reopenStale",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-reopenStale",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-reopenStale-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenStale-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenStale-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenStale-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenStale-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenStale-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenStale-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenStale-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenStale-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenStale-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenStale-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-reopenStale-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-reopenStale",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-reopenStale",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-reopenStale",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-reopenStale"
      }
    }
  },
  "revoked": {
    "id": "DRILL-ACTION-SNAPSHOT-revoked",
    "digest": "f9dedd1da34601f2d20e15f673887daf425fcc6bd965d547e06a53a67688f9f3",
    "purpose": "close",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-revoked",
      "inputSnapshotId": "DRILL-ACTION-INPUT-revoked",
      "purpose": "close",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-revoked",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-revoked",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-revoked",
        "assignmentId": "DRILL-ASSIGNMENT-revoked",
        "baseReleaseId": "DRILL-OLD-RELEASE-revoked",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-revoked",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-revoked-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-revoked-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-revoked-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-revoked-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-revoked-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-revoked-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-revoked-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-revoked-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-revoked-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-revoked-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-revoked-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-revoked-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-revoked",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-revoked",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-revoked",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "5",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-revoked"
      }
    }
  },
  "unknown": {
    "id": "DRILL-ACTION-SNAPSHOT-unknown",
    "digest": "ef1af3ff59b40f456436567b605163ecb80166c2384d5a0506a4163bd532d485",
    "purpose": "change",
    "capturedAt": "2026-10-26T02:40:00.000000Z",
    "expiresAt": "2026-10-26T04:00:00.000000Z",
    "state": "ready",
    "capture": {
      "baseReleaseId": "DRILL-OLD-RELEASE-unknown",
      "inputSnapshotId": "DRILL-ACTION-INPUT-unknown",
      "purpose": "change",
      "assignment": {
        "id": "DRILL-ASSIGNMENT-unknown",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
        "plan": "100",
        "fulfilled": "40",
        "closed": "20",
        "transferred": "10",
        "balanceVersion": "12",
        "phase": "正在执行，未发生余量可分离",
        "employeeStatus": "active"
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-unknown",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-unknown",
        "assignmentId": "DRILL-ASSIGNMENT-unknown",
        "baseReleaseId": "DRILL-OLD-RELEASE-unknown",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-unknown",
          "version": "4"
        }
      },
      "sourceRecords": [
        {
          "id": "DRILL-SOURCE-unknown-0",
          "label": "原发布",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-unknown-1",
          "label": "作业",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-unknown-2",
          "label": "完成归属",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-unknown-3",
          "label": "原关闭",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-unknown-4",
          "label": "原移出",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-unknown-5",
          "label": "现场占用",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-unknown-6",
          "label": "未来预约",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-unknown-7",
          "label": "材料预留",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-unknown-8",
          "label": "已领与在外",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-unknown-9",
          "label": "政策",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-unknown-10",
          "label": "当前权限",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        },
        {
          "id": "DRILL-SOURCE-unknown-11",
          "label": "期间",
          "observedAt": "2026-10-26T02:30:00.000000Z"
        }
      ],
      "oldActualHold": {
        "id": "DRILL-ACTUAL-HOLD-unknown",
        "state": "active",
        "resource": "挤压机一号",
        "scope": "原实际执行，未清机"
      },
      "booking": {
        "id": "DRILL-FUTURE-BOOKING-unknown",
        "state": "active",
        "interval": "10月27日08:00—12:00",
        "dispositionState": "not_applied"
      },
      "material": {
        "reservationId": "DRILL-RESERVATION-unknown",
        "version": "9",
        "reserved": "50",
        "fulfilled": "20",
        "issuedActual": "20",
        "stockQuantity": "100",
        "uom": "公斤",
        "unfulfilledRelease": "12",
        "attributionComplete": true,
        "stockActualUnchanged": true,
        "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-unknown",
        "newReservationPlan": [
          {
            "candidateId": "DRILL-CANDIDATE-A-unknown",
            "quantity": "7",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-unknown"
          },
          {
            "candidateId": "DRILL-CANDIDATE-B-unknown",
            "quantity": "5",
            "uomId": "DRILL-UOM-KG",
            "balanceId": "DRILL-STOCK-BALANCE-unknown"
          }
        ]
      }
    }
  }
};
const approvals={
  "close": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-close",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-close",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "关闭原余量中的10支",
      "payload": {
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-close",
        "actionDigest": "19c9a06ce2da5be15e7c693390cd32dad6c97eb0c2d77250286913346a0472f6",
        "assignments": [
          {
            "assignment": {
              "id": "DRILL-ASSIGNMENT-close",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "10",
              "uomId": "DRILL-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-close",
        "digest": "19c9a06ce2da5be15e7c693390cd32dad6c97eb0c2d77250286913346a0472f6",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-close",
          "inputSnapshotId": "DRILL-ACTION-INPUT-close",
          "purpose": "close",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-close",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-close",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-close",
            "assignmentId": "DRILL-ASSIGNMENT-close",
            "baseReleaseId": "DRILL-OLD-RELEASE-close",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-close",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-close-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-close-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-close-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-close-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-close-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-close-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-close-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-close-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-close-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-close-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-close-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-close-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-close",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-close",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-close",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-close"
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-close",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-close",
        "inputSnapshotId": "DRILL-ACTION-INPUT-close",
        "releaseId": "DRILL-OLD-RELEASE-close",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-close",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-close",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-close",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-close",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-close"
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-close",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-close",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-close",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-close",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-close",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-close",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-close",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-close-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-close-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-close-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-close-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-close-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-close-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-close-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-close-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-close-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-close-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-close-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-close-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-close",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-close",
        "assignmentId": "DRILL-ASSIGNMENT-close",
        "baseReleaseId": "DRILL-OLD-RELEASE-close",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-close",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-close",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-close",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-close",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "953ce68460c3a17924ade7f30e4266e3dcf35dcf9c38c6ba02a6168dd8e60464",
    "dependencyDigest": "3b79b1108a967edcfb2407015336eab4c98d49fd23123317518df4703290cd44"
  },
  "change": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-change",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-change",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "把20支余量重排为12＋8",
      "payload": {
        "newCandidateRevision": {
          "id": "DRILL-CANDIDATE-REV-change",
          "expectedVersion": "3"
        },
        "simulationId": "DRILL-SIMULATION-change",
        "inputSnapshotId": "DRILL-NEW-SIM-INPUT-change",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DRILL-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DRILL-START-POLICY-R5",
        "commitmentMode": "confirmed",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-change",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-change",
        "actionDigest": "8ca1518a80608ecc1c1963c7ccb50756f04f973fc7d3322027060282358b631c",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DRILL-ASSIGNMENT-change",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DRILL-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DRILL-CANDIDATE-A-change",
              "DRILL-CANDIDATE-B-change"
            ]
          }
        ],
        "changePolicyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-change",
        "digest": "8ca1518a80608ecc1c1963c7ccb50756f04f973fc7d3322027060282358b631c",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-change",
          "inputSnapshotId": "DRILL-ACTION-INPUT-change",
          "purpose": "change",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-change",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-change",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-change",
            "assignmentId": "DRILL-ASSIGNMENT-change",
            "baseReleaseId": "DRILL-OLD-RELEASE-change",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-change",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-change-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-change-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-change-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-change-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-change-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-change-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-change-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-change-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-change-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-change-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-change-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-change-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-change",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-change",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-change",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-change",
            "newReservationPlan": [
              {
                "candidateId": "DRILL-CANDIDATE-A-change",
                "quantity": "7",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-change"
              },
              {
                "candidateId": "DRILL-CANDIDATE-B-change",
                "quantity": "5",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-change"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-change",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-change",
        "inputSnapshotId": "DRILL-ACTION-INPUT-change",
        "releaseId": "DRILL-OLD-RELEASE-change",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-change",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-change",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-change",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-change",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-change",
          "newReservationPlan": [
            {
              "candidateId": "DRILL-CANDIDATE-A-change",
              "quantity": "7",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-change"
            },
            {
              "candidateId": "DRILL-CANDIDATE-B-change",
              "quantity": "5",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-change"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-change",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-change",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-change",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-change",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-change",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-change",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-change",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-change-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-change-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-change-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-change-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-change-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-change-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-change-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-change-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-change-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-change-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-change-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-change-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-change",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-change",
        "assignmentId": "DRILL-ASSIGNMENT-change",
        "baseReleaseId": "DRILL-OLD-RELEASE-change",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-change",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-change",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-change",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-change",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "01568774723b181f29bb25a89e9791824e6f680a3eaf0f1200dd7f6624904c59",
    "dependencyDigest": "2322e847c1f5952429221883694b9d7354b5f51cae8db70237ad3fffb4c11f20"
  },
  "changeConditional": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-changeConditional",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-changeConditional",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "有据未来条件承诺重排",
      "payload": {
        "newCandidateRevision": {
          "id": "DRILL-CANDIDATE-REV-changeConditional",
          "expectedVersion": "3"
        },
        "simulationId": "DRILL-SIMULATION-changeConditional",
        "inputSnapshotId": "DRILL-NEW-SIM-INPUT-changeConditional",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DRILL-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DRILL-START-POLICY-R5",
        "commitmentMode": "allow_conditional",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-changeConditional",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-changeConditional",
        "actionDigest": "70627add3ad97261e891160dc602196b1dba549b362f46ba87836c87b1ef94cd",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DRILL-ASSIGNMENT-changeConditional",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DRILL-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DRILL-CANDIDATE-A-changeConditional",
              "DRILL-CANDIDATE-B-changeConditional"
            ]
          }
        ],
        "changePolicyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-changeConditional",
        "digest": "70627add3ad97261e891160dc602196b1dba549b362f46ba87836c87b1ef94cd",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-changeConditional",
          "inputSnapshotId": "DRILL-ACTION-INPUT-changeConditional",
          "purpose": "change",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-changeConditional",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-changeConditional",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeConditional",
            "assignmentId": "DRILL-ASSIGNMENT-changeConditional",
            "baseReleaseId": "DRILL-OLD-RELEASE-changeConditional",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-changeConditional",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-changeConditional-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeConditional-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeConditional-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeConditional-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeConditional-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeConditional-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeConditional-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeConditional-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeConditional-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeConditional-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeConditional-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeConditional-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-changeConditional",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-changeConditional",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-changeConditional",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeConditional",
            "newReservationPlan": [
              {
                "candidateId": "DRILL-CANDIDATE-A-changeConditional",
                "quantity": "7",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-changeConditional"
              },
              {
                "candidateId": "DRILL-CANDIDATE-B-changeConditional",
                "quantity": "5",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-changeConditional"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeConditional",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-changeConditional",
        "inputSnapshotId": "DRILL-ACTION-INPUT-changeConditional",
        "releaseId": "DRILL-OLD-RELEASE-changeConditional",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-changeConditional",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "conditional_occupied",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-changeConditional",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-changeConditional",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-changeConditional",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeConditional",
          "newReservationPlan": [
            {
              "candidateId": "DRILL-CANDIDATE-A-changeConditional",
              "quantity": "7",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-changeConditional"
            },
            {
              "candidateId": "DRILL-CANDIDATE-B-changeConditional",
              "quantity": "5",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-changeConditional"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-changeConditional",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-changeConditional",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-changeConditional",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-changeConditional",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-changeConditional",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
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
          "reportId": "DRILL-COMPLETION-REPORT-changeConditional",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-changeConditional",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-changeConditional-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeConditional-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeConditional-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeConditional-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeConditional-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeConditional-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeConditional-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeConditional-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeConditional-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeConditional-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeConditional-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeConditional-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeConditional",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeConditional",
        "assignmentId": "DRILL-ASSIGNMENT-changeConditional",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeConditional",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeConditional",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-changeConditional",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-changeConditional",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-changeConditional",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "bcd74acbb91dde9bd30d9e81a7cd289771a3cdbe1c9917ad3fb6c867d2e0bbaf",
    "dependencyDigest": "670d18a1eabc5580abf2d3437ebd390b8f5cb4e066de1bc4c7e3d3e8e044e3bb"
  },
  "changeCandidate": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-changeCandidate",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-changeCandidate",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "换候选不能沿旧批准",
      "payload": {
        "newCandidateRevision": {
          "id": "DRILL-CANDIDATE-REV-changeCandidate",
          "expectedVersion": "3"
        },
        "simulationId": "DRILL-SIMULATION-changeCandidate",
        "inputSnapshotId": "DRILL-NEW-SIM-INPUT-changeCandidate",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DRILL-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DRILL-START-POLICY-R5",
        "commitmentMode": "confirmed",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-changeCandidate",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-changeCandidate",
        "actionDigest": "d56b5431806af39ee642c3bffa0070d859a2e5449ae64cdae95df1d61c086707",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DRILL-ASSIGNMENT-changeCandidate",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DRILL-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DRILL-CANDIDATE-A-changeCandidate",
              "DRILL-CANDIDATE-B-changeCandidate"
            ]
          }
        ],
        "changePolicyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-changeCandidate",
        "digest": "d56b5431806af39ee642c3bffa0070d859a2e5449ae64cdae95df1d61c086707",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-changeCandidate",
          "inputSnapshotId": "DRILL-ACTION-INPUT-changeCandidate",
          "purpose": "change",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-changeCandidate",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-changeCandidate",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeCandidate",
            "assignmentId": "DRILL-ASSIGNMENT-changeCandidate",
            "baseReleaseId": "DRILL-OLD-RELEASE-changeCandidate",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-changeCandidate",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-changeCandidate-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCandidate-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCandidate-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCandidate-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCandidate-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCandidate-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCandidate-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCandidate-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCandidate-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCandidate-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCandidate-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCandidate-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-changeCandidate",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-changeCandidate",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-changeCandidate",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeCandidate",
            "newReservationPlan": [
              {
                "candidateId": "DRILL-CANDIDATE-A-changeCandidate",
                "quantity": "7",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-changeCandidate"
              },
              {
                "candidateId": "DRILL-CANDIDATE-B-changeCandidate",
                "quantity": "5",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-changeCandidate"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeCandidate",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-changeCandidate",
        "inputSnapshotId": "DRILL-ACTION-INPUT-changeCandidate",
        "releaseId": "DRILL-OLD-RELEASE-changeCandidate",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-changeCandidate",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-changeCandidate",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-changeCandidate",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-changeCandidate",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeCandidate",
          "newReservationPlan": [
            {
              "candidateId": "DRILL-CANDIDATE-A-changeCandidate",
              "quantity": "7",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-changeCandidate"
            },
            {
              "candidateId": "DRILL-CANDIDATE-B-changeCandidate",
              "quantity": "5",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-changeCandidate"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-changeCandidate",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-changeCandidate",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-changeCandidate",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-changeCandidate",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-changeCandidate",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-changeCandidate",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-changeCandidate",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-changeCandidate-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCandidate-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCandidate-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCandidate-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCandidate-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCandidate-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCandidate-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCandidate-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCandidate-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCandidate-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCandidate-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCandidate-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeCandidate",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeCandidate",
        "assignmentId": "DRILL-ASSIGNMENT-changeCandidate",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeCandidate",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeCandidate",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-changeCandidate",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-changeCandidate",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-changeCandidate",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "cd5a4eac327bb6b567fe60a93ba442a99090bcafe6c4cd6114eb7494fba8d65a",
    "dependencyDigest": "77cea32743a579b71b860df894ba735d223c34166453654188fdc00df35a51bb"
  },
  "changeResource": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-changeResource",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-changeResource",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "新资源状态尚未确定",
      "payload": {
        "newCandidateRevision": {
          "id": "DRILL-CANDIDATE-REV-changeResource",
          "expectedVersion": "3"
        },
        "simulationId": "DRILL-SIMULATION-changeResource",
        "inputSnapshotId": "DRILL-NEW-SIM-INPUT-changeResource",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DRILL-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DRILL-START-POLICY-R5",
        "commitmentMode": "confirmed",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-changeResource",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-changeResource",
        "actionDigest": "de8af39f2c07c53a229a1f916903042f8c6eb9614ebe4844d8cde3f3d65c35bf",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DRILL-ASSIGNMENT-changeResource",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DRILL-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DRILL-CANDIDATE-A-changeResource",
              "DRILL-CANDIDATE-B-changeResource"
            ]
          }
        ],
        "changePolicyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-changeResource",
        "digest": "de8af39f2c07c53a229a1f916903042f8c6eb9614ebe4844d8cde3f3d65c35bf",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-changeResource",
          "inputSnapshotId": "DRILL-ACTION-INPUT-changeResource",
          "purpose": "change",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-changeResource",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-changeResource",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeResource",
            "assignmentId": "DRILL-ASSIGNMENT-changeResource",
            "baseReleaseId": "DRILL-OLD-RELEASE-changeResource",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-changeResource",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-changeResource-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeResource-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeResource-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeResource-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeResource-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeResource-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeResource-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeResource-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeResource-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeResource-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeResource-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeResource-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-changeResource",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-changeResource",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-changeResource",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeResource",
            "newReservationPlan": [
              {
                "candidateId": "DRILL-CANDIDATE-A-changeResource",
                "quantity": "7",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-changeResource"
              },
              {
                "candidateId": "DRILL-CANDIDATE-B-changeResource",
                "quantity": "5",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-changeResource"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeResource",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-changeResource",
        "inputSnapshotId": "DRILL-ACTION-INPUT-changeResource",
        "releaseId": "DRILL-OLD-RELEASE-changeResource",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-changeResource",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-changeResource",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-changeResource",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-changeResource",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeResource",
          "newReservationPlan": [
            {
              "candidateId": "DRILL-CANDIDATE-A-changeResource",
              "quantity": "7",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-changeResource"
            },
            {
              "candidateId": "DRILL-CANDIDATE-B-changeResource",
              "quantity": "5",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-changeResource"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-changeResource",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-changeResource",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-changeResource",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-changeResource",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-changeResource",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-changeResource",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-changeResource",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-changeResource-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeResource-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeResource-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeResource-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeResource-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeResource-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeResource-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeResource-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeResource-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeResource-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeResource-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeResource-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeResource",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeResource",
        "assignmentId": "DRILL-ASSIGNMENT-changeResource",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeResource",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeResource",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-changeResource",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-changeResource",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-changeResource",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "e3bd997a6932899cffd54a2cbf978163e30c1ef2302d93864f93ab4459416d3a",
    "dependencyDigest": "590f6463d639090721f32f84ce5aa83e7bc393313e7420a7e21e14568d1bb876"
  },
  "changeMaterial": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-changeMaterial",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-changeMaterial",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "材料在外归属未齐",
      "payload": {
        "newCandidateRevision": {
          "id": "DRILL-CANDIDATE-REV-changeMaterial",
          "expectedVersion": "3"
        },
        "simulationId": "DRILL-SIMULATION-changeMaterial",
        "inputSnapshotId": "DRILL-NEW-SIM-INPUT-changeMaterial",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DRILL-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DRILL-START-POLICY-R5",
        "commitmentMode": "confirmed",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-changeMaterial",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-changeMaterial",
        "actionDigest": "7777a48bfac088427a4d5ee55d651ea70615e1027e8fce16bd7a50b58e75cfa4",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DRILL-ASSIGNMENT-changeMaterial",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DRILL-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DRILL-CANDIDATE-A-changeMaterial",
              "DRILL-CANDIDATE-B-changeMaterial"
            ]
          }
        ],
        "changePolicyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-changeMaterial",
        "digest": "7777a48bfac088427a4d5ee55d651ea70615e1027e8fce16bd7a50b58e75cfa4",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-changeMaterial",
          "inputSnapshotId": "DRILL-ACTION-INPUT-changeMaterial",
          "purpose": "change",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-changeMaterial",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-changeMaterial",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeMaterial",
            "assignmentId": "DRILL-ASSIGNMENT-changeMaterial",
            "baseReleaseId": "DRILL-OLD-RELEASE-changeMaterial",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-changeMaterial",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-changeMaterial-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeMaterial-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeMaterial-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeMaterial-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeMaterial-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeMaterial-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeMaterial-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeMaterial-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeMaterial-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeMaterial-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeMaterial-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeMaterial-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-changeMaterial",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-changeMaterial",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-changeMaterial",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeMaterial",
            "newReservationPlan": [
              {
                "candidateId": "DRILL-CANDIDATE-A-changeMaterial",
                "quantity": "7",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-changeMaterial"
              },
              {
                "candidateId": "DRILL-CANDIDATE-B-changeMaterial",
                "quantity": "5",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-changeMaterial"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeMaterial",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-changeMaterial",
        "inputSnapshotId": "DRILL-ACTION-INPUT-changeMaterial",
        "releaseId": "DRILL-OLD-RELEASE-changeMaterial",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-changeMaterial",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-changeMaterial",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-changeMaterial",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-changeMaterial",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeMaterial",
          "newReservationPlan": [
            {
              "candidateId": "DRILL-CANDIDATE-A-changeMaterial",
              "quantity": "7",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-changeMaterial"
            },
            {
              "candidateId": "DRILL-CANDIDATE-B-changeMaterial",
              "quantity": "5",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-changeMaterial"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-changeMaterial",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-changeMaterial",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-changeMaterial",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-changeMaterial",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-changeMaterial",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-changeMaterial",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-changeMaterial",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-changeMaterial-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeMaterial-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeMaterial-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeMaterial-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeMaterial-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeMaterial-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeMaterial-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeMaterial-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeMaterial-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeMaterial-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeMaterial-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeMaterial-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeMaterial",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeMaterial",
        "assignmentId": "DRILL-ASSIGNMENT-changeMaterial",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeMaterial",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeMaterial",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-changeMaterial",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-changeMaterial",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-changeMaterial",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "6517a3a138332e0e8f30031c3313a2ad7507f10a349a9dd90a568693fd0a5bde",
    "dependencyDigest": "83458e51c0c364581198c6bb0a2f3012139125d632af6141927a09f86cdfe6ca"
  },
  "changeCustomer": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-changeCustomer",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-changeCustomer",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "新客户用途已有冻结",
      "payload": {
        "newCandidateRevision": {
          "id": "DRILL-CANDIDATE-REV-changeCustomer",
          "expectedVersion": "3"
        },
        "simulationId": "DRILL-SIMULATION-changeCustomer",
        "inputSnapshotId": "DRILL-NEW-SIM-INPUT-changeCustomer",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DRILL-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DRILL-START-POLICY-R5",
        "commitmentMode": "confirmed",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-changeCustomer",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-changeCustomer",
        "actionDigest": "af789c69842df6d1b01dfa54f7d09d9439f6f0d61ce5685c20690ccfab849392",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DRILL-ASSIGNMENT-changeCustomer",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DRILL-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DRILL-CANDIDATE-A-changeCustomer",
              "DRILL-CANDIDATE-B-changeCustomer"
            ]
          }
        ],
        "changePolicyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-changeCustomer",
        "digest": "af789c69842df6d1b01dfa54f7d09d9439f6f0d61ce5685c20690ccfab849392",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-changeCustomer",
          "inputSnapshotId": "DRILL-ACTION-INPUT-changeCustomer",
          "purpose": "change",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-changeCustomer",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-changeCustomer",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeCustomer",
            "assignmentId": "DRILL-ASSIGNMENT-changeCustomer",
            "baseReleaseId": "DRILL-OLD-RELEASE-changeCustomer",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-changeCustomer",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-changeCustomer-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCustomer-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCustomer-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCustomer-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCustomer-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCustomer-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCustomer-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCustomer-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCustomer-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCustomer-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCustomer-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeCustomer-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-changeCustomer",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-changeCustomer",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-changeCustomer",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeCustomer",
            "newReservationPlan": [
              {
                "candidateId": "DRILL-CANDIDATE-A-changeCustomer",
                "quantity": "7",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-changeCustomer"
              },
              {
                "candidateId": "DRILL-CANDIDATE-B-changeCustomer",
                "quantity": "5",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-changeCustomer"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeCustomer",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-changeCustomer",
        "inputSnapshotId": "DRILL-ACTION-INPUT-changeCustomer",
        "releaseId": "DRILL-OLD-RELEASE-changeCustomer",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-changeCustomer",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-changeCustomer",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-changeCustomer",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-changeCustomer",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeCustomer",
          "newReservationPlan": [
            {
              "candidateId": "DRILL-CANDIDATE-A-changeCustomer",
              "quantity": "7",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-changeCustomer"
            },
            {
              "candidateId": "DRILL-CANDIDATE-B-changeCustomer",
              "quantity": "5",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-changeCustomer"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-changeCustomer",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-changeCustomer",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-changeCustomer",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-changeCustomer",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-changeCustomer",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-changeCustomer",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-changeCustomer",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-changeCustomer-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCustomer-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCustomer-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCustomer-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCustomer-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCustomer-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCustomer-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCustomer-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCustomer-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCustomer-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCustomer-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeCustomer-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeCustomer",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeCustomer",
        "assignmentId": "DRILL-ASSIGNMENT-changeCustomer",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeCustomer",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeCustomer",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-changeCustomer",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-changeCustomer",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-changeCustomer",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "f3703eebeddc7e52584285bdd369616b3cfaf6ab723d451c1cc0223b2a2a8a14",
    "dependencyDigest": "11933c12609543000dc0afb86f39ed8d3ccd18f555471e85f5dcc1b2b54ad38e"
  },
  "changeOldEmployee": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-changeOldEmployee",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-changeOldEmployee",
    "intent": {
      "command": "schedule.change",
      "businessDate": "2026-10-26",
      "reason": "新分配人员当前资格失效",
      "payload": {
        "newCandidateRevision": {
          "id": "DRILL-CANDIDATE-REV-changeOldEmployee",
          "expectedVersion": "3"
        },
        "simulationId": "DRILL-SIMULATION-changeOldEmployee",
        "inputSnapshotId": "DRILL-NEW-SIM-INPUT-changeOldEmployee",
        "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
        "materialReservationPolicyRevisionId": "DRILL-MATERIAL-RESERVATION-POLICY-R4",
        "startPolicyRevisionId": "DRILL-START-POLICY-R5",
        "commitmentMode": "confirmed",
        "cutoverAt": "2026-10-27T00:00:00.000000Z",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-changeOldEmployee",
          "expectedVersion": "7"
        },
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-changeOldEmployee",
        "actionDigest": "4f58a4f0c78804b69e60d2c08d9dffac8806e9470ea982bd3d9cadabd78cb66d",
        "replacementGroups": [
          {
            "sourceAssignments": [
              {
                "assignment": {
                  "id": "DRILL-ASSIGNMENT-changeOldEmployee",
                  "expectedVersion": "8"
                },
                "quantity": {
                  "value": "20",
                  "uomId": "DRILL-UOM-PIECE"
                }
              }
            ],
            "newCandidateIds": [
              "DRILL-CANDIDATE-A-changeOldEmployee",
              "DRILL-CANDIDATE-B-changeOldEmployee"
            ]
          }
        ],
        "changePolicyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-changeOldEmployee",
        "digest": "4f58a4f0c78804b69e60d2c08d9dffac8806e9470ea982bd3d9cadabd78cb66d",
        "purpose": "change",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-changeOldEmployee",
          "inputSnapshotId": "DRILL-ACTION-INPUT-changeOldEmployee",
          "purpose": "change",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-changeOldEmployee",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-changeOldEmployee",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeOldEmployee",
            "assignmentId": "DRILL-ASSIGNMENT-changeOldEmployee",
            "baseReleaseId": "DRILL-OLD-RELEASE-changeOldEmployee",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-changeOldEmployee",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-changeOldEmployee-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeOldEmployee-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeOldEmployee-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeOldEmployee-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeOldEmployee-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeOldEmployee-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeOldEmployee-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeOldEmployee-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeOldEmployee-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeOldEmployee-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeOldEmployee-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-changeOldEmployee-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-changeOldEmployee",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-changeOldEmployee",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-changeOldEmployee",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "12",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeOldEmployee",
            "newReservationPlan": [
              {
                "candidateId": "DRILL-CANDIDATE-A-changeOldEmployee",
                "quantity": "7",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-changeOldEmployee"
              },
              {
                "candidateId": "DRILL-CANDIDATE-B-changeOldEmployee",
                "quantity": "5",
                "uomId": "DRILL-UOM-KG",
                "balanceId": "DRILL-STOCK-BALANCE-changeOldEmployee"
              }
            ]
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-changeOldEmployee",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-changeOldEmployee",
        "inputSnapshotId": "DRILL-ACTION-INPUT-changeOldEmployee",
        "releaseId": "DRILL-OLD-RELEASE-changeOldEmployee",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-changeOldEmployee",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-changeOldEmployee",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-changeOldEmployee",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-changeOldEmployee",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "12",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-changeOldEmployee",
          "newReservationPlan": [
            {
              "candidateId": "DRILL-CANDIDATE-A-changeOldEmployee",
              "quantity": "7",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-changeOldEmployee"
            },
            {
              "candidateId": "DRILL-CANDIDATE-B-changeOldEmployee",
              "quantity": "5",
              "uomId": "DRILL-UOM-KG",
              "balanceId": "DRILL-STOCK-BALANCE-changeOldEmployee"
            }
          ]
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-changeOldEmployee",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-changeOldEmployee",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-changeOldEmployee",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-changeOldEmployee",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-changeOldEmployee",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-changeOldEmployee",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-changeOldEmployee",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-changeOldEmployee-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeOldEmployee-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeOldEmployee-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeOldEmployee-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeOldEmployee-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeOldEmployee-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeOldEmployee-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeOldEmployee-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeOldEmployee-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeOldEmployee-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeOldEmployee-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-changeOldEmployee-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-changeOldEmployee",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-changeOldEmployee",
        "assignmentId": "DRILL-ASSIGNMENT-changeOldEmployee",
        "baseReleaseId": "DRILL-OLD-RELEASE-changeOldEmployee",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-changeOldEmployee",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-changeOldEmployee",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-changeOldEmployee",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-changeOldEmployee",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "7b248fd3af1412e3ee20cb5944cc0a1b56cfb819820643f41761d8c2dcb79e9c",
    "dependencyDigest": "2b27c507b3b7f7c6eb8e7fba3af3d207208cc197394f36f94151017547c454c3"
  },
  "expired": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-expired",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-expired",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "原当时状态记录已到期",
      "payload": {
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-expired",
        "actionDigest": "8557f2960f0e0f1a7221ac87e803ed8eaf993f2ed16ac61afb91a20afe9f11c3",
        "assignments": [
          {
            "assignment": {
              "id": "DRILL-ASSIGNMENT-expired",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "10",
              "uomId": "DRILL-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-expired",
        "digest": "8557f2960f0e0f1a7221ac87e803ed8eaf993f2ed16ac61afb91a20afe9f11c3",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T02:59:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-expired",
          "inputSnapshotId": "DRILL-ACTION-INPUT-expired",
          "purpose": "close",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-expired",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-expired",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-expired",
            "assignmentId": "DRILL-ASSIGNMENT-expired",
            "baseReleaseId": "DRILL-OLD-RELEASE-expired",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-expired",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-expired-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-expired-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-expired-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-expired-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-expired-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-expired-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-expired-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-expired-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-expired-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-expired-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-expired-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-expired-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-expired",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-expired",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-expired",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-expired"
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-expired",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-expired",
        "inputSnapshotId": "DRILL-ACTION-INPUT-expired",
        "releaseId": "DRILL-OLD-RELEASE-expired",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-expired",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-expired",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-expired",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-expired",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-expired"
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-expired",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-expired",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-expired",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-expired",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-expired",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-expired",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-expired",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-expired-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-expired-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-expired-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-expired-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-expired-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-expired-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-expired-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-expired-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-expired-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-expired-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-expired-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-expired-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-expired",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-expired",
        "assignmentId": "DRILL-ASSIGNMENT-expired",
        "baseReleaseId": "DRILL-OLD-RELEASE-expired",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-expired",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-expired",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-expired",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-expired",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "1c7dc44f14c2874c6224ef689f22b50892d4da8e97a9091ef3175e8f60e19ebf",
    "dependencyDigest": "64f7d51895e513ecdd5780ef995acc417bc919f962ffe9beb9d686b4a0bf5655"
  },
  "newActual": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-newActual",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-newActual",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "捕获后新增完成事实",
      "payload": {
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-newActual",
        "actionDigest": "1251783d162cf6438e966190374c33dd11ea51219642470b1ac317a96bf81ea1",
        "assignments": [
          {
            "assignment": {
              "id": "DRILL-ASSIGNMENT-newActual",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "10",
              "uomId": "DRILL-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-newActual",
        "digest": "1251783d162cf6438e966190374c33dd11ea51219642470b1ac317a96bf81ea1",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-newActual",
          "inputSnapshotId": "DRILL-ACTION-INPUT-newActual",
          "purpose": "close",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-newActual",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-newActual",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-newActual",
            "assignmentId": "DRILL-ASSIGNMENT-newActual",
            "baseReleaseId": "DRILL-OLD-RELEASE-newActual",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-newActual",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-newActual-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-newActual-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-newActual-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-newActual-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-newActual-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-newActual-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-newActual-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-newActual-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-newActual-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-newActual-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-newActual-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-newActual-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-newActual",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-newActual",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-newActual",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-newActual"
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-newActual",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-newActual",
        "inputSnapshotId": "DRILL-ACTION-INPUT-newActual",
        "releaseId": "DRILL-OLD-RELEASE-newActual",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-newActual",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-newActual",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-newActual",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-newActual",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-newActual"
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-newActual",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-newActual",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-newActual",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-newActual",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-newActual",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-newActual",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-newActual",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-newActual-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-newActual-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-newActual-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-newActual-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-newActual-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-newActual-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-newActual-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-newActual-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-newActual-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-newActual-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-newActual-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-newActual-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-newActual",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-newActual",
        "assignmentId": "DRILL-ASSIGNMENT-newActual",
        "baseReleaseId": "DRILL-OLD-RELEASE-newActual",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-newActual",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-newActual",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-newActual",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-newActual",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "8cf6f668922c330b49c19087c2568682ead331862e697e5c28e221e5d9e88b4d",
    "dependencyDigest": "9afd0bf7ca5ab01d2d184dff00bb59f25b94484b104037afa036a812f396d59f"
  },
  "closeAll": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-closeAll",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-closeAll",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "关闭全部原可处理30支",
      "payload": {
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-closeAll",
        "actionDigest": "1d4ae73109f870ae10f0772b9bb7fcf2ce8c4f05be94b431a32fd56e062b33c8",
        "assignments": [
          {
            "assignment": {
              "id": "DRILL-ASSIGNMENT-closeAll",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "30",
              "uomId": "DRILL-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-closeAll",
        "digest": "1d4ae73109f870ae10f0772b9bb7fcf2ce8c4f05be94b431a32fd56e062b33c8",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-closeAll",
          "inputSnapshotId": "DRILL-ACTION-INPUT-closeAll",
          "purpose": "close",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-closeAll",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-closeAll",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-closeAll",
            "assignmentId": "DRILL-ASSIGNMENT-closeAll",
            "baseReleaseId": "DRILL-OLD-RELEASE-closeAll",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-closeAll",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-closeAll-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeAll-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeAll-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeAll-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeAll-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeAll-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeAll-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeAll-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeAll-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeAll-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeAll-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeAll-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-closeAll",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-closeAll",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-closeAll",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-closeAll"
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-closeAll",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-closeAll",
        "inputSnapshotId": "DRILL-ACTION-INPUT-closeAll",
        "releaseId": "DRILL-OLD-RELEASE-closeAll",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-closeAll",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-closeAll",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-closeAll",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-closeAll",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-closeAll"
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-closeAll",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-closeAll",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-closeAll",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-closeAll",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-closeAll",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-closeAll",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-closeAll",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-closeAll-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeAll-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeAll-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeAll-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeAll-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeAll-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeAll-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeAll-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeAll-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeAll-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeAll-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeAll-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-closeAll",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-closeAll",
        "assignmentId": "DRILL-ASSIGNMENT-closeAll",
        "baseReleaseId": "DRILL-OLD-RELEASE-closeAll",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-closeAll",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-closeAll",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-closeAll",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-closeAll",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "8963d09b70e72848e00de301885ed6a5e95903f871865d4a8e4e024df331b49b",
    "dependencyDigest": "5ba13339563e319aaeaf8f985e10935ffb58e773b2d403153570455c9a601a13"
  },
  "closeNoMaterial": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-closeNoMaterial",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-closeNoMaterial",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "有据无材料预约副作用",
      "payload": {
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-closeNoMaterial",
        "actionDigest": "422a5728e38e4b5021cc54bfcfd3ee55b8083a6c1d25762240354e0aca61e47e",
        "assignments": [
          {
            "assignment": {
              "id": "DRILL-ASSIGNMENT-closeNoMaterial",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "10",
              "uomId": "DRILL-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-closeNoMaterial",
        "digest": "422a5728e38e4b5021cc54bfcfd3ee55b8083a6c1d25762240354e0aca61e47e",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-closeNoMaterial",
          "inputSnapshotId": "DRILL-ACTION-INPUT-closeNoMaterial",
          "purpose": "close",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-closeNoMaterial",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-closeNoMaterial",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-closeNoMaterial",
            "assignmentId": "DRILL-ASSIGNMENT-closeNoMaterial",
            "baseReleaseId": "DRILL-OLD-RELEASE-closeNoMaterial",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-closeNoMaterial",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-closeNoMaterial-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeNoMaterial-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeNoMaterial-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeNoMaterial-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeNoMaterial-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeNoMaterial-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeNoMaterial-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeNoMaterial-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeNoMaterial-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeNoMaterial-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeNoMaterial-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeNoMaterial-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-closeNoMaterial",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": null,
          "material": null
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-closeNoMaterial",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-closeNoMaterial",
        "inputSnapshotId": "DRILL-ACTION-INPUT-closeNoMaterial",
        "releaseId": "DRILL-OLD-RELEASE-closeNoMaterial",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-closeNoMaterial",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-closeNoMaterial",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": null,
        "material": null,
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-closeNoMaterial",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-closeNoMaterial",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-closeNoMaterial",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-closeNoMaterial",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-closeNoMaterial",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-closeNoMaterial",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-closeNoMaterial",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-closeNoMaterial-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeNoMaterial-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeNoMaterial-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeNoMaterial-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeNoMaterial-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeNoMaterial-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeNoMaterial-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeNoMaterial-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeNoMaterial-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeNoMaterial-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeNoMaterial-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeNoMaterial-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": {
          "revisionId": "DRILL-NO-MATERIAL-EFFECT-closeNoMaterial",
          "schemaRevisionId": "DRILL-ARCHIVE-SCHEMA",
          "sha256": "cdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcdcd"
        }
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-closeNoMaterial",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-closeNoMaterial",
        "assignmentId": "DRILL-ASSIGNMENT-closeNoMaterial",
        "baseReleaseId": "DRILL-OLD-RELEASE-closeNoMaterial",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-closeNoMaterial",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-closeNoMaterial",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-closeNoMaterial",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-closeNoMaterial",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "1073447ca69a1cecc432e66b19cbb133e7df6295b1e393430919cee8fdd94e1e",
    "dependencyDigest": "fc92d8080f4ee1bcb399da22ac055a2472fe3526d411fe10a0f00a46df71a7ac"
  },
  "closeFormerEmployee": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-closeFormerEmployee",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-closeFormerEmployee",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "旧人员停用不抹可关闭余量",
      "payload": {
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-closeFormerEmployee",
        "actionDigest": "4fd1e32a4e3df369fb4b900d1be0dd0b104ecae99bf8852ec3a8c99fd7fbe169",
        "assignments": [
          {
            "assignment": {
              "id": "DRILL-ASSIGNMENT-closeFormerEmployee",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "10",
              "uomId": "DRILL-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-closeFormerEmployee",
        "digest": "4fd1e32a4e3df369fb4b900d1be0dd0b104ecae99bf8852ec3a8c99fd7fbe169",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-closeFormerEmployee",
          "inputSnapshotId": "DRILL-ACTION-INPUT-closeFormerEmployee",
          "purpose": "close",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-closeFormerEmployee",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "inactive"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-closeFormerEmployee",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-closeFormerEmployee",
            "assignmentId": "DRILL-ASSIGNMENT-closeFormerEmployee",
            "baseReleaseId": "DRILL-OLD-RELEASE-closeFormerEmployee",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-closeFormerEmployee",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-closeFormerEmployee-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeFormerEmployee-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeFormerEmployee-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeFormerEmployee-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeFormerEmployee-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeFormerEmployee-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeFormerEmployee-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeFormerEmployee-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeFormerEmployee-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeFormerEmployee-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeFormerEmployee-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-closeFormerEmployee-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-closeFormerEmployee",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-closeFormerEmployee",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-closeFormerEmployee",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-closeFormerEmployee"
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-closeFormerEmployee",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-closeFormerEmployee",
        "inputSnapshotId": "DRILL-ACTION-INPUT-closeFormerEmployee",
        "releaseId": "DRILL-OLD-RELEASE-closeFormerEmployee",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-closeFormerEmployee",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-closeFormerEmployee",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-closeFormerEmployee",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-closeFormerEmployee",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-closeFormerEmployee"
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-closeFormerEmployee",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-closeFormerEmployee",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-closeFormerEmployee",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-closeFormerEmployee",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-closeFormerEmployee",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-closeFormerEmployee",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-closeFormerEmployee",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-closeFormerEmployee-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeFormerEmployee-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeFormerEmployee-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeFormerEmployee-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeFormerEmployee-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeFormerEmployee-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeFormerEmployee-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeFormerEmployee-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeFormerEmployee-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeFormerEmployee-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeFormerEmployee-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-closeFormerEmployee-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-closeFormerEmployee",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-closeFormerEmployee",
        "assignmentId": "DRILL-ASSIGNMENT-closeFormerEmployee",
        "baseReleaseId": "DRILL-OLD-RELEASE-closeFormerEmployee",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-closeFormerEmployee",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-closeFormerEmployee",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-closeFormerEmployee",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-closeFormerEmployee",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "b3218d4c47618a7d34952b3059673dfc068a998dee90f5a4c3525a965c8efec5",
    "dependencyDigest": "bbf4a87181351debb085f1681653af355c7c3a75658100af9cd8876f09b24476"
  },
  "reopen": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-reopen",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-reopen",
    "intent": {
      "command": "schedule.reopen",
      "businessDate": "2026-10-26",
      "reason": "原关闭恢复5支为新意图",
      "payload": {
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-reopen",
        "actionDigest": "7cae41daf196143ad06e5fafa4160fbb8b3a5cfb7f1b493277092d3c080f71a2",
        "items": [
          {
            "closureItemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopen",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-reopen",
              "expectedVersion": "4"
            },
            "quantity": {
              "value": "5",
              "uomId": "DRILL-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-reopen",
        "digest": "7cae41daf196143ad06e5fafa4160fbb8b3a5cfb7f1b493277092d3c080f71a2",
        "purpose": "reopen",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-reopen",
          "inputSnapshotId": "DRILL-ACTION-INPUT-reopen",
          "purpose": "reopen",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-reopen",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-reopen",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopen",
            "assignmentId": "DRILL-ASSIGNMENT-reopen",
            "baseReleaseId": "DRILL-OLD-RELEASE-reopen",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-reopen",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-reopen-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopen-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopen-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopen-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopen-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopen-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopen-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopen-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopen-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopen-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopen-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopen-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-reopen",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-reopen",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-reopen",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-reopen"
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-reopen",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-reopen",
        "inputSnapshotId": "DRILL-ACTION-INPUT-reopen",
        "releaseId": "DRILL-OLD-RELEASE-reopen",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-reopen",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-reopen",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-reopen",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-reopen",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-reopen"
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-reopen",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-reopen",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-reopen",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-reopen",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-reopen",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-reopen",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-reopen",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-reopen-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopen-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopen-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopen-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopen-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopen-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopen-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopen-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopen-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopen-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopen-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopen-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-reopen",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopen",
        "assignmentId": "DRILL-ASSIGNMENT-reopen",
        "baseReleaseId": "DRILL-OLD-RELEASE-reopen",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-reopen",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-reopen",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-reopen",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-reopen",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "506b39f564af4f2717ed1216149a153215da50ad37b9b6fbae2435baf68ef35a",
    "dependencyDigest": "3bd4958edba9fc3a4e3621512a77f9dcfecf4c63e1d0077c5d2e60c1d7cb0746"
  },
  "reopenSplit": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-reopenSplit",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-reopenSplit",
    "intent": {
      "command": "schedule.reopen",
      "businessDate": "2026-10-26",
      "reason": "同原关闭3＋2合并恢复",
      "payload": {
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-reopenSplit",
        "actionDigest": "41f7f3b121a4f6f6673cde788d0103507c8b4cb6340dff592a6889442ab332f5",
        "items": [
          {
            "closureItemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopenSplit",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-reopenSplit",
              "expectedVersion": "4"
            },
            "quantity": {
              "value": "3",
              "uomId": "DRILL-UOM-PIECE"
            }
          },
          {
            "closureItemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopenSplit",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-reopenSplit",
              "expectedVersion": "4"
            },
            "quantity": {
              "value": "2",
              "uomId": "DRILL-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-reopenSplit",
        "digest": "41f7f3b121a4f6f6673cde788d0103507c8b4cb6340dff592a6889442ab332f5",
        "purpose": "reopen",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-reopenSplit",
          "inputSnapshotId": "DRILL-ACTION-INPUT-reopenSplit",
          "purpose": "reopen",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-reopenSplit",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-reopenSplit",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopenSplit",
            "assignmentId": "DRILL-ASSIGNMENT-reopenSplit",
            "baseReleaseId": "DRILL-OLD-RELEASE-reopenSplit",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-reopenSplit",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-reopenSplit-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenSplit-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenSplit-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenSplit-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenSplit-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenSplit-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenSplit-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenSplit-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenSplit-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenSplit-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenSplit-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenSplit-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-reopenSplit",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-reopenSplit",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-reopenSplit",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-reopenSplit"
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-reopenSplit",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-reopenSplit",
        "inputSnapshotId": "DRILL-ACTION-INPUT-reopenSplit",
        "releaseId": "DRILL-OLD-RELEASE-reopenSplit",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-reopenSplit",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-reopenSplit",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-reopenSplit",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-reopenSplit",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-reopenSplit"
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-reopenSplit",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-reopenSplit",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-reopenSplit",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-reopenSplit",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-reopenSplit",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-reopenSplit",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-reopenSplit",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-reopenSplit-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenSplit-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenSplit-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenSplit-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenSplit-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenSplit-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenSplit-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenSplit-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenSplit-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenSplit-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenSplit-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenSplit-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-reopenSplit",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopenSplit",
        "assignmentId": "DRILL-ASSIGNMENT-reopenSplit",
        "baseReleaseId": "DRILL-OLD-RELEASE-reopenSplit",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-reopenSplit",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-reopenSplit",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-reopenSplit",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-reopenSplit",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "2f02c1f90c748a3330f357001c76a805e92e76eae04baea11770065e03dd7d84",
    "dependencyDigest": "406147009528b5fb6da59aef0cdda095d7544bc3a00bf6c656e9bf749375012a"
  },
  "reopenStale": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-reopenStale",
    "status": "approved",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-reopenStale",
    "intent": {
      "command": "schedule.reopen",
      "businessDate": "2026-10-26",
      "reason": "原关闭容量版本已变化",
      "payload": {
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-reopenStale",
        "actionDigest": "e1ade6345f9f5d8d84f70e14d6a8e794bf421f2c1fca68abc7e415d8f433fdff",
        "items": [
          {
            "closureItemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopenStale",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-reopenStale",
              "expectedVersion": "4"
            },
            "quantity": {
              "value": "5",
              "uomId": "DRILL-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-reopenStale",
        "digest": "e1ade6345f9f5d8d84f70e14d6a8e794bf421f2c1fca68abc7e415d8f433fdff",
        "purpose": "reopen",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-reopenStale",
          "inputSnapshotId": "DRILL-ACTION-INPUT-reopenStale",
          "purpose": "reopen",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-reopenStale",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-reopenStale",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopenStale",
            "assignmentId": "DRILL-ASSIGNMENT-reopenStale",
            "baseReleaseId": "DRILL-OLD-RELEASE-reopenStale",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-reopenStale",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-reopenStale-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenStale-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenStale-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenStale-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenStale-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenStale-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenStale-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenStale-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenStale-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenStale-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenStale-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-reopenStale-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-reopenStale",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-reopenStale",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-reopenStale",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-reopenStale"
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-reopenStale",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-reopenStale",
        "inputSnapshotId": "DRILL-ACTION-INPUT-reopenStale",
        "releaseId": "DRILL-OLD-RELEASE-reopenStale",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-reopenStale",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-reopenStale",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-reopenStale",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-reopenStale",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-reopenStale"
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-reopenStale",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-reopenStale",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-reopenStale",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-reopenStale",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-reopenStale",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-reopenStale",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-reopenStale",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-reopenStale-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenStale-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenStale-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenStale-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenStale-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenStale-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenStale-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenStale-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenStale-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenStale-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenStale-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-reopenStale-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-reopenStale",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-reopenStale",
        "assignmentId": "DRILL-ASSIGNMENT-reopenStale",
        "baseReleaseId": "DRILL-OLD-RELEASE-reopenStale",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-reopenStale",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-reopenStale",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-reopenStale",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-reopenStale",
            "quantity": "3"
          }
        ]
      }
    },
    "intentDigest": "5125bb77f32b0ff71d329175d0ef6c6b7e06abab33f78319a37aaf1c81d2f02d",
    "dependencyDigest": "1792c68896ef4879bfc617e975b5f9b2767bfcd4ab07ade94634792654654f07"
  },
  "revoked": {
    "id": "DRILL-REMAINDER-INDEPENDENT-APPROVAL-revoked",
    "status": "revoked",
    "approvedAt": "2026-10-26T02:50:00.000000Z",
    "reviewer": "陆正 · 独立复核人",
    "reviewReportId": "DRILL-INDEPENDENT-REVIEW-revoked",
    "intent": {
      "command": "schedule.closeRemaining",
      "businessDate": "2026-10-26",
      "reason": "独立批准已撤销",
      "payload": {
        "actionSnapshotId": "DRILL-ACTION-SNAPSHOT-revoked",
        "actionDigest": "f9dedd1da34601f2d20e15f673887daf425fcc6bd965d547e06a53a67688f9f3",
        "assignments": [
          {
            "assignment": {
              "id": "DRILL-ASSIGNMENT-revoked",
              "expectedVersion": "8"
            },
            "quantity": {
              "value": "10",
              "uomId": "DRILL-UOM-PIECE"
            }
          }
        ],
        "policyRevisionId": "DRILL-REMAINDER-POLICY-R6"
      }
    },
    "dependency": {
      "actionSnapshot": {
        "id": "DRILL-ACTION-SNAPSHOT-revoked",
        "digest": "f9dedd1da34601f2d20e15f673887daf425fcc6bd965d547e06a53a67688f9f3",
        "purpose": "close",
        "capturedAt": "2026-10-26T02:40:00.000000Z",
        "expiresAt": "2026-10-26T04:00:00.000000Z",
        "state": "ready",
        "capture": {
          "baseReleaseId": "DRILL-OLD-RELEASE-revoked",
          "inputSnapshotId": "DRILL-ACTION-INPUT-revoked",
          "purpose": "close",
          "assignment": {
            "id": "DRILL-ASSIGNMENT-revoked",
            "version": "8",
            "workOperationId": "DRILL-WORK-CG60",
            "label": "CG-60挤压工序 · 原派工",
            "uom": "DRILL-UOM-PIECE",
            "plan": "100",
            "fulfilled": "40",
            "closed": "20",
            "transferred": "10",
            "balanceVersion": "12",
            "phase": "正在执行，未发生余量可分离",
            "employeeStatus": "active"
          },
          "closure": {
            "id": "DRILL-ORIGINAL-CLOSURE-revoked",
            "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-revoked",
            "assignmentId": "DRILL-ASSIGNMENT-revoked",
            "baseReleaseId": "DRILL-OLD-RELEASE-revoked",
            "closedQuantity": "20",
            "reopenedQuantity": "5",
            "uom": "DRILL-UOM-PIECE",
            "capacity": {
              "id": "DRILL-CLOSURE-CAPACITY-revoked",
              "version": "4"
            }
          },
          "sourceRecords": [
            {
              "id": "DRILL-SOURCE-revoked-0",
              "label": "原发布",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-revoked-1",
              "label": "作业",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-revoked-2",
              "label": "完成归属",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-revoked-3",
              "label": "原关闭",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-revoked-4",
              "label": "原移出",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-revoked-5",
              "label": "现场占用",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-revoked-6",
              "label": "未来预约",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-revoked-7",
              "label": "材料预留",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-revoked-8",
              "label": "已领与在外",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-revoked-9",
              "label": "政策",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-revoked-10",
              "label": "当前权限",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            },
            {
              "id": "DRILL-SOURCE-revoked-11",
              "label": "期间",
              "observedAt": "2026-10-26T02:30:00.000000Z"
            }
          ],
          "oldActualHold": {
            "id": "DRILL-ACTUAL-HOLD-revoked",
            "state": "active",
            "resource": "挤压机一号",
            "scope": "原实际执行，未清机"
          },
          "booking": {
            "id": "DRILL-FUTURE-BOOKING-revoked",
            "state": "active",
            "interval": "10月27日08:00—12:00",
            "dispositionState": "not_applied"
          },
          "material": {
            "reservationId": "DRILL-RESERVATION-revoked",
            "version": "9",
            "reserved": "50",
            "fulfilled": "20",
            "issuedActual": "20",
            "stockQuantity": "100",
            "uom": "公斤",
            "unfulfilledRelease": "5",
            "attributionComplete": true,
            "stockActualUnchanged": true,
            "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-revoked"
          }
        }
      },
      "assignment": {
        "id": "DRILL-ASSIGNMENT-revoked",
        "version": "8",
        "workOperationId": "DRILL-WORK-CG60",
        "label": "CG-60挤压工序 · 原派工",
        "uom": "DRILL-UOM-PIECE",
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
        "version": "DRILL-CURRENT-SOURCE-revoked",
        "inputSnapshotId": "DRILL-ACTION-INPUT-revoked",
        "releaseId": "DRILL-OLD-RELEASE-revoked",
        "releasedRevision": {
          "id": "DRILL-OLD-SCHEDULE-REV-revoked",
          "expectedVersion": "7"
        },
        "policyId": "DRILL-REMAINDER-POLICY-R6",
        "observedAt": "2026-10-26T02:30:00.000000Z",
        "customerEligibility": "eligible",
        "resourceState": "known_available",
        "newEmployeeEligible": true,
        "currentNewActual": null,
        "oldActualHold": {
          "id": "DRILL-ACTUAL-HOLD-revoked",
          "state": "active",
          "resource": "挤压机一号",
          "scope": "原实际执行，未清机"
        },
        "booking": {
          "id": "DRILL-FUTURE-BOOKING-revoked",
          "state": "active",
          "interval": "10月27日08:00—12:00",
          "dispositionState": "not_applied"
        },
        "material": {
          "reservationId": "DRILL-RESERVATION-revoked",
          "version": "9",
          "reserved": "50",
          "fulfilled": "20",
          "issuedActual": "20",
          "stockQuantity": "100",
          "uom": "公斤",
          "unfulfilledRelease": "5",
          "attributionComplete": true,
          "stockActualUnchanged": true,
          "retainedResponsibilityReceipt": "DRILL-RETAINED-MATERIAL-DUTY-revoked"
        },
        "candidate": {
          "revision": {
            "id": "DRILL-CANDIDATE-REV-revoked",
            "expectedVersion": "3"
          },
          "simulationId": "DRILL-SIMULATION-revoked",
          "inputSnapshotId": "DRILL-NEW-SIM-INPUT-revoked",
          "inputDigest": "efefefefefefefefefefefefefefefefefefefefefefefefefefefefefefefef",
          "state": "feasible",
          "assignments": [
            {
              "id": "DRILL-CANDIDATE-A-revoked",
              "label": "新机台二号 · 十二支",
              "quantity": "12",
              "resource": "挤压机二号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T02:00:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            },
            {
              "id": "DRILL-CANDIDATE-B-revoked",
              "label": "新机台三号 · 八支",
              "quantity": "8",
              "resource": "挤压机三号",
              "startsAt": "2026-10-27T00:00:00.000000Z",
              "endsAt": "2026-10-27T01:30:00.000000Z",
              "workOperationId": "DRILL-WORK-CG60",
              "uom": "DRILL-UOM-PIECE"
            }
          ],
          "condition": null
        },
        "oldCompletionSource": {
          "reportId": "DRILL-COMPLETION-REPORT-revoked",
          "allocationId": "DRILL-COMPLETION-ALLOCATION-revoked",
          "canonicalMainQuantity": "40",
          "uomId": "DRILL-UOM-PIECE"
        },
        "sources": [
          {
            "id": "DRILL-SOURCE-revoked-0",
            "label": "原发布",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-revoked-1",
            "label": "作业",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-revoked-2",
            "label": "完成归属",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-revoked-3",
            "label": "原关闭",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-revoked-4",
            "label": "原移出",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-revoked-5",
            "label": "现场占用",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-revoked-6",
            "label": "未来预约",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-revoked-7",
            "label": "材料预留",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-revoked-8",
            "label": "已领与在外",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-revoked-9",
            "label": "政策",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-revoked-10",
            "label": "当前权限",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          },
          {
            "id": "DRILL-SOURCE-revoked-11",
            "label": "期间",
            "observedAt": "2026-10-26T02:30:00.000000Z"
          }
        ],
        "noMaterialEvidence": null
      },
      "closure": {
        "id": "DRILL-ORIGINAL-CLOSURE-revoked",
        "itemId": "DRILL-ORIGINAL-CLOSURE-ITEM-revoked",
        "assignmentId": "DRILL-ASSIGNMENT-revoked",
        "baseReleaseId": "DRILL-OLD-RELEASE-revoked",
        "closedQuantity": "20",
        "reopenedQuantity": "5",
        "uom": "DRILL-UOM-PIECE",
        "capacity": {
          "id": "DRILL-CLOSURE-CAPACITY-revoked",
          "version": "4"
        }
      },
      "originalReopenIntent": {
        "id": "DRILL-PRIOR-REOPEN-LINE-revoked",
        "quantity": "5",
        "used": "3",
        "uom": "DRILL-UOM-PIECE",
        "consumptions": [
          {
            "id": "DRILL-REOPEN-CONSUMPTION-revoked",
            "newReleaseItemId": "DRILL-PRIOR-NEW-ITEM-revoked",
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
