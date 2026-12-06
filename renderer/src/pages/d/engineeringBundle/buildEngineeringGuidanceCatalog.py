"""Extract ENG-02 knowledge/output/rule design references, never tenant articles."""
import argparse
import hashlib
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = next(p for p in HERE.parents if (p / 'HANDOFF.md').is_file())
MEMORY = 'docs/project-memory/10-当前设计状态.json'


def build():
    pins = {}

    def load(path, expected=None):
        raw = (ROOT / path).read_bytes()
        digest = hashlib.sha256(raw).hexdigest()
        if expected:
            assert digest == expected, path
        pins[path] = digest
        return json.loads(raw)

    memory = load(MEMORY)
    selected = memory['candidate_product_read517']
    product = load(selected['path'], selected['sha256'])
    rule_pin = memory['candidate_rules517']
    rules = load(rule_pin['path'], rule_pin['sha256'])
    page = product['pages'][7]
    assert page['pageId'] == 'ENG-02'
    original_page = load(page['pin']['path'], page['pin']['sha256'])['pages'][7]
    assert original_page['pageId'] == 'ENG-02'
    libraries = []
    for index in [1, 14, 15, 36, 37]:
        lib = product['libraries'][index]
        assert lib['libraryId'] in page['knowledge']
        original = load(lib['pin']['path'], lib['pin']['sha256'])['libraryBlueprint'][index]
        assert original['库ID'] == lib['libraryId']
        libraries.append({'libraryId': lib['libraryId'], 'name': lib['name'],
                          'contentScope': original['内容范围'], 'authorization': original['授权'],
                          'versionPolicy': original['版本策略'], 'source': lib['pin'],
                          'currentPermission': lib['sourcePermission']})
    reports = []
    for index in [2, 3]:
        report = product['reports'][index]
        assert report['reportId'] in page['reports']
        original = load(report['pin']['path'], report['pin']['sha256'])['reports'][index]
        assert original['reportId'] == report['reportId']
        reports.append({'reportId': report['reportId'], 'name': report['name'],
                        'grainVariants': report['grainVariants'], 'rootTable': original['rootTable'],
                        'sourceSelectionAndReduction': report['sourceSelectionAndReduction'],
                        'columns': [{k: col[k] for k in ['column', 'expression', 'valueType', 'aggregation', 'unknownRule']}
                                    for col in original['columns']],
                        'formalPredicate': original['formalPredicate'], 'source': report['pin'],
                        'fixedBodyBindings': original.get('fixedBodyBindings'),
                        'companions': original['companionSections']})
    cutting = rules['families'][4]
    assert cutting['parameterFamily'] == 'cutting' and 'ENG-02' in cutting['pageIds']
    io = []
    for evidence in cutting['ioAndParameterEvidence']:
        pin = evidence['source']
        schema = load(pin['path'], pin['sha256'])
        assert schema['$id'] == evidence['rootId']
        io.append({'role': evidence['role'], 'source': pin, 'schemaId': schema['$id'],
                   'requiredFields': schema['required']})
    result = {
        'scope': 'ENG-02 design-reference guidance, no approved enterprise article, AI retrieval, report or job',
        'selection': {'path': selected['path'], 'sha256': selected['sha256'], 'pointer': '/pages/7'},
        'page': {'pageId': page['pageId'], 'name': page['name'], 'roleViews': page['roleViews']},
        'permission': product['commonPermission517'], 'knowledgeBoundary': product['commonKnowledge517'],
        'outputBoundary': product['commonOutput517'], 'libraries': libraries, 'reports': reports,
        'cutting': {k: cutting[k] for k in ['parameterFamily', 'businessName', 'baselineFiniteMode',
                   'extensionBoundary', 'requiredActualSources', 'currentBusinessInvariant', 'platformInvariant']},
        'cuttingIo': io,
        'ruleSelection': {'path': rule_pin['path'], 'sha256': rule_pin['sha256'], 'pointer': '/families/4'},
        'sources': [{'path': path, 'sha256': digest} for path, digest in sorted(pins.items())],
    }
    return json.dumps(result, ensure_ascii=False, indent=2) + '\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    output = HERE / 'engineeringGuidanceCatalog.json'
    content = build()
    if args.check:
        assert output.read_text() == content, 'Guidance references differ from current selected source'
        print('PASS: ENG-02 selected knowledge, output and cutting references match sources')
    else:
        output.write_text(content)
        print('Wrote', output)
