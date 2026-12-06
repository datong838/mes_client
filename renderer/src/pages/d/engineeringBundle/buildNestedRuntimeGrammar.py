# -*- coding: utf-8 -*-
"""Small runtime grammar mirror; full read evidence stays in the source catalog."""
import hashlib,json,sys
from pathlib import Path
HERE=Path(__file__).resolve().parent
source=HERE/'nestedSourceContractCatalog.json'
catalog=json.loads(source.read_text())
out={'scope':'exact formalNested subtree only; not governance issuance or all-source capture',
     'sourceCatalogSha256':hashlib.sha256(source.read_bytes()).hexdigest(),
     'schemas':{'formalNested':catalog['schemas']['formalNested']}}
raw=(json.dumps(out,ensure_ascii=False,indent=2)+'\n').encode()
target=HERE/'nestedRuntimeGrammar.json'
if '--check' in sys.argv:
 assert target.read_bytes()==raw,'runtime grammar differs from exact catalog subtree'
 print('PASS: runtime subtree exactly matches preserved full catalog')
else:
 target.write_bytes(raw);print('wrote runtime grammar',len(raw),'bytes; full catalog retained',source.stat().st_size)
