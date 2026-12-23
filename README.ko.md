# ROSE-Nav Data

**[English guide](./README.md) · [연구 소개](https://kante2.github.io/ROSE_Nav/) · [데이터셋 열기](https://kante2.github.io/rose-nav-data/?lang=ko) · [정책별 성능](https://kante2.github.io/rose-nav-data/?lang=ko#results) · [확장 평가표](https://kante2.github.io/rose-nav-data/evaluation.html?lang=ko)**

ROSE-Nav와 네 가지 비교 정책을 두 실내 시뮬레이션 환경에서 평가했습니다. 두 환경에서 과제별로 10개씩 총 60개 질의를 평가했습니다. [데이터 버전 26e1f4c](https://github.com/kante2/rose-nav-data/tree/26e1f4cc080b1b39ba095c3cc35d3a5e5c17531f)에 질의별 동일 가중치, 근접 성공 기준, 높이를 반영한 관측 범위를 적용하면 [중간 원고의 표 1](https://kante2.github.io/ROSE_Nav/#results)과 같은 결과를 확인할 수 있습니다. 수량 추정(Q1), 물체 찾기(Q2), 순차 이동(Q3)에 사용한 영어 질의와 시행별 결과를 내려받을 수 있습니다. 웹페이지에서 같은 질의와 시드로 정책을 바꾸며 주행 경로와 시간별 관측 범위를 비교할 수 있습니다.

*ROSE-Nav Data contains English navigation queries, scored trials, performance metrics and replay trajectories for five policies in two simulated homes. These are research experiments on two development environments from the [CMU VLN Challenge](https://www.ai-meets-autonomy.com/cmu-vln-challenge).*

[![ROSE-Nav Data와 실내 주행 경로](preview.png)](https://kante2.github.io/rose-nav-data/?lang=ko)

**2026-12-23 16:57 KST · 질의당 시드 5개** · 1,500회를 모두 채점했으며, 모든 질의와 시드가 다섯 정책에 공통입니다. [시드 현황 확인](https://kante2.github.io/rose-nav-data/evaluation.html?lang=ko#all)

[통합 · HB1 · HB2 결과표](https://kante2.github.io/rose-nav-data/evaluation.html?lang=ko&layout=homes&weight=question#all) · [논문용 PDF, Excel, LaTeX](https://kante2.github.io/rose-nav-data/?lang=ko#tables)

API 호출 오류가 기록된 21회는 같은 환경, 질의, 정책, 시드로 다시 실행했습니다. 성공 여부와 관계없이 21회 모두 기존 시행 ID에 새 결과를 반영했습니다. [교체 전 데이터](https://github.com/kante2/rose-nav-data/tree/d249ed754640bf8f1a4d5288553473460d7cbb7b)도 확인할 수 있습니다.

Q1의 **정확도 (Acc.)**는 개수를 정확히 맞힌 시행의 비율입니다. Q2·Q3의 **성공률 (SR)**은 600초 안에 과제를 성공적으로 완료한 시행의 비율입니다. 웹 표와 주행 재생, 논문용 표는 같은 성공 판정 기준을 사용합니다.

- **Q2**는 제출한 위치가 정답이거나 허용된 정답 물체 중 하나의 중심에서 수평 거리 2m 이내이면 성공입니다.
- **Q3**는 두 단계를 순서대로 완료해야 합니다. 각 단계에서 로봇이 해당 목표 물체의 바닥 투영 영역까지 2m 이내로 접근해야 합니다.

결과표의 CSV에는 각 지표의 반올림 전 평균과 질의 간 표본 표준편차가 있습니다. 원본 데이터에서 같은 결과를 확인하려면 `metrics.csv`에서 `criterion=near`를 선택하고 `trials.csv`에서는 Q2·Q3의 `s_near`를 사용합니다.

## ROSE-Nav R2 파라미터 민감도

[설정별 비교](https://kante2.github.io/rose-nav-data/sensitivity.html?lang=ko) · [물체 가중치 λ](https://kante2.github.io/rose-nav-data/sensitivity.html?lang=ko&factor=lambda) · [지도 해상도](https://kante2.github.io/rose-nav-data/sensitivity.html?lang=ko&factor=grid) · [요약 CSV](./data/sensitivity_summary.csv) · [시행별 CSV](./data/sensitivity_trials.csv)

질의 12개, 시드 3·4, 설정 10개로 총 240회를 진행했습니다. R2 기준값은 λ = 5, α_room = 0.7, α_view = 45°, 지도 해상도 0.20 m입니다. 한 번에 한 값만 바꿨습니다. 물체 가중치는 λ = 3·5·7·10을 비교했습니다. λ = 10과 지도 해상도 0.15 m, 0.25 m는 후속 실험에서 수집했습니다. 모든 비교에서 같은 기준 시행 24회를 사용했습니다. 민감도 실험은 메인 평가와 별도로 집계했습니다.

요약표 90행은 전체와 각 홈별 결과입니다. `scope`가 `all`인 30행이 통합 결과입니다. 두 CSV의 `setting`은 설정을 나타내며 시행은 `setting`, `question_id`, `seed`로 구분합니다. Q1은 수량 추정 정확도, Q2와 Q3은 본 평가와 같은 기준의 최종 SR을 사용합니다. 민감도 실험의 `ofc_pct`와 `auc`는 높이를 반영합니다. `_sd`는 질의별 평균 간 표본 표준편차입니다. `delta_pp`는 기준 대비 정답률 또는 SR의 변화량(%p), `gained`와 `lost`는 같은 질의·시드에서 실패가 성공으로, 성공이 실패로 바뀐 횟수입니다.

전체 환경에서 설정별로 과제당 8회이므로 시행 하나가 12.5%p에 해당합니다. 일부 질의 후보는 R2로 사전 선별했습니다. 관찰된 차이는 두 개발 환경의 표본에 한정해 해석하세요.

## 데이터 파일

| 다운로드 | 행 단위 | 주요 열 |
| --- | --- | --- |
| [questions.csv](https://kante2.github.io/rose-nav-data/data/questions.csv) | 환경과 과제별 질의 60개 | question_id, tag, scene, task, query, trials, common_trials |
| [trials.csv](https://kante2.github.io/rose-nav-data/data/trials.csv) | 채점된 시행 1,500회 | id, question_id, policy, seed, common, 과제별 결과 |
| [metrics.csv](https://kante2.github.io/rose-nav-data/data/metrics.csv) | 9개 집계 범위와 2개 성공 기준의 지표 3,510행 | scope, weighting, criterion, task, policy, metric, mean, seed_sd, valid_groups, question_sd |

세 파일은 UTF-8 CSV입니다. questions와 trials는 question_id로 결합합니다. 버전이나 환경이 다르면 동일 문장도 별도 질의로 셉니다. 서로 다른 영어 문장은 59개입니다. 빈 값은 해당 사항이 없거나 계산에 필요한 정보가 없는 경우입니다. 0은 유효한 값입니다.

같은 조건으로 결과를 재현하려면 다운로드한 [데이터 버전의 커밋](https://github.com/kante2/rose-nav-data/commits/main/)을 기록해 두세요. [프로젝트 저장소](https://github.com/kante2/ROSE_Nav)의 각 버전은 `rose-nav-data` 서브모듈에 해당 데이터 커밋을 기록합니다. 동기화가 끝나기 전까지 프로젝트 홈페이지에는 직전 버전이 보일 수 있습니다.

## 실험 구성

| 환경 | 버전 | Q1 수량 추정 | Q2 물체 찾기 | Q3 순차 이동 | 질의 합계 | 채점 시행 | 공통 시행 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home Building 1 | v38 + v48 | 10 | 10 | 10 | **30** | 750 | 750 |
| Home Building 2 | v39 + v49 | 10 | 10 | 10 | **30** | 750 | 750 |
| **전체** | | **20** | **20** | **20** | **60** | **1,500** | **1,500** |

<details>
<summary>버전별 상세 보기</summary>

| 환경 | 버전 | Q1 | Q2 | Q3 | 질의 합계 | 채점 시행 | 공통 시행 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Home Building 1 | v38 | 4 | 6 | 5 | 15 | 375 | 375 |
| Home Building 1 | v48 | 6 | 4 | 5 | 15 | 375 | 375 |
| Home Building 2 | v39 | 6 | 6 | 6 | 18 | 450 | 450 |
| Home Building 2 | v49 | 4 | 4 | 4 | 12 | 300 | 300 |

</details>

- 정책은 SysNav, Frontier, Room, Hull, ROSE-Nav R2입니다. 데이터 파일에서 ROSE-Nav R2는 room_hull_R2로 표기합니다.
- 모든 질의에 시드 0~4를 사용했습니다. **신규 질의는 ROSE-Nav 예비 실험에서 선별했습니다.** v48·v49는 시드 3·4부터 평가한 뒤 시드 0~2를 보충했습니다. 시드 0·1과 일부 질의의 시드 2는 선별에도 사용했습니다. 예비 실행 기록은 집계에서 제외합니다. 정책 간 비교를 해석할 때 이 선별 과정을 고려하세요. 기존 질의와 신규 질의는 각각 base, added로 따로 비교할 수 있습니다.
- **홈빌딩 1 v48 추가분**은 욕실 세면대 수량, 벽걸이 에어컨이 있는 침실의 화분 수량, 욕실 세면대에서 두 침실 중 한 곳의 화분까지 이동하는 질의입니다. `trials.csv`에서 `question_id`가 `v48-q1-59`, `v48-q1-60`, `v48-q3-61`인 행을 선택하면 세 질의의 시행을 확인할 수 있습니다.
- **Q2 질의 선정**에서 두 환경 모두 기존 질의 6개와 신규 질의 4개를 사용했습니다. 결과 확인 후 v39의 커피 테이블 위 주전자 질의 1개를 모든 정책과 시드에서 제외했습니다. 이 질의는 25회 모두 성공했고 평균 완료 시간은 18.78초로 홈빌딩 2의 Q2 중 가장 짧았습니다. 기존 재생 링크를 보존하기 위해 제외한 질의의 ID `v39-q2-24`는 재사용하지 않습니다.
- 개별 버전은 시드별 평균과 표본 표준편차를 제공합니다. 통합 범위는 다섯 정책 모두에서 채점된 환경·과제·질의·시드 조합만 사용합니다. trials.csv에서 common이 True인 행을 고르면 됩니다. 질의마다 같은 가중치를 주고, 조건부 지표는 분자와 분모에 같은 시행 가중치를 적용합니다. 이번 공개본은 모든 시행이 공통 조건을 충족합니다.
- 이 자료는 두 개발 환경에서 수행한 자체 연구 결과입니다. 다른 환경과 공식 대회 평가로 일반화할 때는 추가 검증이 필요합니다.

## 평균과 표준편차

통합 표는 **평균 ± 질의 간 표준편차**를 표시합니다. 같은 환경과 과제의 한 질의에 대해 공통 시드의 결과를 모아 지표값 하나를 구합니다. 각 질의의 지표값을 한 번씩 사용해 표본 표준편차를 계산합니다. 개별 버전은 시드별 지표값의 표본 표준편차를 표시합니다.

| 집계 방식 | CSV의 weighting | 표준편차 열 | valid_groups |
| --- | --- | --- | --- |
| 통합 기본값 | question | question_sd | 유효한 질의 수 |
| 개별 버전 기본값 | seed | seed_sd | 유효한 시드 수 |

해당 지표의 평균을 표시할 수 있고 유효한 값이 두 개 이상일 때만 표준편차를 제공합니다. 비율의 단위는 평균이 %, 표준편차가 %p입니다. 시간은 초, MAE는 개수입니다. AT, MAE, 조건부 SR은 조건을 충족한 시행을 기준으로 기존 평균을 유지합니다. 이 지표들의 질의 간 표준편차는 각 질의에서 구한 유효한 조건부 지표값의 산포를 나타냅니다.

## 시행별 열과 평가 기준

| 열 | 의미 |
| --- | --- |
| gt, pred, valid_response, correct, abs_err, tau | Q1 정답 수량, 응답 수량, 응답 유효 여부, 정답 여부, 절대 오차, 응답 시간(초)입니다. 정확도는 제출한 수량으로 채점하며, 지정된 방에서 물체를 검출했는지는 별도로 판정하지 않습니다. 미응답·무효 응답의 시간은 600초로 처리합니다. |
| s_near, s_strict | Q2·Q3의 600초 내 성공 여부입니다. near는 2m 이내의 근접 성공을 포함하며 strict는 기존 정답 판정만 반영합니다. |
| path_length_m, elapsed_s | Q2·Q3 이동 거리(m)와 경과 시간(초)입니다. 성공한 시행만 AT에 반영합니다. |
| loc, distance | Q2에서 600초 이내 최초 제출 위치의 0.5m 이내 성공 여부와 가장 가까운 허용 물체 중심까지의 3D 거리(m)입니다. |
| first_near, first_strict, entry | Q3 첫 단계 성공 여부와 첫 목표 방 진입 시간(초)입니다. 방 밖에서 출발한 시행만 진입 시간을 평가하고 미진입은 600초입니다. |
| ofc_pct | 전체 저장 경로와 모든 정답 후보로 계산한 기존 OFC입니다. |
| coverage, auc | 기존 R 평가의 2D OFC(T)와 정규화한 AUC입니다. |
| planar_coverage, planar_auc | 높이 반영 평가와 동일한 정답 물체 목록을 사용한 2D OFC(T)와 AUC입니다. |
| height_coverage, height_auc | 카메라와 물체의 높이를 반영한 OFC(T)와 AUC입니다. |

### Q3 순차 이동

기본 표의 **최종 SR**은 두 목표에 순서대로 도달한 비율입니다. [Q3 단계별 분석](https://kante2.github.io/rose-nav-data/?lang=ko&stat=steps#results)과 확장 평가표의 같은 이름을 가진 펼침 항목에서 첫 목표 방 진입 시간, 1단계 성공률과 조건부 성공률을 볼 수 있습니다. 조건부 성공률은 첫 목표에 도달한 시행 중 두 번째 목표까지 성공한 비율입니다. `metrics.csv`의 지표명은 각각 `Entry`, `First`, `Conditional`입니다.

### 관측 기회 해석

OFC(T)는 제한 시간 안에 관측 기회가 있었던 목표 물체의 외곽점 비율입니다. AUC는 이 비율의 시간 평균으로, 같은 범위를 더 일찍 관측할수록 커집니다. 모두 0~100 단위입니다. Q1·Q2는 탐사 구간 최대 420초, Q3는 두 단계 합산 최대 600초를 사용합니다. 여러 정답 중 하나를 허용하면 각 평가 방식에서 단계별로 AUC가 가장 큰 후보를 골라 OFC(T)도 계산합니다. 실제 제출한 물체와 다를 수 있습니다.

**높이의 영향은 동일 GT의 2D 값과 높이 반영 값을 비교해 해석합니다.** 두 방식 모두 Home Building 2의 빨간 베개 질의 25회에 물체 ID 85와 213을 사용합니다. 기존 R의 2D 값은 이 물체 ID가 누락돼 해당 시행에서 비어 있습니다. 과제의 성공 판정은 그대로 유지했습니다.

2D 방식은 높이 0.35~0.80m의 점군을 평면에 투영합니다. 높이 반영 방식은 카메라 높이 0.85m에서 물체 중심 높이의 외곽점까지 시선을 잇습니다. 5cm 격자의 중간 칸에 구조 벽이 있거나 시선 높이 ±5cm 이내에 점군이 있으면 시선이 차단됩니다. 이 보조 지표는 저장된 경로에서 기하학적 관측 기회를 추정합니다. 카메라의 수직 시야각은 별도로 검사하지 않으며, 실제 영상에서의 가시성이나 물체 검출을 보장하지 않습니다. 자세한 산식은 확장 평가표의 **계산 기준**에서 확인할 수 있습니다.

## 주행 경로

[주행 재생](https://kante2.github.io/rose-nav-data/?lang=ko#replay)에서 과제, 시드, 정책을 선택하고 **경로 CSV**를 누르면 상대 시각(초)과 평면 좌표(m)를 받습니다. 웹페이지의 분홍 점은 재생 위치, 흰 점은 출발 위치입니다. 위치 표본의 마지막 시각은 실제 응답·완료 시각과 다를 수 있습니다.

시각화용 routes 폴더에는 질의별 JSON이 있습니다. 시행 id에 대응하는 각 표본은 [상대 시각(0.01초), x(cm), y(cm)]이며 정지 구간에서는 양 끝 표본을 유지합니다. data/evaluation.json의 curve(기존 R), planar_curve(동일 GT의 2D), height_curve(높이 반영)는 [시간(초), 관측 비율 증가량(%p)]을 기록합니다. planar_curve가 생략된 시행은 curve와 동일합니다. 지도는 두 홈빌딩의 실내 점군을 시각화용으로 축소한 것입니다.
