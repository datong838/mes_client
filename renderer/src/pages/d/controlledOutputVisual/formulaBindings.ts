// @ts-nocheck — 视觉稿移植（九十一节）
import {canonical} from './approvalBindings';
function freeze(v){if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v);}return v;}
const registry=freeze({
  "review1": {
    "identity": {
      "command": "formula.approveDraft",
      "av": "AV460-b11810d16e29ee7108fa",
      "unit": "UNIT515-82531f1fb9ce6abeb202dfb5",
      "caller": "interactive_subtask"
    },
    "formula": {
      "id": "FORMULA-REVIEW",
      "code": "FORMULA-CODE-REVIEW",
      "version": "3",
      "status": "draft",
      "controlId": "CONTROL-REVIEW",
      "controlVersion": "8",
      "phase": "submitted",
      "content": {
        "schemaVersion": "formula.content.3",
        "languageContractCode": "mes.formula.2",
        "expression": "quantity * factor",
        "inputBindings": {
          "schemaVersion": "mes.formula.inputs.3",
          "symbols": [
            {
              "inputCode": "quantity",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 1,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": [
                  {
                    "uomId": "UOM-KG",
                    "exponent": 1
                  }
                ]
              },
              "sourceKind": "COMMAND_QUANTITY",
              "selector": {
                "mappingCode": "OPS_REGISTERED_QUANTITY",
                "commandRevisionId": "OPS-COMMAND-REVISION",
                "requestSchemaRevisionId": "OPS-REQUEST-SCHEMA",
                "jsonPointer": "/payload/quantity"
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            },
            {
              "inputCode": "factor",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 0,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": []
              },
              "sourceKind": "APPROVED_CONSTANT",
              "selector": {
                "literal": {
                  "type": {
                    "kind": "numeric",
                    "dimensions": {
                      "length": 0,
                      "mass": 0,
                      "time": 0,
                      "count": 0,
                      "temperature": 0,
                      "current": 0,
                      "amount": 0,
                      "luminosity": 0
                    },
                    "unitTokens": []
                  },
                  "value": "3"
                }
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            }
          ],
          "conversionBindings": [],
          "consumerMappingCodes": [
            "OPS_REGISTERED_QUANTITY"
          ]
        },
        "output": {
          "kind": "quantity",
          "uomId": "UOM-KG",
          "expectedType": {
            "kind": "numeric",
            "dimensions": {
              "length": 0,
              "mass": 1,
              "time": 0,
              "count": 0,
              "temperature": 0,
              "current": 0,
              "amount": 0,
              "luminosity": 0
            },
            "unitTokens": [
              {
                "uomId": "UOM-KG",
                "exponent": 1
              }
            ]
          },
          "allowedDomain": {
            "kind": "numeric",
            "minimum": "0",
            "maximum": null,
            "minimumInclusive": true,
            "maximumInclusive": true
          }
        }
      },
      "contentDigest": "02a064a951b1fad340021a8c1f47dce04b836812b19a4ef3088e0361d40e79cd",
      "profile": "GOVERNANCE-FIXED-OPS-1",
      "author": "editor",
      "program": {
        "id": "PROGRAM-REVIEW",
        "programDigest": "9999999999999999999999999999999999999999999999999999999999999999"
      },
      "compile": "COMPILE-REVIEW",
      "simulation": "SIMULATION-REVIEW",
      "approvedInputDigest": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "submission": "SUBMISSION-REVIEW",
      "approvalInstance": {
        "id": "APPROVAL-REVIEW",
        "version": "1",
        "state": "pending"
      },
      "steps": {
        "reviewer1": {
          "id": "STEP1-REVIEW",
          "version": "1",
          "status": "pending",
          "assigned": "reviewer1"
        },
        "reviewer2": {
          "id": "STEP2-REVIEW",
          "version": "1",
          "status": "pending",
          "assigned": "reviewer2"
        }
      },
      "binding": null,
      "schedule": null
    },
    "actor": "reviewer1",
    "stepId": "STEP1-REVIEW",
    "evidence": [
      "REVIEW-EVIDENCE-1"
    ]
  },
  "review2": {
    "identity": {
      "command": "formula.approveDraft",
      "av": "AV460-b11810d16e29ee7108fa",
      "unit": "UNIT515-82531f1fb9ce6abeb202dfb5",
      "caller": "interactive_subtask"
    },
    "formula": {
      "id": "FORMULA-REVIEW",
      "code": "FORMULA-CODE-REVIEW",
      "version": "3",
      "status": "draft",
      "controlId": "CONTROL-REVIEW",
      "controlVersion": "9",
      "phase": "submitted",
      "content": {
        "schemaVersion": "formula.content.3",
        "languageContractCode": "mes.formula.2",
        "expression": "quantity * factor",
        "inputBindings": {
          "schemaVersion": "mes.formula.inputs.3",
          "symbols": [
            {
              "inputCode": "quantity",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 1,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": [
                  {
                    "uomId": "UOM-KG",
                    "exponent": 1
                  }
                ]
              },
              "sourceKind": "COMMAND_QUANTITY",
              "selector": {
                "mappingCode": "OPS_REGISTERED_QUANTITY",
                "commandRevisionId": "OPS-COMMAND-REVISION",
                "requestSchemaRevisionId": "OPS-REQUEST-SCHEMA",
                "jsonPointer": "/payload/quantity"
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            },
            {
              "inputCode": "factor",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 0,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": []
              },
              "sourceKind": "APPROVED_CONSTANT",
              "selector": {
                "literal": {
                  "type": {
                    "kind": "numeric",
                    "dimensions": {
                      "length": 0,
                      "mass": 0,
                      "time": 0,
                      "count": 0,
                      "temperature": 0,
                      "current": 0,
                      "amount": 0,
                      "luminosity": 0
                    },
                    "unitTokens": []
                  },
                  "value": "3"
                }
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            }
          ],
          "conversionBindings": [],
          "consumerMappingCodes": [
            "OPS_REGISTERED_QUANTITY"
          ]
        },
        "output": {
          "kind": "quantity",
          "uomId": "UOM-KG",
          "expectedType": {
            "kind": "numeric",
            "dimensions": {
              "length": 0,
              "mass": 1,
              "time": 0,
              "count": 0,
              "temperature": 0,
              "current": 0,
              "amount": 0,
              "luminosity": 0
            },
            "unitTokens": [
              {
                "uomId": "UOM-KG",
                "exponent": 1
              }
            ]
          },
          "allowedDomain": {
            "kind": "numeric",
            "minimum": "0",
            "maximum": null,
            "minimumInclusive": true,
            "maximumInclusive": true
          }
        }
      },
      "contentDigest": "02a064a951b1fad340021a8c1f47dce04b836812b19a4ef3088e0361d40e79cd",
      "profile": "GOVERNANCE-FIXED-OPS-1",
      "author": "editor",
      "program": {
        "id": "PROGRAM-REVIEW",
        "programDigest": "9999999999999999999999999999999999999999999999999999999999999999"
      },
      "compile": "COMPILE-REVIEW",
      "simulation": "SIMULATION-REVIEW",
      "approvedInputDigest": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "submission": "SUBMISSION-REVIEW",
      "approvalInstance": {
        "id": "APPROVAL-REVIEW",
        "version": "2",
        "state": "pending"
      },
      "steps": {
        "reviewer1": {
          "id": "STEP1-REVIEW",
          "version": "2",
          "status": "approved",
          "assigned": "reviewer1"
        },
        "reviewer2": {
          "id": "STEP2-REVIEW",
          "version": "1",
          "status": "pending",
          "assigned": "reviewer2"
        }
      },
      "binding": null,
      "schedule": null
    },
    "actor": "reviewer2",
    "stepId": "STEP2-REVIEW",
    "evidence": [
      "REVIEW-EVIDENCE-2"
    ]
  },
  "publishApproved": {
    "identity": {
      "command": "formula.publishApproved",
      "av": "AV460-66fd6ae0362c761f99e2",
      "unit": "UNIT515-00abcf75f91f0ce272f9acb5",
      "caller": "interactive_subtask"
    },
    "formula": {
      "id": "FORMULA-APPROVED",
      "code": "FORMULA-CODE-APPROVED",
      "version": "3",
      "status": "draft",
      "controlId": "CONTROL-APPROVED",
      "controlVersion": "10",
      "phase": "approved",
      "content": {
        "schemaVersion": "formula.content.3",
        "languageContractCode": "mes.formula.2",
        "expression": "quantity * factor",
        "inputBindings": {
          "schemaVersion": "mes.formula.inputs.3",
          "symbols": [
            {
              "inputCode": "quantity",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 1,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": [
                  {
                    "uomId": "UOM-KG",
                    "exponent": 1
                  }
                ]
              },
              "sourceKind": "COMMAND_QUANTITY",
              "selector": {
                "mappingCode": "OPS_REGISTERED_QUANTITY",
                "commandRevisionId": "OPS-COMMAND-REVISION",
                "requestSchemaRevisionId": "OPS-REQUEST-SCHEMA",
                "jsonPointer": "/payload/quantity"
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            },
            {
              "inputCode": "factor",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 0,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": []
              },
              "sourceKind": "APPROVED_CONSTANT",
              "selector": {
                "literal": {
                  "type": {
                    "kind": "numeric",
                    "dimensions": {
                      "length": 0,
                      "mass": 0,
                      "time": 0,
                      "count": 0,
                      "temperature": 0,
                      "current": 0,
                      "amount": 0,
                      "luminosity": 0
                    },
                    "unitTokens": []
                  },
                  "value": "3"
                }
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            }
          ],
          "conversionBindings": [],
          "consumerMappingCodes": [
            "OPS_REGISTERED_QUANTITY"
          ]
        },
        "output": {
          "kind": "quantity",
          "uomId": "UOM-KG",
          "expectedType": {
            "kind": "numeric",
            "dimensions": {
              "length": 0,
              "mass": 1,
              "time": 0,
              "count": 0,
              "temperature": 0,
              "current": 0,
              "amount": 0,
              "luminosity": 0
            },
            "unitTokens": [
              {
                "uomId": "UOM-KG",
                "exponent": 1
              }
            ]
          },
          "allowedDomain": {
            "kind": "numeric",
            "minimum": "0",
            "maximum": null,
            "minimumInclusive": true,
            "maximumInclusive": true
          }
        }
      },
      "contentDigest": "02a064a951b1fad340021a8c1f47dce04b836812b19a4ef3088e0361d40e79cd",
      "profile": "GOVERNANCE-FIXED-OPS-1",
      "author": "editor",
      "program": {
        "id": "PROGRAM-APPROVED",
        "programDigest": "9999999999999999999999999999999999999999999999999999999999999999"
      },
      "compile": "COMPILE-APPROVED",
      "simulation": "SIMULATION-APPROVED",
      "approvedInputDigest": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "submission": "SUBMISSION-APPROVED",
      "approvalInstance": {
        "id": "APPROVAL-APPROVED",
        "version": "3",
        "state": "approved"
      },
      "steps": {
        "reviewer1": {
          "id": "STEP1-APPROVED",
          "version": "2",
          "status": "approved",
          "assigned": "reviewer1"
        },
        "reviewer2": {
          "id": "STEP2-APPROVED",
          "version": "2",
          "status": "approved",
          "assigned": "reviewer2"
        }
      },
      "binding": {
        "id": "BINDING-APPROVED",
        "version": "1",
        "state": "active",
        "from": "2026-10-26T08:00:00+08:00",
        "until": "2026-10-26T18:00:00+08:00"
      },
      "schedule": null
    },
    "approvalRef": "APPROVAL-APPROVED"
  },
  "publishReview": {
    "identity": {
      "command": "formula.publishApproved",
      "av": "AV460-66fd6ae0362c761f99e2",
      "unit": "UNIT515-00abcf75f91f0ce272f9acb5",
      "caller": "interactive_subtask"
    },
    "formula": {
      "id": "FORMULA-REVIEW",
      "code": "FORMULA-CODE-REVIEW",
      "version": "3",
      "status": "draft",
      "controlId": "CONTROL-REVIEW",
      "controlVersion": "10",
      "phase": "approved",
      "content": {
        "schemaVersion": "formula.content.3",
        "languageContractCode": "mes.formula.2",
        "expression": "quantity * factor",
        "inputBindings": {
          "schemaVersion": "mes.formula.inputs.3",
          "symbols": [
            {
              "inputCode": "quantity",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 1,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": [
                  {
                    "uomId": "UOM-KG",
                    "exponent": 1
                  }
                ]
              },
              "sourceKind": "COMMAND_QUANTITY",
              "selector": {
                "mappingCode": "OPS_REGISTERED_QUANTITY",
                "commandRevisionId": "OPS-COMMAND-REVISION",
                "requestSchemaRevisionId": "OPS-REQUEST-SCHEMA",
                "jsonPointer": "/payload/quantity"
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            },
            {
              "inputCode": "factor",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 0,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": []
              },
              "sourceKind": "APPROVED_CONSTANT",
              "selector": {
                "literal": {
                  "type": {
                    "kind": "numeric",
                    "dimensions": {
                      "length": 0,
                      "mass": 0,
                      "time": 0,
                      "count": 0,
                      "temperature": 0,
                      "current": 0,
                      "amount": 0,
                      "luminosity": 0
                    },
                    "unitTokens": []
                  },
                  "value": "3"
                }
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            }
          ],
          "conversionBindings": [],
          "consumerMappingCodes": [
            "OPS_REGISTERED_QUANTITY"
          ]
        },
        "output": {
          "kind": "quantity",
          "uomId": "UOM-KG",
          "expectedType": {
            "kind": "numeric",
            "dimensions": {
              "length": 0,
              "mass": 1,
              "time": 0,
              "count": 0,
              "temperature": 0,
              "current": 0,
              "amount": 0,
              "luminosity": 0
            },
            "unitTokens": [
              {
                "uomId": "UOM-KG",
                "exponent": 1
              }
            ]
          },
          "allowedDomain": {
            "kind": "numeric",
            "minimum": "0",
            "maximum": null,
            "minimumInclusive": true,
            "maximumInclusive": true
          }
        }
      },
      "contentDigest": "02a064a951b1fad340021a8c1f47dce04b836812b19a4ef3088e0361d40e79cd",
      "profile": "GOVERNANCE-FIXED-OPS-1",
      "author": "editor",
      "program": {
        "id": "PROGRAM-REVIEW",
        "programDigest": "9999999999999999999999999999999999999999999999999999999999999999"
      },
      "compile": "COMPILE-REVIEW",
      "simulation": "SIMULATION-REVIEW",
      "approvedInputDigest": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "submission": "SUBMISSION-REVIEW",
      "approvalInstance": {
        "id": "APPROVAL-REVIEW",
        "version": "3",
        "state": "approved"
      },
      "steps": {
        "reviewer1": {
          "id": "STEP1-REVIEW",
          "version": "2",
          "status": "approved",
          "assigned": "reviewer1"
        },
        "reviewer2": {
          "id": "STEP2-REVIEW",
          "version": "2",
          "status": "approved",
          "assigned": "reviewer2"
        }
      },
      "binding": {
        "id": "BINDING-REVIEW",
        "version": "1",
        "state": "active",
        "from": "2026-10-26T08:00:00+08:00",
        "until": "2026-10-26T18:00:00+08:00"
      },
      "schedule": null
    },
    "approvalRef": "APPROVAL-REVIEW"
  },
  "withdrawApproved": {
    "identity": {
      "command": "formula.withdrawSubmission",
      "av": "AV460-0748e5046c2cb9410683",
      "unit": "UNIT515-ecd5038bea61dbbb1c588257",
      "caller": "interactive_subtask"
    },
    "formula": {
      "id": "FORMULA-APPROVED",
      "code": "FORMULA-CODE-APPROVED",
      "version": "3",
      "status": "draft",
      "controlId": "CONTROL-APPROVED",
      "controlVersion": "10",
      "phase": "approved",
      "content": {
        "schemaVersion": "formula.content.3",
        "languageContractCode": "mes.formula.2",
        "expression": "quantity * factor",
        "inputBindings": {
          "schemaVersion": "mes.formula.inputs.3",
          "symbols": [
            {
              "inputCode": "quantity",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 1,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": [
                  {
                    "uomId": "UOM-KG",
                    "exponent": 1
                  }
                ]
              },
              "sourceKind": "COMMAND_QUANTITY",
              "selector": {
                "mappingCode": "OPS_REGISTERED_QUANTITY",
                "commandRevisionId": "OPS-COMMAND-REVISION",
                "requestSchemaRevisionId": "OPS-REQUEST-SCHEMA",
                "jsonPointer": "/payload/quantity"
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            },
            {
              "inputCode": "factor",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 0,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": []
              },
              "sourceKind": "APPROVED_CONSTANT",
              "selector": {
                "literal": {
                  "type": {
                    "kind": "numeric",
                    "dimensions": {
                      "length": 0,
                      "mass": 0,
                      "time": 0,
                      "count": 0,
                      "temperature": 0,
                      "current": 0,
                      "amount": 0,
                      "luminosity": 0
                    },
                    "unitTokens": []
                  },
                  "value": "3"
                }
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            }
          ],
          "conversionBindings": [],
          "consumerMappingCodes": [
            "OPS_REGISTERED_QUANTITY"
          ]
        },
        "output": {
          "kind": "quantity",
          "uomId": "UOM-KG",
          "expectedType": {
            "kind": "numeric",
            "dimensions": {
              "length": 0,
              "mass": 1,
              "time": 0,
              "count": 0,
              "temperature": 0,
              "current": 0,
              "amount": 0,
              "luminosity": 0
            },
            "unitTokens": [
              {
                "uomId": "UOM-KG",
                "exponent": 1
              }
            ]
          },
          "allowedDomain": {
            "kind": "numeric",
            "minimum": "0",
            "maximum": null,
            "minimumInclusive": true,
            "maximumInclusive": true
          }
        }
      },
      "contentDigest": "02a064a951b1fad340021a8c1f47dce04b836812b19a4ef3088e0361d40e79cd",
      "profile": "GOVERNANCE-FIXED-OPS-1",
      "author": "editor",
      "program": {
        "id": "PROGRAM-APPROVED",
        "programDigest": "9999999999999999999999999999999999999999999999999999999999999999"
      },
      "compile": "COMPILE-APPROVED",
      "simulation": "SIMULATION-APPROVED",
      "approvedInputDigest": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "submission": "SUBMISSION-APPROVED",
      "approvalInstance": {
        "id": "APPROVAL-APPROVED",
        "version": "3",
        "state": "approved"
      },
      "steps": {
        "reviewer1": {
          "id": "STEP1-APPROVED",
          "version": "2",
          "status": "approved",
          "assigned": "reviewer1"
        },
        "reviewer2": {
          "id": "STEP2-APPROVED",
          "version": "2",
          "status": "approved",
          "assigned": "reviewer2"
        }
      },
      "binding": {
        "id": "BINDING-APPROVED",
        "version": "1",
        "state": "active",
        "from": "2026-10-26T08:00:00+08:00",
        "until": "2026-10-26T18:00:00+08:00"
      },
      "schedule": null
    },
    "governingApproval": {
      "id": "GOVERNING-WITHDRAW-APPROVED",
      "version": "2",
      "scope": "WITHDRAW-APPROVED-ONLY",
      "from": "2026-10-26T08:00:00+08:00",
      "until": "2026-10-26T18:00:00+08:00"
    }
  },
  "retire": {
    "identity": {
      "command": "formula.retireFuture",
      "av": "AV460-d4b20ffd0983f6a927b2",
      "unit": "UNIT515-1d053ce59c8a6101c38b7ca2",
      "caller": "interactive_subtask"
    },
    "formula": {
      "id": "FORMULA-RELEASED",
      "code": "FORMULA-CODE-RELEASED",
      "version": "4",
      "status": "released",
      "controlId": "CONTROL-RELEASED",
      "controlVersion": "11",
      "phase": "released",
      "content": {
        "schemaVersion": "formula.content.3",
        "languageContractCode": "mes.formula.2",
        "expression": "quantity * factor",
        "inputBindings": {
          "schemaVersion": "mes.formula.inputs.3",
          "symbols": [
            {
              "inputCode": "quantity",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 1,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": [
                  {
                    "uomId": "UOM-KG",
                    "exponent": 1
                  }
                ]
              },
              "sourceKind": "COMMAND_QUANTITY",
              "selector": {
                "mappingCode": "OPS_REGISTERED_QUANTITY",
                "commandRevisionId": "OPS-COMMAND-REVISION",
                "requestSchemaRevisionId": "OPS-REQUEST-SCHEMA",
                "jsonPointer": "/payload/quantity"
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            },
            {
              "inputCode": "factor",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 0,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": []
              },
              "sourceKind": "APPROVED_CONSTANT",
              "selector": {
                "literal": {
                  "type": {
                    "kind": "numeric",
                    "dimensions": {
                      "length": 0,
                      "mass": 0,
                      "time": 0,
                      "count": 0,
                      "temperature": 0,
                      "current": 0,
                      "amount": 0,
                      "luminosity": 0
                    },
                    "unitTokens": []
                  },
                  "value": "3"
                }
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            }
          ],
          "conversionBindings": [],
          "consumerMappingCodes": [
            "OPS_REGISTERED_QUANTITY"
          ]
        },
        "output": {
          "kind": "quantity",
          "uomId": "UOM-KG",
          "expectedType": {
            "kind": "numeric",
            "dimensions": {
              "length": 0,
              "mass": 1,
              "time": 0,
              "count": 0,
              "temperature": 0,
              "current": 0,
              "amount": 0,
              "luminosity": 0
            },
            "unitTokens": [
              {
                "uomId": "UOM-KG",
                "exponent": 1
              }
            ]
          },
          "allowedDomain": {
            "kind": "numeric",
            "minimum": "0",
            "maximum": null,
            "minimumInclusive": true,
            "maximumInclusive": true
          }
        }
      },
      "contentDigest": "02a064a951b1fad340021a8c1f47dce04b836812b19a4ef3088e0361d40e79cd",
      "profile": "GOVERNANCE-FIXED-OPS-1",
      "author": "editor",
      "program": {
        "id": "PROGRAM-RELEASED",
        "programDigest": "9999999999999999999999999999999999999999999999999999999999999999"
      },
      "compile": "COMPILE-RELEASED",
      "simulation": "SIMULATION-RELEASED",
      "approvedInputDigest": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "submission": "SUBMISSION-RELEASED",
      "approvalInstance": {
        "id": "APPROVAL-RELEASED",
        "version": "1",
        "state": "pending"
      },
      "steps": {
        "reviewer1": {
          "id": "STEP1-RELEASED",
          "version": "1",
          "status": "pending",
          "assigned": "reviewer1"
        },
        "reviewer2": {
          "id": "STEP2-RELEASED",
          "version": "1",
          "status": "pending",
          "assigned": "reviewer2"
        }
      },
      "binding": null,
      "schedule": null
    },
    "retireAt": "2026-10-26T11:00:00+08:00",
    "impact": {
      "id": "IMPACT-RELEASED",
      "kind": "retirement_impact",
      "outcome": "passed",
      "retireAt": "2026-10-26T11:00:00+08:00",
      "plan": "RETIREMENT-PLAN-RELEASED",
      "completeness": "complete"
    },
    "governingApproval": {
      "id": "GOVERNING-RETIRE-RELEASED",
      "version": "2",
      "scope": "OPS-RETIRE-RELEASED",
      "report": "IMPACT-RELEASED",
      "from": "2026-10-26T08:00:00+08:00",
      "until": "2026-10-26T10:30:00+08:00"
    },
    "previousSchedule": null
  },
  "cancelRetire": {
    "identity": {
      "command": "formula.cancelRetirement",
      "av": "AV460-2b5fe8235488395aeed0",
      "unit": "UNIT515-a2b521bc50df5a33d91bd058",
      "caller": "interactive_subtask"
    },
    "formula": {
      "id": "FORMULA-SCHEDULED",
      "code": "FORMULA-CODE-SCHEDULED",
      "version": "4",
      "status": "released",
      "controlId": "CONTROL-SCHEDULED",
      "controlVersion": "12",
      "phase": "released",
      "content": {
        "schemaVersion": "formula.content.3",
        "languageContractCode": "mes.formula.2",
        "expression": "quantity * factor",
        "inputBindings": {
          "schemaVersion": "mes.formula.inputs.3",
          "symbols": [
            {
              "inputCode": "quantity",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 1,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": [
                  {
                    "uomId": "UOM-KG",
                    "exponent": 1
                  }
                ]
              },
              "sourceKind": "COMMAND_QUANTITY",
              "selector": {
                "mappingCode": "OPS_REGISTERED_QUANTITY",
                "commandRevisionId": "OPS-COMMAND-REVISION",
                "requestSchemaRevisionId": "OPS-REQUEST-SCHEMA",
                "jsonPointer": "/payload/quantity"
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            },
            {
              "inputCode": "factor",
              "type": {
                "kind": "numeric",
                "dimensions": {
                  "length": 0,
                  "mass": 0,
                  "time": 0,
                  "count": 0,
                  "temperature": 0,
                  "current": 0,
                  "amount": 0,
                  "luminosity": 0
                },
                "unitTokens": []
              },
              "sourceKind": "APPROVED_CONSTANT",
              "selector": {
                "literal": {
                  "type": {
                    "kind": "numeric",
                    "dimensions": {
                      "length": 0,
                      "mass": 0,
                      "time": 0,
                      "count": 0,
                      "temperature": 0,
                      "current": 0,
                      "amount": 0,
                      "luminosity": 0
                    },
                    "unitTokens": []
                  },
                  "value": "3"
                }
              },
              "allowedDomain": {
                "kind": "numeric",
                "minimum": "0",
                "maximum": null,
                "minimumInclusive": true,
                "maximumInclusive": true
              },
              "missingPolicy": "reject"
            }
          ],
          "conversionBindings": [],
          "consumerMappingCodes": [
            "OPS_REGISTERED_QUANTITY"
          ]
        },
        "output": {
          "kind": "quantity",
          "uomId": "UOM-KG",
          "expectedType": {
            "kind": "numeric",
            "dimensions": {
              "length": 0,
              "mass": 1,
              "time": 0,
              "count": 0,
              "temperature": 0,
              "current": 0,
              "amount": 0,
              "luminosity": 0
            },
            "unitTokens": [
              {
                "uomId": "UOM-KG",
                "exponent": 1
              }
            ]
          },
          "allowedDomain": {
            "kind": "numeric",
            "minimum": "0",
            "maximum": null,
            "minimumInclusive": true,
            "maximumInclusive": true
          }
        }
      },
      "contentDigest": "02a064a951b1fad340021a8c1f47dce04b836812b19a4ef3088e0361d40e79cd",
      "profile": "GOVERNANCE-FIXED-OPS-1",
      "author": "editor",
      "program": {
        "id": "PROGRAM-SCHEDULED",
        "programDigest": "9999999999999999999999999999999999999999999999999999999999999999"
      },
      "compile": "COMPILE-SCHEDULED",
      "simulation": "SIMULATION-SCHEDULED",
      "approvedInputDigest": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      "submission": "SUBMISSION-SCHEDULED",
      "approvalInstance": {
        "id": "APPROVAL-SCHEDULED",
        "version": "1",
        "state": "pending"
      },
      "steps": {
        "reviewer1": {
          "id": "STEP1-SCHEDULED",
          "version": "1",
          "status": "pending",
          "assigned": "reviewer1"
        },
        "reviewer2": {
          "id": "STEP2-SCHEDULED",
          "version": "1",
          "status": "pending",
          "assigned": "reviewer2"
        }
      },
      "binding": null,
      "schedule": {
        "id": "RETIRE-ORIGINAL-SCHEDULED",
        "retireAt": "2026-10-26T11:00:00+08:00"
      }
    },
    "retireAt": "2026-10-26T11:00:00+08:00",
    "impact": {
      "id": "IMPACT-CANCEL-SCHEDULED",
      "kind": "retirement_impact",
      "outcome": "passed",
      "retireAt": "2026-10-26T11:00:00+08:00",
      "plan": "RETIREMENT-CANCEL-PLAN",
      "completeness": "complete"
    },
    "governingApproval": {
      "id": "GOVERNING-CANCEL-SCHEDULED",
      "version": "2",
      "scope": "OPS-CANCEL-SCHEDULED",
      "report": "IMPACT-CANCEL-SCHEDULED",
      "from": "2026-10-26T08:00:00+08:00",
      "until": "2026-10-26T10:30:00+08:00"
    },
    "schedule": {
      "id": "RETIRE-ORIGINAL-SCHEDULED",
      "retireAt": "2026-10-26T11:00:00+08:00"
    }
  }
});
export const formulaMatches=(name,candidate)=>canonical(candidate)===canonical(registry[name]);
export const formulaFixture=name=>structuredClone(registry[name]);
const fixedSnapshot=f=>Object.fromEntries(["id","code","version","status","controlId","controlVersion","phase","content","contentDigest","profile","author","program","compile","simulation","approvedInputDigest","submission","approvalInstance","steps","binding","schedule"].map(k=>[k,structuredClone(f[k])]));

export const formulaSnapshot=f=>({...fixedSnapshot(f),...(f.dynamicSubmission?{dynamicSubmission:true,publishContract:structuredClone(f.publishContract)}:{})});
