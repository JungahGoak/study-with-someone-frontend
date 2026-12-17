// Internationalization utilities

type Language = "ko" | "en";

const translations = {
  ko: {
    // WelcomeScreen
    appTitle: "study with someone",
    findSomeone: "함께 공부하기",
    welcomeSubtitle: "누군가와 함께 공부하세요",

    // MatchingScreen
    findingSomeone: "함께할 사람을 찾고 있어요...",

    // ConnectedScreen
    sendingTo: "내 화면 공유 중",
    receivingFrom: "상대방 화면",
    end: "공부 마치기",
    cannotSeeVideo: "안녕!\n",

    // VideoFrame
    waitingForSomeone: "함께할 사람을\n기다리는 중",
    shareLink: "친구를 초대해보세요!",

    // ResultScreen
    goodJob: "오늘도 잘 하셨어요!",
    youStudiedFor: "공부 시간",
    goHome: "처음으로",
    retry: "다시 시작",

    // CameraPermissionDialog
    cameraPermissionTitle: "카메라 접근을 허용해주세요",
    cameraPermissionMessage:
      "함께 공부하려면 카메라가 필요해요.",
    cameraPermissionHint:
      "브라우저에서 권한을 요청하면 허용을 눌러주세요.",
    allowCamera: "허용하기",
    cancel: "취소",

    // Share
    copyLink: "링크 복사",
    linkCopied: "링크가 복사되었습니다!",

    // ViewerCount
    currentUsers: "접속자",
    users: "명",
    refreshCount: "새로고침",

    // CapacityExceeded
    capacityExceededTitle: "지금은 들어갈 수 없어요.",
    capacityExceededMessage: "{} 명만 들어올 수 있어요.",
    capacityExceededClose: "닫기",

    // Error
    connectionError:
      "연결이 종료됐어요. 다시 시도해 주세요.",
    filterError: "필터 오류로 영상 송출을 멈췄어요. 필터를 끄면 원본 영상이 전송됩니다.",

    // Filters
    sunglassesFilter: "선글라스",
    aiLoading: "AI 분석 중...",

    // HelpDialog
    helpTitle: "HELP",
    close: "닫기",

    // Help sections
    serviceIntroTitle: "서비스 소개",
    serviceIntroContent:
      "1:1 스터디 방송의 스트리머이자 시청자가 되어보세요.\nSTUDY WITH SOMEONE은 나만의 스터디 스트리머와\n시청자를 매칭하는 서비스예요.",

    howItWorksTitle: "작동 방식",
    notBidirectional: "❌ 나와 상대방이 서로를 볼 수 없어요.",
    circularConnection:
      "✅ 나는 누군가의 화면을 보고,\n또 다른 누군가는 나의 화면을 봐요.",

    faqTitle: "FAQ",

    videoAudioIssueTitle: "영상이 안 보여요",
    videoAudioIssue1: "카메라 권한이 허용되어 있는지 확인해주세요",
    videoAudioIssue2: "다른 앱이 카메라를 사용 중일 수 있어요",
    videoAudioIssue3:
      "주소창의 자물쇠 아이콘을 눌러 권한을 다시 확인해보세요",

    connectionIssueTitle: "연결이 안 돼요",
    connectionIssue1: "인터넷 연결이 안정적인지 확인해주세요",
    connectionIssue2:
      "방화벽이나 VPN이 연결을 막고 있을 수 있어요",
    connectionIssue3: "페이지를 새로고침하고 다시 시도해보세요",

    usageTitle: "이용 안내",
    usage1: "접속자가 없으면 매칭되지 않을 수 있어요",
    usage2:
      "누군가 나가거나 새로 들어오면, 연결이 자동으로 다시 맞춰져요",
    usage3: "친구에게 링크를 공유해서 함께해보세요!",
  },

  en: {
    // WelcomeScreen
    appTitle: "study with someone",
    findSomeone: "FIND SOMEONE",
    welcomeSubtitle: "Study with someone",

    // MatchingScreen
    findingSomeone: "LOOKING FOR A STUDY BUDDY...",

    // ConnectedScreen
    sendingTo: "SHARING MY SCREEN",
    receivingFrom: "THEIR SCREEN",
    end: "FINISH",
    cannotSeeVideo:
      "HI! I CAN'T SEE\nYOUR SCREEN.\n\nMY SCREEN IS BEING\nSHARED WITH\nSOMEONE ELSE.",

    // VideoFrame
    waitingForSomeone: "LOOKING FOR\nSOMEONE",
    shareLink: "INVITE A FRIEND\nTO JOIN!",

    // ResultScreen
    goodJob: "GREAT WORK TODAY!",
    youStudiedFor: "TODAY'S FOCUS TIME",
    goHome: "HOME",
    retry: "RETRY",

    // CameraPermissionDialog
    cameraPermissionTitle: "Allow Camera Access",
    cameraPermissionMessage:
      "We need your camera to study together.",
    cameraPermissionHint:
      "Tap 'Allow' when your browser asks for permission.",
    allowCamera: "Allow",
    cancel: "Cancel",

    // Share
    copyLink: "COPY LINK",
    linkCopied: "Link copied!",

    // ViewerCount
    currentUsers: "Online:",
    users: "",
    refreshCount: "Refresh",

    // CapacityExceeded
    capacityExceededTitle: "지금은 들어갈 수 없어요.",
    capacityExceededMessage: "{} 명만 들어올 수 있어요.",
    capacityExceededClose: "닫기",

    // Error
    connectionError:
      "Connection ended. Please try again.",
    filterError: "Video paused because the filter failed. Turning it off will send unfiltered video.",

    // Filters
    sunglassesFilter: "SUNGLASSES",
    aiLoading: "AI LOADING...",

    // HelpDialog
    helpTitle: "HELP",
    close: "CLOSE",

    // Help sections
    serviceIntroTitle: "ABOUT",
    serviceIntroContent:
      "STUDY WITH SOMEONE lets you study\nalongside strangers — no talking,\njust focused together.",

    howItWorksTitle: "HOW IT WORKS",
    notBidirectional: "❌ You and your viewer can't see each other.",
    circularConnection:
      "✅ You watch someone study,\nand someone else watches you.",

    faqTitle: "FAQ",

    videoAudioIssueTitle: "Video not showing?",
    videoAudioIssue1: "Make sure camera permission is allowed",
    videoAudioIssue2: "Another app might be using your camera",
    videoAudioIssue3:
      "Click the padlock in the address bar\nto review permissions",

    connectionIssueTitle: "Can't connect?",
    connectionIssue1: "Check your internet connection",
    connectionIssue2:
      "A firewall or VPN may be blocking the stream",
    connectionIssue3: "Refresh the page and try again",

    usageTitle: "TIPS",
    usage1: "At least 3 people are needed for it to work",
    usage2:
      "Connections auto-adjust\nwhen someone leaves or joins",
    usage3: "Share the link to invite your friends!",
  },
};

// Detect browser language
export function detectLanguage(): Language {
  const browserLang = navigator.language.toLowerCase();
  return browserLang.startsWith("ko") ? "ko" : "en";
}

// Get translation
export function getTranslation() {
  const language = detectLanguage();
  return translations[language];
}

export type Translation = typeof translations.ko;