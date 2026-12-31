# 최저픽 (card-price-app)

결제하기 직전에, **내 카드 중 어떤 카드가 가장 이득인지** 알려주는 앱이에요. 기능, 계산 방법, 디자인, 파일 구성은 **[APP.md](APP.md)** 에 모두 있어요. 바뀐 기록은 [STATUS.md](STATUS.md), 남은 일은 [ROADMAP.md](ROADMAP.md), 스토어 출시 순서는 [LAUNCH.md](LAUNCH.md)예요.

- `index.html` — 앱 전체. 브라우저로 열면 홈 · 계산 · 관심상품 · 내 카드 · 설정을 바로 써 볼 수 있어요. 넣은 정보는 그 기기에만 저장돼요.
- `ocr/` — 결제창 캡처에서 금액을 읽을 때 쓰는 도구. 사진은 기기 안에서만 읽어요.
- `design/` — 디자인 캔버스의 화면 원본(`*.dc.html`)과 배치 정보(`canvas.json`). 앱에 들어가는 그림 원본과 자르는 도구는 `design/art/`, 스토어 배너는 `design/store/`에 있어요.

실결제가 = 판매가 − 쿠폰 − 카드할인 − 적립 + 배송비

화면 속 가격·혜택은 모두 **예시 데이터**입니다.

## 폰에 설치하기

**앱(안드로이드):** 폰에서 아래 주소를 누르면 설치 파일이 바로 받아져요. 로그인은 필요 없고, 새 버전을 만들어도 주소는 같아요. 예전 앱은 지우지 말고 덮어서 설치해요.

https://github.com/allback100/card-price-app/releases/latest/download/card-price-app.apk

**웹앱:** 처음 한 번 아래처럼 켜 두면 돼요.

1. 저장소 Settings → General 맨 아래 **Change visibility → Public** (무료 계정은 공개 저장소만 Pages 사용 가능)
2. Settings → Pages → Branch: `main` / `/ (root)` → Save
3. 1~2분 뒤 폰 Chrome으로 https://allback100.github.io/card-price-app/ 열기 → 메뉴(⋮) → **앱 설치** 또는 **홈 화면에 추가**

## 안드로이드 앱(APK) 만들기 — `app/` 폴더

Expo WebView 앱이 위 웹 주소를 띄워요(패키지 `io.github.allback100.cardprice`, `textZoom=100`).

```
cd app
npm install
npx expo install --fix
npx eas-cli login
npx eas-cli build -p android --profile preview
```

빌드가 끝나면 나오는 링크를 폰에서 열어 APK를 설치해요.

## 설정 메뉴 만들 때
다른 세션에서 설정 메뉴를 만들 때는 `.claude/skills/settings-menu/SKILL.md`를 기본 규칙으로 따라요(화면색, 글자크기 4단계, 글자·버튼·사진 자동 크기 조절, 필요한 설정 항목).

## GitHub에서 APK 만들기 (PC 없이)
1. 저장소의 **Actions** 탭 → 왼쪽 **APK 만들기** → **Run workflow** → 초록 버튼
2. 10~20분 뒤 위 설치 주소의 파일이 새 버전으로 바뀌어요(main에서 돌렸을 때). 실행 결과 화면 맨 아래 **Artifacts**에서 받을 수도 있어요.
3. 폰에서 그 주소를 눌러 설치(출처를 알 수 없는 앱 허용). 여기서 만든 앱이 이미 있으면 **지우지 말고 그대로 덮어서** 설치해요. 내 카드와 기록이 남아요.
- Expo 계정·토큰은 필요 없고, arm64 폰(갤럭시 Z 플립/S 시리즈 등)용이에요.
- 웹 화면만 바뀐 경우에는 APK를 다시 만들 필요가 없어요.

## 정식 서명 키로 APK 만들기 (스토어에 내거나 남에게 줄 때)
지금은 Expo가 나눠 주는 시험용 키로 서명해요. 매번 같은 키라 내 폰에서 덮어 설치하는 데는 문제가 없지만, 누구나 가진 키라서 다른 사람에게 나눠 주거나 스토어에 내려면 내 키가 필요해요. 한 번만 하면 돼요. 서명 키는 앱의 신분증이라 잃어버리면 같은 앱으로 업데이트할 수 없어요. 안전한 곳에 따로 보관하세요.
1. PC에 Java(JDK 17 이상)를 설치하고, 명령 창에서 아래를 실행해 키를 만들어요. 비밀번호는 직접 정해요.
   ```
   keytool -genkeypair -v -keystore choijeopick.jks -alias choijeopick -keyalg RSA -keysize 2048 -validity 10000
   ```
2. 키 파일을 글자로 바꿔요.
   - Windows PowerShell: `[Convert]::ToBase64String([IO.File]::ReadAllBytes("choijeopick.jks")) | Set-Clipboard`
3. GitHub 저장소 → Settings → Secrets and variables → Actions → New repository secret 에 네 개를 넣어요.
   - `ANDROID_KEYSTORE_BASE64`: 2번에서 복사한 글자
   - `ANDROID_KEYSTORE_PASSWORD`: 키 저장소 비밀번호
   - `ANDROID_KEY_ALIAS`: `choijeopick`
   - `ANDROID_KEY_PASSWORD`: 키 비밀번호(1번에서 따로 안 정했으면 키 저장소 비밀번호와 같아요)
4. Actions → APK 만들기 → Run workflow. 이번 한 번만 기존 앱을 지우고 설치하면, 다음부터는 덮어 설치돼요.

## 개인정보처리방침
`privacy.html` (웹 주소 뒤에 `/privacy.html`). Play 스토어에 낼 때 이 주소를 적어요.

## 구글 플레이 비공개 테스트에 올리기

1. Actions의 **스토어 파일(AAB) 만들기**를 돌립니다.
2. 끝나면 실행 주소의 맨 끝 숫자를 **스토어 비공개 테스트에 올리기**의 `run`에 넣고, 출시 노트를 적고, `check`를 끄고 돌립니다. Secrets의 `PLAY_SERVICE_ACCOUNT`가 필요합니다.

운영 출시는 하지 않습니다. 도구의 시험은 `home-navi` 저장소의 `tests/play.test.js`에 있습니다.
