// Internationalization utilities

type Language = "ko" | "en";

const translations = {
  ko: {
    // WelcomeScreen
    appTitle: "study with someone",
    findSomeone: "함께 공부하기",
    welcomeSubtitle: "누군가와 함께 공부하세요",

    // MatchingScreen
    findingSomeone: "매칭 중...",

    // ConnectedScreen
    sendingTo: "전송 중",
    receivingFrom: "수신 중",
    end: "종료",
    cannotSeeVideo:
      "안녕!\n나는 너를 볼 수 없어.\n너의 영상은 나말고\n다른 사람에게 전송되고 있어.",

    // VideoFrame
    waitingForSomeone: "연결 대기 중",
    shareLink: "친구에게 링크를\n공유해보세요!",

    // ResultScreen
    goodJob: "수고하셨습니다!",
    youStudiedFor: "공부 시간",
    goHome: "홈으로",
    retry: "다시 시작",

    // CameraPermissionDialog
    cameraPermissionTitle: "카메라 권한이 필요합니다",
    cameraPermissionMessage:
      "영상 스트리밍을 위해 카메라 접근 권한을 허용해주세요.",
    cameraPermissionHint:
      "브라우저에서 권한을 요청하면 허용해주세요.",
    allowCamera: "허용",
    cancel: "취소",

    // Share
    copyLink: "링크 복사",
    linkCopied: "링크가 복사되었습니다!",

    // Error
    connectionError:
      "서버에 연결하지 못했습니다. 혼자 공부 모드로 진행합니다.",

    // HelpDialog
    helpTitle: "HELP",
    close: "닫기",

    // Help sections
    serviceIntroTitle: "서비스 소개",
    serviceIntroContent:
      "STUDY WITH SOMEONE은 다른 학습자와\n연결되어 함께 공부할 수 있는 플랫폼입니다.",

    howItWorksTitle: "작동 방식",
    notBidirectional: "❌ 1:1 양방향 연결이 아닙니다.",
    circularConnection:
      "✅ 랜덤한 학습자가 보이고,\n또 다른 랜덤한 학습자에게 내 영상이 보입니다.",

    faqTitle: "FAQ",

    videoAudioIssueTitle: "영상/오디오 문제",
    videoAudioIssue1: "카메라/마이크 권한을 확인하세요",
    videoAudioIssue2: "다른 앱이 카메라를 사용 중인지 확인하세요",
    videoAudioIssue3:
      "주소창의 자물쇠 아이콘을 클릭해 권한을 확인하세요",

    connectionIssueTitle: "연결 문제",
    connectionIssue1: "인터넷 연결 안정성을 확인하세요",
    connectionIssue2:
      "방화벽이나 VPN이 단방향 스트리밍을 차단할 수 있습니다",
    connectionIssue3: "페이지를 새로고침하고 다시 시도해보세요",

    usageTitle: "사용 안내",
    usage1: "최소 3명 이상이 필요합니다 (순환 구조 형성)",
    usage2:
      "방을 나가거나 새로 참여하면, 순환 연결이 자동으로 재조정됩니다",
    usage3: "링크를 친구에게 공유하여 함께하세요!",
  },

  en: {
    // WelcomeScreen
    appTitle: "study with someone",
    findSomeone: "FIND SOMEONE",
    welcomeSubtitle: "Study with someone",

    // MatchingScreen
    findingSomeone: "FINDING SOMEONE...",

    // ConnectedScreen
    sendingTo: "SENDING TO",
    receivingFrom: "RECEIVING FROM",
    end: "END",
    cannotSeeVideo:
      "HI! I CAN'T SEE YOUR VIDEO.\n\nYOUR VIDEO IS BEING SENT\nTO ANOTHER PERSON.",

    // VideoFrame
    waitingForSomeone: "WAITING FOR\nSOMEONE",
    shareLink:
      "SHARE THE LINK\nAND INVITE\nYOUR FRIEND!",

    // ResultScreen
    goodJob: "GOOD JOB!",
    youStudiedFor: "YOU STUDIED FOR",
    goHome: "GO HOME",
    retry: "RETRY",

    // CameraPermissionDialog
    cameraPermissionTitle: "Camera Permission Required",
    cameraPermissionMessage:
      "Please allow camera access for video streaming.",
    cameraPermissionHint:
      "Please allow it when your browser asks for permission.",
    allowCamera: "Allow Camera",
    cancel: "Cancel",

    // Share
    copyLink: "COPY LINK",
    linkCopied: "Link copied!",

    // Error
    connectionError:
      "Failed to connect to the server. Entering solo study mode.",

    // HelpDialog
    helpTitle: "HELP",
    close: "CLOSE",

    // Help sections
    serviceIntroTitle: "SERVICE INFO",
    serviceIntroContent:
      "STUDY WITH SOMEONE is a platform\nthat connects you with other learners\nto study together.",

    howItWorksTitle: "HOW IT WORKS",
    notBidirectional: "❌ NOT a 1:1 bidirectional connection.",
    circularConnection:
      "✅ You see a random learner,\nand another random learner sees your video.",

    faqTitle: "FAQ",

    videoAudioIssueTitle: "VIDEO / AUDIO ISSUES",
    videoAudioIssue1: "Check camera/microphone permissions",
    videoAudioIssue2: "Check if another app is using the camera",
    videoAudioIssue3:
      "Click the padlock icon in the address bar\nto check permissions",

    connectionIssueTitle: "CONNECTION ISSUES",
    connectionIssue1: "Check internet connection stability",
    connectionIssue2:
      "Firewall or VPN may block one-way streaming",
    connectionIssue3: "Refresh the page and try again",

    usageTitle: "USAGE",
    usage1:
      "At least 3 people are required\n(to form a circular connection)",
    usage2:
      "Circular connection automatically adjusts\nwhen someone leaves or joins",
    usage3: "Share the link with your friends!",
  },
};

// Detect browser language
export function detectLanguage(): Language {
  const browserLang = navigator.language.toLowerCase();
  return browserLang.startsWith("ko") ? "ko" : "en";
}

// Get translation
export function useTranslation() {
  const language = detectLanguage();
  return translations[language];
}

export type Translation = typeof translations.ko;