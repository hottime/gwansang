frontend/src/
├── components/
│   └── PrivacyBanner.tsx        # 최상단 고정 프라이버시 고지 배너 (원본 이미지 미저장/즉시 파기)
├── pages/
│   ├── S01HomePage.tsx          # 포털 진입 & 프라이버시 고지 (/gwansang)
│   ├── S02CapturePage.tsx       # 카메라 촬영 & 가이드 (/gwansang/capture)
│   ├── S03AnalyzingPage.tsx     # 온디바이스 특징점 추출 & 파기 (/gwansang/analyzing-character)
│   ├── S04CharacterPage.tsx     # 서비스 1: 만화 캐릭터 생성 & 활용 (/gwansang/character)
│   ├── S05ReadingLoadingPage.tsx# 서비스 2 진행: 캐릭터 스캔 & 분석 (/gwansang/reading-loading)
│   ├── S06ResultPage.tsx        # 서비스 2: 관상 결과 리포트 (/gwansang/result)
│   └── S07FeedbackSection.tsx   # 일치도 피드백 & 자가 학습 반영 (/gwansang/feedback)
├── types/
│   └── gwansang.ts              # 특징점 벡터, 캐릭터, 관상 결과, 피드백 타입 정의
├── App.tsx
└── main.tsx