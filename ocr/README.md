# 글자 읽기 도구

결제창 캡처에서 금액을 읽을 때만 쓰는 파일이에요. 처음 쓸 때 한 번 내려받고(약 3MB), 사진은 기기 안에서만 읽어요.
직접 고치지 않고 원본을 그대로 둬요. 바꿀 때는 `sw.js`의 `OCR` 이름도 함께 올려요.

| 파일 | 출처 | 라이선스 |
|---|---|---|
| `tesseract.min.js`, `worker.min.js` | tesseract.js 7.0.0 | Apache-2.0 (안에 든 regenerator-runtime·buffer·zlib.js는 MIT, ieee754는 BSD-3-Clause) |
| `tesseract-core-simd-lstm.wasm.js` | tesseract.js-core 7.0.0 | Apache-2.0 |
| `kor.traineddata.gz` | tessdata 한국어(4.0.0_best_int) | Apache-2.0 |

라이선스 전문: [LICENSE.txt](LICENSE.txt)
