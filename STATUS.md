# 최저픽(card-price-app) 현재 상태

기준일: 2026-12-20

## 앱 소개
여러 쇼핑몰·앱 가격을 모아 **내 카드·페이 혜택까지 반영한 실결제가**로 어디서 사는 게 가장 싼지 알려주는 앱 시안.
실결제가 = 판매가 − 쿠폰 − 카드할인 − 적립 + 배송비. 화면 속 가격·혜택은 모두 **예시 데이터**예요.

## 저장소 구성 (`main`)
| 경로 | 내용 |
|---|---|
| `index.html` | 통합 프로토타입. 7개 화면(홈·검색 결과·상세·알림 설정·관심상품·가격알림·내 카드 관리). 내 카드를 바꾸면 모든 화면 가격이 바뀜 |
| `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `sw.js` | 폰에 설치하는 웹앱(PWA). 새 버전이 있으면 받아 쓰고, 인터넷이 없으면 저장된 화면 표시 |
| `app/` | Expo WebView 안드로이드 앱(APK용). 웹 주소를 띄움 |
| `design/` | 디자인 캔버스 원본(`*.dc.html`)과 `canvas.json` |
| `.claude/skills/settings-menu/SKILL.md` | 설정 메뉴를 만들 때 기본으로 따르는 규칙 |
| `README.md` | 소개와 APK 만드는 방법 |

- 웹 주소: https://allback100.github.io/card-price-app/ (GitHub Pages)
- 저장소: https://github.com/allback100/card-price-app
- 내 카드 저장 키: `card-price-app-v1:mine`
- 디자인 캔버스 아티팩트: https://claude.ai/artifact/FTJTexCxMcFidBvqZGowHj

## 안드로이드 APK
- 앱: `app/` (이름 `카드최저가`, 패키지 `io.github.allback100.cardprice`)
- `textZoom=100`, 뒤로가기 지원, 접속 실패 시 "다시 시도" 화면, 외부 링크는 브라우저로 열기
- 화면 수정은 GitHub에 `index.html`을 올리기만 하면 반영돼요. `App.js`, `app.json`을 바꿀 때만 APK를 다시 빌드해요.
- 빌드(PC에서 직접 실행, 한 줄씩):
  ```
  cd %USERPROFILE%\Desktop\card-price-app\app
  npm install
  npx expo install --fix
  npx eas-cli@latest build:configure
  npx eas-cli@latest build -p android --profile preview
  ```
- 빌드가 끝나면 나오는 링크·QR로 폰에서 APK를 받아 설치해요. 로그인 정보는 대화에 쓰지 않아요.

## 지금까지 한 일
- 폰에서 앱이 열리고 홈 화면이 잘리거나 넘침 없이 보이는 것을 캡처로 확인했어요. 이 캡처가 `mobile/` 빌드인지 `app/` 빌드인지는 아직 확인하지 못했어요.
- 사용자가 빌드한 것은 `mobile/`(내가 임시로 만든 `claude/mobile-apk-wrapper` 브랜치)였어요. 정식 앱은 `main`의 `app/`이라 `app/`에서 다시 빌드하기로 했어요.
- 설정 메뉴 기본 규칙 스킬을 `main`에 추가했어요.

## 남은 일
- `app/`으로 APK를 다시 빌드해서 폰에 설치하고, 아이콘과 화면을 확인하기
- 폰에서 확인: 검색 결과·상세·카드 관리 화면, 카드 변경 후 가격 반영, 앱 재시작 후 카드 유지, 뒤로가기
- **설정 화면 만들기**: 지금은 설정 화면이 없고 "내 정보" 탭이 비어 있어요.
  - 화면색(기기 설정/밝게/어둡게), 글자크기 4단계
  - 글자·버튼·사진 자동 크기 조절. 현재 `px` 고정값이 많아서 화면 전체를 손봐야 해요.
  - 필요한 설정 항목(알림, 앱 정보, "이 기기" 진단 줄 등)
- 화면 폭(320·360·390·412)과 글꼴 배율별 검사. 아직 하지 않았어요.
- 실제 가격 데이터 연결. 지금은 모두 예시예요.
- 정리: `claude/mobile-apk-wrapper`, `claude/settings-menu-skill` 브랜치는 합치거나 쓸 일이 끝나서 지워도 돼요.

## 알아 둘 점
- 이 작업 환경은 `allback100.github.io`와 Expo 서버에 접속할 수 없어요. 웹 주소가 열리는지, APK 빌드는 PC나 폰에서 직접 확인해야 해요.
- 컴퓨터 검사는 실제 폰의 글꼴 설정을 완전히 재현하지 못해요. 폰 캡처가 마지막 확인이에요.

## 업로드 주소
https://github.com/allback100/card-price-app/upload/main — `index.html` 하나를 고쳤을 때 올리면 돼요.
