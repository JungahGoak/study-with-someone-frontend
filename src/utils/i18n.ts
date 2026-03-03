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
    allowCamera: "허용",
    cancel: "취소",

    // AvatarModeDialog
    avatarModeTitle: "아바타 모드를 사용하시겠어요?",
    avatarModeDescription: "아바타 모드를 활성화하면 통화 중 영상 속 사람이 픽셀 캐릭터로 표시됩니다.",
    useAvatarMode: "아바타 모드 사용",
    startCall: "통화 시작",
    
    // ConnectedScreen labels
    me: "나",
    someone: "상대방",
    cannotSeeVideo: "상대방은 내\n영상을 볼 수 없어요.\n\n내 영상은\n다른 사람에게\n전송됩니다.",
    cameraPermissionWarning: "브라우저가\n권한을 요청하면\n허용해주세요",

    // Avatar controls
    showMeAsAvatar: "내 모습을 아바타로 표시",
    showOtherAsAvatar: "상대방을 아바타로 보기",

    // HelpDialog
    helpTitle: "HELP",
    close: "CLOSE",

    // Help sections
    serviceIntroTitle: "서비스 소개",
    serviceIntroContent:
      "STUDY WITH SOMEONE 은 다른 학습자와\n연결되어, 함께 공부할 수 있는 플랫폼입니다.",

    howItWorksTitle: "작동 방식",
    notBidirectional: "❌ 1:1 양방향이 아닙니다.",
    circularConnection:
      "✅ 랜덤한 학습자가 보이고,\n또다른 랜덤한 학습자에게 내 영상이 보입니다.",

    faqTitle: "FAQ",

    videoAudioIssueTitle: "영상/오디오 문제",
    videoAudioIssue1: "카메라/마이크 권한 확인",
    videoAudioIssue2: "다른 앱이 카메라를 사용 중인지 확인",
    videoAudioIssue3:
      "주소창의 자물쇠 아이콘을 클릭해 권한을 확인하세요",

    connectionIssueTitle: "연결 문제",
    connectionIssue1: "인터넷 연결 안정성 확인",
    connectionIssue2:
      "방화벽이나 VPN이 단방향 스트리밍을 차단할 수 있음",
    connectionIssue3: "페이지를 새로고침하고 다시 시도해보세요",

    usageTitle: "사용 관련",
    usage1: "최소 3명 이상이 필요합니다 (순환 구조 형성)",
    usage2:
      "방을 나가거나 새로 참여하면\n자동으로 순환 연결 재조정",
    usage3: "링크를 친구에게 공유하여 함께하세요!",
  },
  en: {
    // WelcomeScreen
    appTitle: "study with someone",
    findSomeone: "FIND SOMEONE",
    welcomeSubtitle: "Study together with someone",

    // MatchingScreen
    findingSomeone: "FINDING SOMEONE...",

    // ConnectedScreen
    sendingTo: "SENDING TO",
    receivingFrom: "RECEIVING FROM",
    end: "END",

    // VideoFrame
    waitingForSomeone: "WAITING FOR\nSOMEONE",
    shareLink: "SHARE THE LINK\nAND MAKE YOUR FRIEND\nSOMEONE!",

    // ResultScreen
    goodJob: "GOOD JOB!",
    youStudiedFor: "you studied for",
    goHome: "GO HOME",
    retry: "RETRY",

    // CameraPermissionDialog
    cameraPermissionTitle: "Camera Permission Required",
    cameraPermissionMessage:
      "Please allow camera access for video streaming.",
    allowCamera: "Allow Camera",
    cancel: "Cancel",

    // AvatarModeDialog
    avatarModeTitle: "Use Avatar Mode?",
    avatarModeDescription: "When enabled, people in videos will be displayed as pixel characters during the call.",
    useAvatarMode: "Use Avatar Mode",
    startCall: "START CALL",
    
    // ConnectedScreen labels
    me: "Me",
    someone: "Someone",
    cannotSeeVideo: "I CANNOT SEE\nYOUR VIDEO.\n\nYOUR VIDEO IS\nSENDING TO\nANOTHER PERSON.",
    cameraPermissionWarning: "PLEASE ALLOW\nWHEN BROWSER\nASKS FOR\nPERMISSION",

    // Avatar controls
    showMeAsAvatar: "Show me as avatar",
    showOtherAsAvatar: "Show other as avatar",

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

    videoAudioIssueTitle: "VIDEO/AUDIO ISSUES",
    videoAudioIssue1: "Check camera/microphone permissions",
    videoAudioIssue2:
      "Check if another app is using the camera",
    videoAudioIssue3:
      "Click the padlock icon in the address bar\nto check permissions",

    connectionIssueTitle: "CONNECTION ISSUES",
    connectionIssue1: "Check internet connection stability",
    connectionIssue2:
      "Firewall or VPN may block one-way streaming",
    connectionIssue3: "Refresh the page and try again",

    usageTitle: "USAGE",
    usage1:
      "At least 3 people required\n(to form circular structure)",
    usage2:
      "Circular connection auto-adjusts\nwhen someone leaves or joins",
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