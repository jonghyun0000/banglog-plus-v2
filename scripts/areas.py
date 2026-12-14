"""Build the offline city index. Run with Python 3 and openpyxl, in a download cache."""
import csv, io, json, re, urllib.request, zipfile
from pathlib import Path
from openpyxl import load_workbook

out = Path(__file__).resolve().parents[1] / 'public'
def cached(url):
    p = Path(url.split('/')[-1])
    if not p.exists():
        urllib.request.urlretrieve(url, p)
    return p
def dump(file, data):
    (out / file).write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':'))+'\n')
def rows(url, prefix, delimiter):
    z = zipfile.ZipFile(cached(url))
    item = next(f for f in z.namelist() if f.startswith(prefix) and f.endswith(('.txt','.csv')))
    return csv.reader(io.TextIOWrapper(z.open(item),encoding='latin1' if delimiter==',' else 'utf8'), delimiter=delimiter, skipinitialspace=True)
def rates(kind):
    # BEA RPP services excluding housing and utilities, US = 100.
    data = rows('https://apps.bea.gov/regional/zip/'+kind+'.zip', kind+'_', ',')
    year = next(data).index('2025')
    return {r[0]: round(float(r[year]),2) for r in data if len(r)>year and r[4]=='5' and r[year].replace('.','').isdigit()}
metro, state = rates('MARPP'), rates('SARPP')
sheet = cached('https://www2.census.gov/programs-surveys/metro-micro/geographies/reference-files/2023/delineation-files/list1_2023.xlsx')
counties = {r[9]+r[10]:r[0] for r in load_workbook(sheet,read_only=True).active.values if r[0] in metro}
codes = dict(zip('01 02 04 05 06 08 09 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 53 54 55 56'.split(), 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split()))
fips = {v:k for k,v in codes.items()}
zips = []
for r in rows('https://download.geonames.org/export/zip/US.zip','US','\t'):
    if r[4] not in fips or not r[9] or not r[10]: continue
    county = fips[r[4]] + r[6]
    zips.append([r[1],r[2]+', '+r[4],round(float(r[9]),4),round(float(r[10]),4),counties.get(county,''),county=='06085'])
# Decode shared state boundaries to simple rings. Only look up the state containing the point.
data=json.loads(cached('https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json').read_text())
sx,sy=data['transform']['scale']
tx,ty=data['transform']['translate']
arcs=[]
for arc in data['arcs']:
    points=[]
    x=y=0
    for dx,dy in arc:
        x+=dx
        y+=dy
        points.append([round(x*sx+tx,4),round(y*sy+ty,4)])
    arcs.append(points)
states={}
for g in data['objects']['states']['geometries']:
    if g['id'] not in codes: continue
    rings=[]
    for polygon in (g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']]):
        for ring in polygon:
            rings.append([pt for a in ring for pt in (arcs[a] if a>=0 else reversed(arcs[~a]))])
    states[codes[g['id']]]=rings
assert len(zips)>40000 and len(states)==51 and len(metro)>360
dump('us-areas-v1.json',dict(zips=zips,states=states,metros=metro,rates={v:state[k+'000'] for k,v in codes.items()}))
provinces=dict(zip('01 03 05 06 10 11 12 13 14 15 16 17 18 19 20 21 22'.split(),'제주 전북 충북 강원 부산 서울 인천 경기 경북 대구 전남 충남 광주 대전 경남 울산 세종'.split()))
districts=[]
for r in rows('https://download.geonames.org/export/dump/KR.zip','KR','\t'):
    if r[7]!='ADM2': continue
    name = next((n for n in r[3].split(',') if re.fullmatch('[가-힣]{1,6}[시군구]',n)), '')
    province = provinces[r[10]]
    districts.append([province+(' '+name if name and province!='세종' else ''),float(r[4]),float(r[5])])
dump('kr-areas-v1.json',districts)
print(len(zips),len(metro),len(districts))
