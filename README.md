# 튜터 관리 ERP (Tutor Management ERP)

콴다과외 BizOps용 튜터 운영 콘솔. 실 어드민(`tutor-admin.qanda.ai`) 기능(상태 변경, 메시지 발송)은 Playwright로 자동화하고, 어드민에 없는 페널티/이력 데이터는 Supabase에 기록합니다.

## 구성

```
tutor_management_erp/
├── web/                   # Next.js 14 ERP UI (port 3000)
├── playwright_service/    # FastAPI Playwright 사이드카 (port 8001)
├── supabase/migrations/   # SQL 마이그레이션
└── scripts/               # 시트 마이그/동기화 (TBD)
```

## 빠른 시작 (mock 모드)

Supabase 환경변수 없이 mock 데이터로 UI 확인만 하고 싶을 때:

```bash
cd web
npm install
npm run dev
```

브라우저에서 http://localhost:3000 → 7명의 가짜 튜터, 페널티 부여/메시지 모달까지 정상 동작 (가짜 job 1.5초 후 done).

## 풀 셋업

### 1) Supabase

기존 보유 프로젝트의 SQL 에디터에서 `supabase/migrations/20260425_init.sql`을 실행해 4개 테이블을 생성합니다.

### 2) 환경 변수

```bash
cp web/.env.local.example web/.env.local
cp playwright_service/.env.example playwright_service/.env
```

`web/.env.local`:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `SHEETS_TUTOR_SHEET_ID`, `SHEETS_TUTOR_RANGE`, `SHEETS_CREDENTIALS_JSON` (서비스 계정 JSON 전체 또는 base64)
- `PLAYWRIGHT_API_URL=http://localhost:8001`

`playwright_service/.env`:
- `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
- `BROWSER_DATA_DIR` — 기본값은 `../../book_audit/browser_data` (어드민 로그인 세션 공유)
- `PLAYWRIGHT_HEADLESS=false` (개발 시 브라우저 보이게)

### 3) 의존성

```bash
cd web && npm install

cd ../playwright_service
python -m venv .venv && source .venv/Scripts/activate  # Windows bash
pip install -r requirements.txt
playwright install chromium
```

### 4) 어드민 로그인 세션

`book_audit/browser_data`를 공유하므로, 한 번도 로그인 안 했다면:

```bash
cd ../book_audit
python book_audit.py --login
```

로그인 후 창 닫으면 `browser_data/`에 세션이 저장됩니다.

### 5) 실행 (터미널 2개)

```bash
# 터미널 1
cd playwright_service
uvicorn main:app --reload --port 8001

# 터미널 2
cd web
npm run dev
```

http://localhost:3000 접속.

## 검증 체크리스트

- [ ] 메인에서 7명의 mock 튜터(또는 실 시트의 active 튜터) 테이블이 보임
- [ ] 필터 칩(상태/과목) 동작 — URL에 `?status=...` 반영
- [ ] 검색창에 이름/ID 입력 → 필터링
- [ ] **시트 동기화** 버튼 → 결과 alert + 테이블 갱신
- [ ] 행 → 상세 페이지 진입 → 정보 카드 + 액션 패널 + 이력 탭
- [ ] **페널티 부여** 모달 → Supabase `penalties`에 row 인서트 → 이력 탭에 즉시 표시
- [ ] **메시지 발송** 모달 → `playwright_jobs` pending → running → done (mock 모드에선 1.5초)
- [ ] **상태 변경** 모달 → 동일 흐름. 실 어드민 호출은 첫 회 셀렉터 검증 필요

## 알려진 미완성

- `tutor_admin.py` 셀렉터: 사용자가 알려준 단서(tutorStatus 토글, phoneNumber 옆 말풍선, Submit→Yes)에 맞춰 robust하게 다중 전략으로 작성됨. 실패 시 `/debug/dump?id=...`로 HTML+PNG 떠서 보정.
- 페널티/메시지 자동 만료, 일일 cron 동기화는 v2.

## Sidecar 셋업 한눈에

```bash
cd playwright_service
python -m venv .venv && source .venv/Scripts/activate
pip install -r requirements.txt
playwright install chromium
cp .env.example .env
uvicorn main:app --reload --port 8001
```

자세한 가이드는 [playwright_service/README.md](playwright_service/README.md).

## 운영 메모

- `book_audit/`, `book_create/`, `tutor_management_erp/`가 같은 `browser_data`를 사용 → 로그인 만료 시 어디서든 `--login`으로 갱신.
- mock 모드 토글은 `NEXT_PUBLIC_SUPABASE_URL` 유무로 자동 결정. 데모 모드일 때는 메인 상단에 노란 배너가 뜸.
