"""Rebuild the supplementary published decisions from two public bulk files.
Run at the project root with the directory containing the original *.jsonl.gz:
https://huggingface.co/datasets/docketx/us-caselaw-ca/tree/e7c7e62e7a36057655ccb5f1c2085b624f3c175f/data
Uses only verbatim court opinions. No publisher annotations or headnotes.
"""
import gzip
import hashlib
import json
import sys
from pathlib import Path

rows = {
    'S253783': ('4879788', '2021-05-03', 'lease-end', 'Stancil v. Superior Court',
                'At the center of this dispute', 'challenge an unlawful detainer complaint.'),
    'D076775': ('4884994', '2021-05-20', 'defects', 'Smart Corner Owners Assn. v. CJUF Smart Corner LLC',
                'Plaintiff Smart Corner Owners Association', 'residential condominium tower.'),
    'B300552': ('4852589', '2021-01-07', 'disclosure', 'Nagel v. Westen',
                'In the ensuing arbitration, the arbitrator found', 'only value was the land.'),
    'A173097': ('10934163', '2026-06-30', 'water', 'Kumar v. Mid-Century Insurance Co.',
                '“discovered water damage and mold', 'burst water heater.”'),
    'A172217': ('10933020', '2026-07-20', 'water', 'Quinn v. Coulton',
                'After a 100-year storm', 'downhill neighbors countersued.'),
}

def extract(number, op):
    cluster, date, category, title, start, stop = rows[number]
    doc = ' '.join(op['text'].split())
    assert str(op['extra']['cluster_id']) == cluster and number in doc[:600]
    assert 'CERTIFIED FOR PUBLICATION' in doc[:140].upper() or number == 'S253783'
    i = doc.index(start)
    excerpt = doc[i:doc.index(stop, i)+len(stop)]
    is_sc = number == 'S253783'
    path = number.lower() + ('m' if number == 'B300552' else '')
    url = (f'https://supreme.courts.ca.gov/sites/default/files/supremecourt/default/2022-08/{number}.pdf'
           if is_sc else f'https://law.justia.com/cases/california/court-of-appeal/{date[:4]}/{path}.html')
    assert len(excerpt) <= 600
    if is_sc:
        assert 'City Council of Redwood City' in doc and 'San Mateo County' in doc
    return dict(id='ca-cl-'+cluster, topic=category, number=number, date=date,
                title=title, court='Supreme Court of California' if is_sc else 'California Court of Appeal',
                source='CourtListener · DocketX', url=url, excerpt=excerpt,
                locality='san-mateo' if is_sc else 'california',
                hash=hashlib.sha256(doc.encode()).hexdigest(),
                published='2026-07-22' if number=='A173097' else date,
                **({'modified':'2021-02-01'} if number=='B300552' else {}))

def build(folder):
    by_cluster = {v[0]:k for k,v in rows.items()}
    result = {}
    for name in ('ca-delta-2026-06-29-to-2026-09-11','opinions-2026-06-30'):
        with gzip.open(folder/(name+'.jsonl.gz')) as f:
            for line in f:
                op=json.loads(line)
                number=by_cluster.get(str(op['extra']['cluster_id']))
                if number:
                    result[number]=extract(number,op)
                if len(result)==len(rows):break
    assert len(result)==len(rows)
    out=Path('server/cases/recent.json')
    out.write_text(json.dumps([result[k] for k in sorted(rows)],indent=2,ensure_ascii=False)+'\n',encoding='utf-8')

if __name__ == '__main__':
    build(Path(sys.argv[1]))
