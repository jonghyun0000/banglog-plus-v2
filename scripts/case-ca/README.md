# 캘리포니아 주거 판례 검증

`server/cases/ca.json`에는 [Harvard University, Caselaw Access Project](https://case.law/)의 캘리포니아 판례집에서 고른 대법원 및 항소법원 판결 217건이 들어 있다. 선고일 범위는 1970년 11월 10일부터 2017년 5월 26일까지다. 각 기록의 `number`에는 공식 판례집 인용을, `url`에는 해당 [CAP 공개 아카이브](https://static.case.law/)의 판결문 HTML 링크를 담았다. CAP는 이 데이터와 메타데이터에 [CC0 1.0](https://case.law/terms/)을 적용하고 출처 표기를 요청한다.

## 사용 범위

- 역사적 주거 분쟁과의 유사점을 확인하기 위한 자료다. 발췌는 사실관계, 당사자 주장, 법원이 다룬 쟁점이나 당시 판단을 포함한다. 당사자의 주장을 인정된 사실로 바꾸지 않는다.
- 현재 효력, 후속 판결, 재심사, 법령 변경 및 해당 도시 조례의 적용 여부는 별도로 확인해야 한다. [California Rules of Court 8.1115](https://courts.ca.gov/cms/rules/index/eight/rule8_1115)도 참고한다. 판례집 등재만으로 현재 인용 가능성을 확정할 수 없다.
- `locality` 값 `santa-clara`와 `san-mateo`는 판결문에 해당 군의 부동산이나 해당 지역 쟁점이 확인된 건이다. `supports`가 그 본문 근거다. `sixth-district`는 항소법원 관할만 확인된 건이고 `california`는 주 단위 참고 자료다. 지명이나 다른 판례 인용만으로 실제 발생지를 분류하지 않았다.
- 공식 사건명은 판결문을 찾을 수 있도록 보존했다. 발췌에서 이름과 상세 주소 등 일부 원문을 생략한 자리는 `[…]`로 표시했다. CAP의 광학 문자 인식 결과에는 오탈자가 남을 수 있다.

## 후속 판결과 보완 자료

2026년 12월 13일에 후속 판결 일부를 대조하여 판단의 일부가 배척됐거나 관련 법이 바뀐 것으로 나타난 후보 6건을 집계와 검색에서 제외했다. 여기에는 [City of Oroville 판결](https://law.justia.com/cases/california/supreme-court/2019/s243247.html)에서 제한한 City of Palo Alto 사건과 [McMillin 판결](https://law.justia.com/cases/california/supreme-court/2018/s229762.html)에서 법률 변경을 설명한 Aas 사건이 포함된다. Newby, Asdourian, Kraus, Regents 사건도 선별 과정에서 보수적으로 제외했다. 제외가 그 판결 전체의 효력 상실을 뜻하지는 않는다. 모든 사건의 후속 이력을 확인한 것은 아니다.

[추가 5건](../../server/cases/recent.json)은 2021년과 2026년 캘리포니아 법원 공표 판결문이다. [CourtListener의 법원 자료를 정리한 DocketX 공개 데이터](https://huggingface.co/datasets/docketx/us-caselaw-ca)에서 본문을 추출하고 공식 법원 또는 Justia의 공개 판결문 링크와 대조했다. [추출 스크립트](../case-recent.py)에 원본 파일과 버전을 기록했다. 이 5건은 표준화한 공백 기준 SHA-256을 쓴다. 217건과 합쳐 캘리포니아 총 222건이다.

## 검증 절차

Python 3.10 이상과 curl이 필요하다. 프로젝트 루트에서 실행한다. 첫 실행은 필요한 판례집 ZIP과 해당 판결문을 `.local/cadata/`에 저장한다. 별도 키나 모델 호출은 필요 없다.

```sh
python3 -B scripts/case-ca/build.py --check
python3 -B scripts/case-ca/build.py --check --refresh-html
```

`--check`를 빼면 모든 검증을 통과한 뒤 백엔드 파일을 갱신한다. `--refresh-html`은 링크 대상 판결문을 다시 받는다.

`selection.json`은 수집 당시 선별한 고정 목록이다. 각 행에 CAP 사건 ID, 주제, 판례집, 권, 파일 식별자, 다수의견 원문 UTF-8 SHA-256, 발췌 위치, 지역, 지역 근거 위치를 차례대로 기록한다. 위치 배열은 파이썬 문자열의 문자 시작점과 길이 다음에 선택적으로 발췌 안에서 생략한 범위들을 둔다. 범위의 시작은 포함하며 끝은 제외한다.

검증기는 다수의견 본문 해시와 공식 인용, 관할, HTML 첫 페이지를 확인한다. 본문 발췌 및 지역 근거는 생략 처리 전에 HTML 원문과 대조하며 페이지 표지, 각주 번호 및 공백 차이를 제외한다. 사건 ID, 판례 인용, 원문 링크, 본문 해시 중복을 거부하고 10개 주제 모두 20건 이상인지 확인한다.
