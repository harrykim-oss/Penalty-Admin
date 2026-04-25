# Playwright Sidecar — 어드민 자동화

`tutor-admin.qanda.ai`에 자동 로그인된 세션(`book_audit/browser_data`)을 공유해서 상태 변경 / 메시지 발송을 수행하는 FastAPI 서비스.

## 빠른 시작 (Windows / git bash)

### 1) Python venv + 의존성

```bash
cd "/c/Users/rladu/OneDrive/바탕 화면/tutor_management_erp/playwright_service"

python -m venv .venv
source .venv/Scripts/activate

pip install -r requirements.txt
playwright install chromium
```

> book_audit 도 Playwright를 쓰지만 같은 venv 공유는 권장하지 않습니다. 별도 venv가 안전.

### 2) 환경변수

```bash
cp .env.example .env
```

기본값은 그대로 둬도 됩니다(book_audit/browser_data 공유). 디버깅 시 `PLAYWRIGHT_HEADLESS=false`로 두세요(브라우저가 보입니다).

### 3) 어드민 로그인 세션 (한 번만)

`book_audit/browser_data`를 공유하므로, 책_audit에서 한 번이라도 로그인했다면 건너뛰어도 됩니다. 새로 로그인하려면:

```bash
cd ../../book_audit
python book_audit.py --login
```

### 4) Sidecar 기동

```bash
cd ../tutor_management_erp/playwright_service
source .venv/Scripts/activate
uvicorn main:app --reload --port 8001
```

http://localhost:8001/healthz 가 `{"ok": true}` 반환하면 정상.

## 디버그 — 셀렉터 검증

실제 어드민 DOM이 코드의 추정과 다를 수 있어, 한 명을 골라 페이지를 덤프하면 정확한 셀렉터를 만들 수 있습니다.

```bash
curl "http://localhost:8001/debug/dump?id=10897"
# → playwright_service/dumps/10897.html  + 10897.png
```

이 두 파일을 보면서 `tutor_admin.py`의 셀렉터를 보정합니다. 코드 수정 후 uvicorn `--reload`가 자동 반영합니다.

## API

| 메서드 | 경로 | Body |
|---|---|---|
| GET  | `/healthz` | - |
| GET  | `/debug/dump?id={tutor_id}` | - |
| POST | `/jobs/status_change` | `{"admin_tutor_id":"...","new_status":"ACTIVE\|INACTIVE\|PENDING\|BANNED"}` |
| POST | `/jobs/send_message`  | `{"admin_tutor_id":"...","content":"..."}` |
| POST | `/jobs/fetch_info`    | `{"admin_tutor_id":"..."}` |
| GET  | `/jobs/{job_id}`      | (status / result 폴링) |

UI에서 호출은 Next.js `/api/playwright/*` 프록시를 거쳐 들어옵니다.
