# 방로그 Plus · Banglog Plus

집에서 생긴 문제를 사진이나 글로 설명하면 점검 순서와 수리 방법을 안내하고, 담당자에게 전달할 요청서를 만듭니다.

**[한국어](https://banglog-plus-v2.vercel.app/?lang=ko)** · [English](https://banglog-plus-v2.vercel.app/?lang=en) · [Español](https://banglog-plus-v2.vercel.app/?lang=es) · [日本語](https://banglog-plus-v2.vercel.app/?lang=ja) · [简体中文](https://banglog-plus-v2.vercel.app/?lang=zh) · [Tiếng Việt](https://banglog-plus-v2.vercel.app/?lang=vi)

![집 그림에서 벽, 천장, 배수구를 선택하세요](public/room.webp)

## 체험하기

- 소파 뒤 벽을 선택하고 마른 상태와 젖은 상태를 비교해 보세요. 대한민국 지역에서는 [벽지별 참고 가격](docs/pricing.md)과 작업 범위를 비교합니다. 해외 가격은 직접 입력합니다.
- 천장의 얼룩이나 세면대의 물 고임을 선택하면 상황별 확인 질문과 도식을 볼 수 있습니다. 요청서 언어는 화면 언어와 별도로 고릅니다.
- 세 예시는 생성 이미지의 분석 기록을 사용합니다. 실제 분석은 사진과 내용을 OpenAI에 보내는 데 동의해야 진행합니다. 개인 정보가 보이는 사진은 사용하지 마세요. 저장한 기록은 이 기기의 브라우저에 남습니다.
- 생성 사진 [8건의 테스트](docs/astra63.json) 중 7건에서 예상한 분류와 대응 단계가 일치했습니다. 실제 현장 정확도와 수리비는 검증 전입니다. 위험한 상황에서는 앱 사용보다 대피와 현지 긴급기관 연락이 우선입니다.

## 개발 및 배포

Node.js 24와 npm을 사용합니다. 로컬에서는 .env.example을 .env.local로 복사하고 서버 전용 OPENAI_API_KEY를 설정합니다. 키 없이 예시와 직접 선택 기능을 사용할 수 있습니다.

~~~sh
npm ci
npm run dev
~~~

로컬 서버는 http://127.0.0.1:5276 에서 실행됩니다. Vercel에서는 Vite 빌드와 api 디렉터리의 Node 함수를 함께 배포하고 운영 환경의 Secret으로 키를 설정합니다. 키와 개인 자료를 커밋하지 마세요. KAKAO_REST_API_KEY는 선택 사항입니다.

~~~sh
npm run lint
npm test
npm run build
npm run test:e2e
~~~

분석 및 상담은 프로세스별 동시 2건, 분당 6건, 하루 기본 30건으로 제한합니다. 업체 검색에는 별도 제한이 있습니다. 서버가 재시작되거나 인스턴스가 늘면 이 수치는 전체 사용량의 상한이 되지 않습니다. 대규모 운영 전 통합 사용량 제한과 현장 검증이 필요합니다.
