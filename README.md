# card-price-app

여러 쇼핑몰·앱 가격을 모아 **내 카드·페이 혜택까지 반영한 실결제가**로 어디서 사는 게 가장 싼지 알려주는 앱의 시안입니다.

- `index.html` — 통합 프로토타입. 브라우저로 열면 홈 · 검색 결과 · 상세 · 알림 설정 · 관심상품 · 가격알림 · 내 카드 관리 화면을 눌러볼 수 있고, 내 카드를 바꾸면 모든 화면 가격이 함께 바뀝니다.
- `design/` — 디자인 캔버스의 화면 원본(`*.dc.html`)과 배치 정보(`canvas.json`).

실결제가 = 판매가 − 쿠폰 − 카드할인 − 적립 + 배송비

화면 속 가격·혜택은 모두 **예시 데이터**입니다.

## 폰에 설치하기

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
2. 10~20분 뒤 실행 결과 화면 맨 아래 **Artifacts**의 `card-price-app-apk`를 받아 압축을 풀면 `card-price-app.apk`
3. 폰으로 옮겨 설치(출처를 알 수 없는 앱 허용). 서명 키가 빌드마다 새로 만들어져서, 이미 설치된 앱은 **지우고** 설치해요.
- Expo 계정·토큰은 필요 없고, arm64 폰(갤럭시 Z 플립/S 시리즈 등)용이에요.
- 웹 화면만 바뀐 경우에는 APK를 다시 만들 필요가 없어요.
