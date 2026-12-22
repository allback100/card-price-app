#!/bin/bash
# 그림을 모두 다시 만들어요(CPU 4개로 약 15분). 준비: python3.13 -m venv v && v/bin/pip install bpy==5.3.1 pillow numpy
cd "$(dirname "$0")"; P=${PY:-v/bin/python}; mkdir -p out; export T=1
( $P models.py 528 26 bag vacuum purifier console chair laptop; $P models.py 620 26 e_bag ) &
( $P models.py 528 26 drink beauty washer fridge clothes book; $P models.py 620 26 e_wallet ) &
( $P models.py 528 26 watch pills earbuds monitor parcel phone; $P models.py 620 26 e_receipt e_search guide ) &
( $P brand.py icon 1024 44; $P brand.py solo 1024 40; $P brand.py hero 600 40; $P brand.py blank 360 40; $P brand.py blankchip 360 40 ) &
wait; T=4 $P brand.py banner 1024 36
$P build.py   # 앱에 넣기
