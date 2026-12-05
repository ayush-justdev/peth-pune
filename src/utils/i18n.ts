import type { LanguageCode, LineDefinition, StationRecord } from '../types/peth';

export type NearbyCategoryKey =
  | 'Food'
  | 'ATM'
  | 'Hospital'
  | 'Bus/Auto'
  | 'Heritage'
  | 'Parks'
  | 'Shopping';

export interface UiStrings {
  // Brand & Welcome
  welcomeMicro: string;
  tagline: string;
  loadingApp: string;
  serverErrorTitle: string;
  retryConnection: string;

  // Navigation & Primary Modes
  modeStation: string;
  modeInTrain: string;
  modeExit: string;
  landmarksAbout: string;
  demoLab: string;
  audioFirst: string;
  tourist: string;
  commuter: string;

  // Station Mode
  whereGettingOff: string;
  boardingStation: string;
  destinationStop: string;
  outboundLabel: string;
  inboundLabel: string;
  outboundShort: string;
  inboundShort: string;
  iveBoarded: string;
  iveGotOff: string;
  backToStation: string;
  nextTrain: string;
  interchangeHub: string;
  interchangeStar: string;
  districtCourtTitle: string;
  districtCourtDesc: string;
  districtCourtHubLabel: string;
  preBoardingOrientation: string;
  preBoardingDescPrefix: string;
  preBoardingDescSuffix: string;
  stationPlusCode: string;
  coordinateReference: string;
  corridorRideTime: string;
  primaryLandmark: string;
  googleMaps: string;
  stationPin: string;
  whatsAround: string;
  verifiedCoords: string;
  partiallyVerified: string;
  liveGroundedUnverified: string;
  elevatedStation: string;
  undergroundStation: string;

  // In-Train & Arriving Slidebar
  nextStop: string;
  arrivingPrefix: string;
  pullingIntoPlatform: string;
  passingPrefix: string;
  passingNoStop: string;
  passingCompactBadge: string;
  tunnelModeLabel: string;
  elevatedWindowLabel: string;
  arrivalOrientation: string;
  liveWindowNarration: string;
  verifiedFact: string;
  sourcePrefix: string;
  sourceVerified: string;
  liveGrounded: string;
  imAtStop: string;
  atPrefix: string;
  terminusReached: string;
  remainingLabel: string;
  yourExitStop: string;
  etaLabel: string;
  secUnit: string;
  minUnit: string;
  meterUnit: string;
  kmUnit: string;

  // Audio Deck & Fallback Ladder
  sentenceProgress: string;
  ofWord: string;
  budgetLabel: string;
  wordsUnit: string;
  tier1Live: string;
  tier2Cached: string;
  tier3Station: string;
  tier1Desc: string;
  tier2Desc: string;
  tier3Desc: string;
  timetableSource: string;
  observedOutbound: string;
  nominalTimetable: string;
  offlineTextOnly: string;
  tapToAdvance: string;
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  skipSentence: string;
  captionSizeNormal: string;
  captionSizeXL: string;

  // Then vs Now & Tourist/Commuter Experience
  thenVsNow: string;
  thenLabel: string;
  nowLabel: string;
  flipToNow: string;
  flipToThen: string;
  heritagePassportTitle: string;
  heritagePassportSubtitle: string;
  discoveredCountPrefix: string;
  discoveredCountSuffix: string;
  stampDiscovered: string;
  commuterGuideTitle: string;
  commuterGuideSubtitle: string;
  commuterFastExit: string;
  commuterInterchangeNote: string;
  commuterDirectCorridorNote: string;
  hopTrackerLabel: string;
  expandHistory: string;
  hideHistory: string;

  // Window Camera & Grounded Q&A
  askWhatYouSee: string;
  askWhatYouSeeTitle: string;
  searchMapsGrounded: string;
  askPlaceholder: string;
  askBtn: string;
  askEmptyError: string;
  groundingLoading: string;
  captureFrameBtn: string;
  clearPhoto: string;
  cameraUnavailable: string;
  cameraDenied: string;
  networkDropped: string;

  // Receipts Modal
  verifiedReceipts: string;
  receiptsBtn: string;
  receiptsTitle: string;
  receiptsSubtitle: string;
  receiptsPlaceholder: string;
  compareLive: string;
  comparing: string;
  groundedTitle: string;
  ungroundedTitle: string;
  clickableReceipts: string;
  verifiedLocalPack: string;
  ungroundedWarning: string;
  receiptsPresets: string[];

  // Route Track
  operationalCount: string;
  passThroughCount: string;
  noStopShort: string;
  exitShort: string;
  tierShortPrefix: string;

  // Exit Mode
  aroundStation: string;
  postExitGuide: string;
  walkingRadius: string;
  exitSearchPlaceholder: string;
  exitSearchBtn: string;
  exitSearchEmptyError: string;
  groundedExitOrientation: string;
  scanningNearby: string;
  listenBtn: string;
  walkBtn: string;
  mapsSource: string;
  openNow: string;
  closedNow: string;
  touristExitHighlight: string;
  commuterExitHighlight: string;
  categories: Record<NearbyCategoryKey, string>;

  // Landmarks Strip & About Modal
  landmarksStripTitle: string;
  viewAllLandmarks: string;
  landmarksModalTitle: string;
  landmarksModalSubtitle: string;
  nearestMetroLabel: string;
  verifiedReference: string;
  replayMetroIntro: string;
  aboutFooterBtn: string;
  attribution: string;

  // 3D Opening Intro
  skipIntro: string;
  introPhase1: string;
  introPhase2: string;
  introPhase3: string;
  introPhase4: string;
  introHeadline: string;
  introSubline: string;
  introLedText: string;

  // Demo Lab Drawer
  demoLabTitle: string;
  demoLabSubtitle: string;
  demoSectionMode: string;
  demoAutoGps: string;
  demoSectionSpeed: string;
  demoSpeedStation: string;
  demoSpeedTrain: string;
  demoSectionEta: string;
  demoSectionResilience: string;
  demoOfflineToggle: string;
  demoTunnelToggle: string;
  demoSectionPassThrough: string;
  demoClear: string;
  demoPassThroughTag: string;
  demoSectionJump: string;
  demoSectionQuick: string;
  demoOn: string;
  demoOff: string;
  // Brand, Logos, Camera & Auto-GPS
  wordmark: string;
  puneMetroLabel: string;
  pmcLabel: string;
  enableCamera: string;
  cameraLiveBadge: string;
  askShortBtn: string;
  autoGpsActive: string;
  autoTrackingNote: string;
  gpsLocating: string;
  gpsEnable: string;
  gpsDenied: string;
  gpsUnavailable: string;
  gpsRefresh: string;
  gpsLiveLabel: string;
  gpsFromStation: string;
}

export const UI_COPY: Record<LanguageCode, UiStrings> = {
  en: {
    welcomeMicro: 'पुणेकरांचे स्वागत आहे · Welcome aboard PETH',
    tagline: 'Place Explainer for Transit & Heritage',
    loadingApp: 'Loading Pune Metro corridors & verified heritage packs...',
    serverErrorTitle: 'Unable to connect to PETH server',
    retryConnection: 'Retry Connection',

    modeStation: 'Station',
    modeInTrain: 'In-Train',
    modeExit: 'Exit',
    landmarksAbout: 'Landmarks',
    demoLab: 'Demo Lab',
    audioFirst: 'Audio-First',
    tourist: 'Tourist',
    commuter: 'Commuter',

    whereGettingOff: 'Where are you getting off?',
    boardingStation: 'Boarding Station',
    destinationStop: 'Destination Stop',
    outboundLabel: 'Outbound · Maan → District Court',
    inboundLabel: 'Inbound · District Court → Maan',
    outboundShort: 'Outbound',
    inboundShort: 'Inbound',
    iveBoarded: "I've Boarded",
    iveGotOff: "I've Got Off",
    backToStation: 'Station Mode',
    nextTrain: 'Next train',
    interchangeHub: '3-Line Interchange Hub',
    interchangeStar: '★ 3-Line Interchange',
    districtCourtTitle: 'District Court 3-Line Convergence',
    districtCourtDesc:
      'Transfer directly between Hinjawadi IT Park, PCMC–Swargate Underground, and Vanaz–Ramwadi East–West corridors under one civic atrium.',
    districtCourtHubLabel: 'District Court Hub',
    preBoardingOrientation: 'Pre-Boarding Orientation',
    preBoardingDescPrefix: 'Preview walking routes, PMPML feeder buses, food, and heritage around',
    preBoardingDescSuffix: 'before boarding or right after exit.',
    stationPlusCode: 'Station Plus Code',
    coordinateReference: 'Coordinate Reference',
    corridorRideTime: 'Corridor Ride Time',
    primaryLandmark: 'Primary Station Landmark',
    googleMaps: 'Google Maps',
    stationPin: 'Station Pin',
    whatsAround: "What's around this station",
    verifiedCoords: 'Coordinates Verified',
    partiallyVerified: 'Partially Verified',
    liveGroundedUnverified: 'Live-grounded, not pre-verified',
    elevatedStation: 'Elevated Station',
    undergroundStation: 'Underground Station',

    nextStop: 'Next Stop',
    arrivingPrefix: 'Arriving',
    pullingIntoPlatform: 'Pulling into platform • Doors opening',
    passingPrefix: 'Passing',
    passingNoStop: 'Opening Soon — No Stop',
    passingCompactBadge: 'No Stop',
    tunnelModeLabel: 'Tunnel Mode · Timetable Paced',
    elevatedWindowLabel: 'Elevated Window',
    arrivalOrientation: 'Arrival Orientation',
    liveWindowNarration: 'Live Window Narration',
    verifiedFact: 'Verified Fact',
    sourcePrefix: 'Source',
    sourceVerified: 'Source Verified',
    liveGrounded: 'Live Grounded',
    imAtStop: "I'm at Stop...",
    atPrefix: 'At',
    terminusReached: 'Terminus Reached',
    remainingLabel: 'remaining',
    yourExitStop: 'Your Exit Stop',
    etaLabel: 'ETA',
    secUnit: 's',
    minUnit: 'min',
    meterUnit: 'm',
    kmUnit: 'km',

    sentenceProgress: 'Fact',
    ofWord: 'of',
    budgetLabel: 'Budget',
    wordsUnit: 'words',
    tier1Live: 'Tier 1: Live Gemini',
    tier2Cached: 'Tier 2: Offline Text',
    tier3Station: 'Tier 3: Station Card',
    tier1Desc: '1. Live Gemini (Voice + Grounded Search/Maps · Pre-cached closing line)',
    tier2Desc: '2. Cached Fact Pack (Large captions · Offline: Text Only · words/3s timer)',
    tier3Desc: '3. Station Card (Zero-network orientation fallback)',
    timetableSource: 'Timetable source',
    observedOutbound: 'Observed outbound stop-time log',
    nominalTimetable: 'Nominal corridor timetable',
    offlineTextOnly: 'Offline: Text Only',
    tapToAdvance: 'Tap to advance',
    play: 'Play',
    pause: 'Pause',
    mute: 'Mute',
    unmute: 'Unmute',
    skipSentence: 'Next Fact',
    captionSizeNormal: 'Normal',
    captionSizeXL: 'XL Text',

    thenVsNow: 'Then vs Now',
    thenLabel: 'तेव्हा · Then',
    nowLabel: 'आता · Now',
    flipToNow: 'Flip to Now',
    flipToThen: 'Flip to Then',
    heritagePassportTitle: 'Pune Heritage Passport',
    heritagePassportSubtitle: 'Collect Pune skyline & corridor icons along your ride',
    discoveredCountPrefix: 'Discovered',
    discoveredCountSuffix: 'Landmarks',
    stampDiscovered: 'Stamped',
    commuterGuideTitle: 'Fastest Exit & Interchange Guide',
    commuterGuideSubtitle: 'High-efficiency transit brief & live hop-time telemetry',
    commuterFastExit: 'Fast Exit Orientation',
    commuterInterchangeNote:
      'Direct 3-line transfer ahead at District Court (Pink Line 3 ↔ Purple Line 1 ↔ Aqua Line 2).',
    commuterDirectCorridorNote:
      'Stay on Pink Line 3 toward your selected destination stop. Feeder buses & autos wait below exit gates.',
    hopTrackerLabel: 'Outbound / Return Hop Timer',
    expandHistory: 'Expand History & Flip Card',
    hideHistory: 'Hide Full History',

    askWhatYouSee: 'Ask about what you see',
    askWhatYouSeeTitle: 'Ask About What You See',
    searchMapsGrounded: 'Search + Maps Grounded',
    askPlaceholder: 'Ask about a landmark, exit, or Puneri misal nearby...',
    askBtn: 'Ask PETH',
    askEmptyError: 'Please type a question about what you see outside or nearby.',
    groundingLoading: 'Grounding with Google Search & Google Maps...',
    captureFrameBtn: 'Capture Frame & Ask PETH',
    clearPhoto: 'Clear photo',
    cameraUnavailable: 'Camera not available in this browser — type a window question below.',
    cameraDenied: 'Camera permission denied — you can still ask any question below.',
    networkDropped: 'Network signal dropped — cached local heritage facts remain available.',

    verifiedReceipts: 'Verified Receipts',
    receiptsBtn: 'Receipts: Grounded vs Ungrounded',
    receiptsTitle: 'Verified Receipts Comparison',
    receiptsSubtitle: 'Side-by-side: Grounded (Google Search + Maps) vs. Ungrounded memory',
    receiptsPlaceholder: 'Ask any Pune history or metro question...',
    compareLive: 'Verify Live',
    comparing: 'Verifying...',
    groundedTitle: 'Grounded ✓ (Search + Maps)',
    ungroundedTitle: 'Ungrounded ⚠ (No Tools)',
    clickableReceipts: 'Sources & Receipts',
    verifiedLocalPack: 'Verified against Pune Metro local knowledge pack.',
    ungroundedWarning:
      'No Search or Maps verification — unverified memory output may hallucinate local Pune details.',
    receiptsPresets: [
      'Which Pink Line Pune Metro stations between Balewadi Phata and District Court are currently pass-through (no stop)?',
      'How far is Metro Bhavan and Shaniwar Wada from District Court Metro Station in Pune?',
      'What stood at Savitribai Phule Pune University Main Building before 1949?',
    ],

    operationalCount: 'Operational',
    passThroughCount: 'Pass-through',
    noStopShort: 'No stop',
    exitShort: 'Exit',
    tierShortPrefix: 'Tier',

    aroundStation: 'Around',
    postExitGuide: 'Post-Exit Walking Guide',
    walkingRadius: 'Walking Radius',
    exitSearchPlaceholder: 'Try: vegetarian lunch or Puneri misal near me...',
    exitSearchBtn: 'Search',
    exitSearchEmptyError: 'Enter something to search around this exit.',
    groundedExitOrientation: 'Grounded Exit Orientation',
    scanningNearby: 'Scanning verified places around this exit...',
    listenBtn: 'Listen',
    walkBtn: 'Walk',
    mapsSource: 'Maps Source',
    openNow: 'Open Now',
    closedNow: 'Closed',
    touristExitHighlight: 'Tourist Mode · Heritage & Local Food Priority',
    commuterExitHighlight: 'Commuter Mode · Fast Last-Mile Transit & ATM Priority',
    categories: {
      Food: 'Food',
      ATM: 'ATM',
      Hospital: 'Hospital',
      'Bus/Auto': 'Bus/Auto',
      Heritage: 'Heritage',
      Parks: 'Parks',
      Shopping: 'Shopping',
    },

    landmarksStripTitle: 'Pune Heritage Landmarks · Tap for Verified History',
    viewAllLandmarks: 'View all 5 →',
    landmarksModalTitle: 'Pune Heritage Landmarks & About PETH',
    landmarksModalSubtitle: 'Tap any of the 5 skyline icons from the 3D Metro intro',
    nearestMetroLabel: 'Nearest Metro',
    verifiedReference: 'Verified Reference',
    replayMetroIntro: 'Replay 3D Metro Intro',
    aboutFooterBtn: 'About PETH & Heritage Sources',
    attribution:
      'Data and map references: Maha-Metro, PMC. PETH is an independent hackathon project.',

    skipIntro: 'Skip →',
    introPhase1: '01 · 3D Metro Arriving',
    introPhase2: '02 · Doors Opening',
    introPhase3: '03 · Entering Coach',
    introPhase4: '04 · Pune Heritage Skyline',
    introHeadline: 'PETH',
    introSubline: 'Place Explainer for Transit & Heritage',
    introLedText: 'PETH • पुणे मेट्रो',

    demoLabTitle: 'Judge Demo Lab',
    demoLabSubtitle: 'Indoor live judging simulator',
    demoSectionMode: '1. State Machine Mode',
    demoAutoGps: 'Auto GPS',
    demoSectionSpeed: '2. Simulated Train Speed',
    demoSpeedStation: '0 km/h (Station)',
    demoSpeedTrain: '38 km/h (In-Train)',
    demoSectionEta: '3. Scrub Next-Stop ETA',
    demoSectionResilience: '4. Resilience & Tunnel Modes',
    demoOfflineToggle: 'Simulate Offline / Signal Drop',
    demoTunnelToggle: 'Simulate Underground Tunnel Mode',
    demoSectionPassThrough: '5. Trigger Pass-Through Anchor (No Stop)',
    demoClear: 'Clear',
    demoPassThroughTag: 'Pass-through',
    demoSectionJump: '6. Jump to Operational Stop',
    demoSectionQuick: 'Quick Judge Actions',
    demoOn: 'ON',
    demoOff: 'OFF',

    wordmark: 'PETH',
    puneMetroLabel: 'Pune Metro',
    pmcLabel: 'PMC',
    enableCamera: 'Enable Camera',
    cameraLiveBadge: 'Live View',
    askShortBtn: 'Ask',
    autoGpsActive: 'Auto GPS',
    autoTrackingNote: 'Automatic GPS & Maps corridor tracking active',
    gpsLocating: 'Locating GPS...',
    gpsEnable: 'Enable Live GPS',
    gpsDenied: 'GPS Blocked',
    gpsUnavailable: 'GPS Unavailable',
    gpsRefresh: 'Refresh GPS',
    gpsLiveLabel: 'Live GPS',
    gpsFromStation: 'from station',
  },

  hi: {
    welcomeMicro: 'पुणे में आपका स्वागत है · पेठ में सुस्वागतम',
    tagline: 'पारगमन एवं विरासत का सजीव मार्गदर्शक',
    loadingApp: 'पुणे मेट्रो मार्ग और सत्यापित धरोहर पैक लोड हो रहे हैं...',
    serverErrorTitle: 'PETH सर्वर से संपर्क नहीं हो सका',
    retryConnection: 'पुनः प्रयास करें',

    modeStation: 'स्टेशन',
    modeInTrain: 'ट्रेन में',
    modeExit: 'बाहर निकलें',
    landmarksAbout: 'धरोहर स्थल',
    demoLab: 'डेमो लैब',
    audioFirst: 'ऑडियो-फर्स्ट',
    tourist: 'पर्यटक',
    commuter: 'दैनिक यात्री',

    whereGettingOff: 'आप कहाँ उतरेंगे?',
    boardingStation: 'चढ़ने का स्टेशन',
    destinationStop: 'गंतव्य स्टेशन',
    outboundLabel: 'आउटबाउंड · माण → जिला न्यायालय',
    inboundLabel: 'इनबाउंड · जिला न्यायालय → माण',
    outboundShort: 'आउटबाउंड',
    inboundShort: 'इनबाउंड',
    iveBoarded: 'मैं ट्रेन में चढ़ गया',
    iveGotOff: 'मैं उतर गया हूँ',
    backToStation: 'स्टेशन मोड',
    nextTrain: 'अगली ट्रेन',
    interchangeHub: '3-लाइन इंटरचेंज हब',
    interchangeStar: '★ 3-लाइन इंटरचेंज',
    districtCourtTitle: 'जिला न्यायालय 3-लाइन संगम',
    districtCourtDesc:
      'हिंजवडी आईटी पार्क, पीसीएमसी–स्वारगेट भूमिगत और वनाज़–रामवाडी पूर्व-पश्चिम मार्गों के बीच एक ही प्रांगण में सीधा स्थानांतरण।',
    districtCourtHubLabel: 'जिला न्यायालय हब',
    preBoardingOrientation: 'यात्रा-पूर्व मार्गदर्शन',
    preBoardingDescPrefix: 'चढ़ने से पहले या उतरने के तुरंत बाद',
    preBoardingDescSuffix: 'के आसपास पैदल मार्ग, पीएमपीएमएल बसें, भोजन और विरासत देखें।',
    stationPlusCode: 'स्टेशन प्लस कोड',
    coordinateReference: 'निर्देशांक संदर्भ',
    corridorRideTime: 'मार्ग यात्रा समय',
    primaryLandmark: 'प्रमुख नजदीकी स्थान',
    googleMaps: 'गूगल मैप्स',
    stationPin: 'स्टेशन पिन',
    whatsAround: 'इस स्टेशन के आसपास',
    verifiedCoords: 'निर्देशांक सत्यापित',
    partiallyVerified: 'आंशिक रूप से सत्यापित',
    liveGroundedUnverified: 'लाइव-ग्राउंडेड, पूर्व-सत्यापित नहीं',
    elevatedStation: 'एलिवेटेड स्टेशन',
    undergroundStation: 'भूमिगत स्टेशन',

    nextStop: 'अगला स्टेशन',
    arrivingPrefix: 'अगला स्टेशन',
    pullingIntoPlatform: 'प्लेटफ़ॉर्म पर आ रही है • दरवाज़े खुलेंगे',
    passingPrefix: 'गुज़र रही है',
    passingNoStop: 'शीघ्र प्रारंभ — बिना रुके',
    passingCompactBadge: 'बिना रुके',
    tunnelModeLabel: 'टनल मोड · टाइमटेबल आधारित',
    elevatedWindowLabel: 'एलिवेटेड खिड़की',
    arrivalOrientation: 'आगमन सूचना',
    liveWindowNarration: 'लाइव खिड़की विवरण',
    verifiedFact: 'सत्यापित तथ्य',
    sourcePrefix: 'स्रोत',
    sourceVerified: 'स्रोत सत्यापित',
    liveGrounded: 'लाइव ग्राउंडेड',
    imAtStop: 'मैं इस स्टॉप पर हूँ...',
    atPrefix: 'वर्तमान',
    terminusReached: 'अंतिम स्टेशन आ गया',
    remainingLabel: 'शेष',
    yourExitStop: 'आपका उतरने का स्टॉप',
    etaLabel: 'समय',
    secUnit: 'सेकंड',
    minUnit: 'मिनट',
    meterUnit: 'मी',
    kmUnit: 'किमी',

    sentenceProgress: 'तथ्य',
    ofWord: 'में से',
    budgetLabel: 'शब्द सीमा',
    wordsUnit: 'शब्द',
    tier1Live: 'स्तर 1: लाइव जेमिनी',
    tier2Cached: 'स्तर 2: ऑफ़लाइन टेक्स्ट',
    tier3Station: 'स्तर 3: स्टेशन कार्ड',
    tier1Desc: '1. लाइव जेमिनी (आवाज़ + गूगल सर्च/मैप्स · पूर्व-सहेजी आगमन घोषणा)',
    tier2Desc: '2. सहेजा हुआ तथ्य पैक (बड़े कैप्शन · ऑफ़लाइन: केवल टेक्स्ट · पठन टाइमर)',
    tier3Desc: '3. स्टेशन कार्ड (बिना नेटवर्क के मार्गदर्शन)',
    timetableSource: 'समय-सारिणी स्रोत',
    observedOutbound: 'अवलोकित आउटबाउंड स्टॉप-टाइम लॉग',
    nominalTimetable: 'मानक कॉरिडोर समय-सारिणी',
    offlineTextOnly: 'ऑफ़लाइन: केवल टेक्स्ट',
    tapToAdvance: 'आगे बढ़ने के लिए टैप करें',
    play: 'चलाएँ',
    pause: 'रोकें',
    mute: 'म्यूट',
    unmute: 'आवाज़ चालू',
    skipSentence: 'अगला तथ्य',
    captionSizeNormal: 'सामान्य',
    captionSizeXL: 'बड़ा टेक्स्ट',

    thenVsNow: 'तब और अब',
    thenLabel: 'तब · इतिहास',
    nowLabel: 'अब · वर्तमान',
    flipToNow: 'अब देखें',
    flipToThen: 'तब देखें',
    heritagePassportTitle: 'पुणे विरासत पासपोर्ट',
    heritagePassportSubtitle: 'अपनी यात्रा के दौरान पुणे के प्रमुख स्मारक खोजें',
    discoveredCountPrefix: 'खोजे गए',
    discoveredCountSuffix: 'धरोहर स्थल',
    stampDiscovered: 'देखा गया',
    commuterGuideTitle: 'त्वरित निकास और इंटरचेंज गाइड',
    commuterGuideSubtitle: 'दैनिक यात्रियों के लिए संक्षिप्त सूचना और स्टॉप-टाइम ट्रैकर',
    commuterFastExit: 'त्वरित निकास दिशा',
    commuterInterchangeNote:
      'आगे जिला न्यायालय पर सीधा 3-लाइन इंटरचेंज (पिंक लाइन 3 ↔ पर्पल लाइन 1 ↔ एक्वा लाइन 2)।',
    commuterDirectCorridorNote:
      'अपने गंतव्य स्टॉप तक पिंक लाइन 3 पर बने रहें। नीचे फीडर बसें और ऑटो उपलब्ध हैं।',
    hopTrackerLabel: 'आउटबाउंड / वापसी स्टॉप-टाइम ट्रैकर',
    expandHistory: 'पूरा इतिहास और कार्ड खोलें',
    hideHistory: 'इतिहास छिपाएँ',

    askWhatYouSee: 'बाहर जो दिखे, पूछें',
    askWhatYouSeeTitle: 'खिड़की के बाहर क्या है? पूछें',
    searchMapsGrounded: 'गूगल सर्च + मैप्स सत्यापित',
    askPlaceholder: 'आसपास के स्थान, इतिहास या खाने के बारे में पूछें...',
    askBtn: 'PETH से पूछें',
    askEmptyError: 'कृपया खिड़की के बाहर या आसपास के बारे में कोई प्रश्न लिखें।',
    groundingLoading: 'गूगल सर्च और गूगल मैप्स से सत्यापन हो रहा है...',
    captureFrameBtn: 'फ़ोटो लें और PETH से पूछें',
    clearPhoto: 'फ़ोटो हटाएँ',
    cameraUnavailable: 'इस ब्राउज़र में कैमरा उपलब्ध नहीं है — नीचे अपना प्रश्न लिखें।',
    cameraDenied: 'कैमरा अनुमति अस्वीकृत — आप नीचे प्रश्न लिखकर पूछ सकते हैं।',
    networkDropped: 'नेटवर्क सिग्नल कमज़ोर है — सहेजे गए स्थानीय तथ्य उपलब्ध हैं।',

    verifiedReceipts: 'सत्यापित प्रमाण',
    receiptsBtn: 'प्रमाण: ग्राउंडेड बनाम अनग्राउंडेड',
    receiptsTitle: 'प्रमाण सहित तुलना',
    receiptsSubtitle: 'आमने-सामने: सत्यापित (गूगल सर्च + मैप्स) बनाम सामान्य मेमोरी उत्तर',
    receiptsPlaceholder: 'पुणे के इतिहास या मेट्रो के बारे में कोई भी प्रश्न पूछें...',
    compareLive: 'सत्यापित करें',
    comparing: 'तुलना हो रही है...',
    groundedTitle: 'ग्राउंडेड ✓ (सर्च + मैप्स)',
    ungroundedTitle: 'अनग्राउंडेड ⚠ (बिना प्रमाण)',
    clickableReceipts: 'स्रोत और प्रमाण',
    verifiedLocalPack: 'पुणे मेट्रो के सत्यापित स्थानीय पैक से जाँचा गया।',
    ungroundedWarning:
      'कोई सर्च या मैप्स सत्यापन नहीं — बिना प्रमाण वाला उत्तर स्थानीय विवरण गलत बता सकता है।',
    receiptsPresets: [
      'बालेवाड़ी फाटा और जिला न्यायालय के बीच कौन से पिंक लाइन स्टेशन बिना रुके (पास-थ्रू) हैं?',
      'पुणे के जिला न्यायालय मेट्रो स्टेशन से शनिवार वाड़ा और मेट्रो भवन कितनी दूर हैं?',
      '1949 से पहले सावित्रीबाई फुले पुणे विश्वविद्यालय के मुख्य भवन में क्या था?',
    ],

    operationalCount: 'चालू स्टेशन',
    passThroughCount: 'बिना रुके',
    noStopShort: 'बिना रुके',
    exitShort: 'उतरें',
    tierShortPrefix: 'स्तर',

    aroundStation: 'आसपास:',
    postExitGuide: 'निकास के बाद पैदल गाइड',
    walkingRadius: 'पैदल दूरी',
    exitSearchPlaceholder: 'खोजें: शाकाहारी भोजन, पुणेरी मिसल या कॉफ़ी...',
    exitSearchBtn: 'खोजें',
    exitSearchEmptyError: 'कृपया इस स्टेशन के आसपास खोजने के लिए कुछ लिखें।',
    groundedExitOrientation: 'सत्यापित निकास मार्गदर्शन',
    scanningNearby: 'इस निकास के आसपास सत्यापित स्थान खोजे जा रहे हैं...',
    listenBtn: 'सुनें',
    walkBtn: 'पैदल रास्ता',
    mapsSource: 'मैप्स स्रोत',
    openNow: 'अभी खुला है',
    closedNow: 'बंद है',
    touristExitHighlight: 'पर्यटक मोड · धरोहर और स्थानीय भोजन प्राथमिकता',
    commuterExitHighlight: 'दैनिक यात्री मोड · त्वरित बस/ऑटो और एटीएम प्राथमिकता',
    categories: {
      Food: 'भोजन',
      ATM: 'एटीएम',
      Hospital: 'अस्पताल',
      'Bus/Auto': 'बस/ऑटो',
      Heritage: 'विरासत',
      Parks: 'उद्यान',
      Shopping: 'खरीदारी',
    },

    landmarksStripTitle: 'पुणे के ऐतिहासिक धरोहर स्थल · इतिहास देखने के लिए टैप करें',
    viewAllLandmarks: 'सभी 5 देखें →',
    landmarksModalTitle: 'पुणे धरोहर स्थल और PETH परिचय',
    landmarksModalSubtitle: '3D मेट्रो परिचय के किसी भी 5 ऐतिहासिक स्मारक पर टैप करें',
    nearestMetroLabel: 'नजदीकी मेट्रो',
    verifiedReference: 'सत्यापित संदर्भ',
    replayMetroIntro: '3D मेट्रो परिचय फिर चलाएँ',
    aboutFooterBtn: 'PETH और विरासत स्रोत',
    attribution:
      'Data and map references: Maha-Metro, PMC. PETH is an independent hackathon project.',

    skipIntro: 'छोड़ें →',
    introPhase1: '01 · 3D मेट्रो आगमन',
    introPhase2: '02 · दरवाज़े खुल रहे हैं',
    introPhase3: '03 · कोच के भीतर प्रवेश',
    introPhase4: '04 · पुणे विरासत दर्शन',
    introHeadline: 'पेठ · PETH',
    introSubline: 'पारगमन एवं विरासत का सजीव मार्गदर्शक',
    introLedText: 'PETH • पुणे मेट्रो',

    demoLabTitle: 'जज डेमो लैब',
    demoLabSubtitle: 'इनडोर लाइव जजिंग सिम्युलेटर',
    demoSectionMode: '1. स्टेट मशीन मोड',
    demoAutoGps: 'ऑटो जीपीएस',
    demoSectionSpeed: '2. सिम्युलेटेड ट्रेन गति',
    demoSpeedStation: '0 किमी/घं (स्टेशन)',
    demoSpeedTrain: '38 किमी/घं (ट्रेन में)',
    demoSectionEta: '3. अगले स्टेशन का समय बदलें',
    demoSectionResilience: '4. ऑफ़लाइन और टनल मोड',
    demoOfflineToggle: 'ऑफ़लाइन / सिग्नल ड्रॉप सिम्युलेट करें',
    demoTunnelToggle: 'भूमिगत टनल मोड सिम्युलेट करें',
    demoSectionPassThrough: '5. पास-थ्रू स्टेशन (बिना रुके) दिखाएँ',
    demoClear: 'हटाएँ',
    demoPassThroughTag: 'बिना रुके',
    demoSectionJump: '6. किसी भी चालू स्टेशन पर जाएँ',
    demoSectionQuick: 'त्वरित डेमो नियंत्रण',
    demoOn: 'चालू',
    demoOff: 'बंद',

    wordmark: 'पेठ',
    puneMetroLabel: 'पुणे मेट्रो',
    pmcLabel: 'पुणे मनपा',
    enableCamera: 'कैमरा चालू करें',
    cameraLiveBadge: 'लाइव दृश्य',
    askShortBtn: 'पूछें',
    autoGpsActive: 'ऑटो जीपीएस',
    autoTrackingNote: 'स्वचालित जीपीएस और मैप्स मार्ग ट्रैकिंग सक्रिय',
    gpsLocating: 'जीपीएस खोज रहे हैं...',
    gpsEnable: 'लाइव जीपीएस चालू करें',
    gpsDenied: 'जीपीएस अनुमति बंद',
    gpsUnavailable: 'जीपीएस उपलब्ध नहीं',
    gpsRefresh: 'जीपीएस रीफ्रेश करें',
    gpsLiveLabel: 'लाइव जीपीएस',
    gpsFromStation: 'स्टेशन से दूरी',
  },

  mr: {
    welcomeMicro: 'पुणेकरांचे स्वागत आहे · पेठ मेट्रो सफर',
    tagline: 'प्रवास आणि वारशाचे जिवंत मार्गदर्शक',
    loadingApp: 'पुणे मेट्रो मार्गिका आणि सत्यापित वारसा माहिती लोड होत आहे...',
    serverErrorTitle: 'पेठ सर्व्हरशी संपर्क होऊ शकला नाही',
    retryConnection: 'पुन्हा प्रयत्न करा',

    modeStation: 'स्थानक',
    modeInTrain: 'मेट्रोमध्ये',
    modeExit: 'बाहेर पडा',
    landmarksAbout: 'पुणे वारसा',
    demoLab: 'डेमो लॅब',
    audioFirst: 'ऑडिओ-फर्स्ट',
    tourist: 'पर्यटक',
    commuter: 'प्रवासी',

    whereGettingOff: 'तुम्हाला कुठे उतरायचे आहे?',
    boardingStation: 'बसण्याचे स्थानक',
    destinationStop: 'उतरण्याचे स्थानक',
    outboundLabel: 'आउटबाउंड · माण → जिल्हा न्यायालय',
    inboundLabel: 'इनबाउंड · जिल्हा न्यायालय → माण',
    outboundShort: 'आउटबाउंड',
    inboundShort: 'इनबाउंड',
    iveBoarded: 'मी मेट्रोमध्ये बसलो',
    iveGotOff: 'मी खाली उतरलो',
    backToStation: 'स्थानक मोड',
    nextTrain: 'पुढील गाडी',
    interchangeHub: 'त्रि-मार्ग इंटरचेंज केंद्र',
    interchangeStar: '★ त्रि-मार्ग इंटरचेंज',
    districtCourtTitle: 'जिल्हा न्यायालय त्रि-मार्ग संगम',
    districtCourtDesc:
      'हिंजवडी आयटी पार्क, पिंपरी-स्वारगेट भूमिगत आणि वनाझ-रामवाडी पूर्व-पश्चिम मार्गिकांमध्ये एकाच स्थानकात थेट बदल करा.',
    districtCourtHubLabel: 'जिल्हा न्यायालय केंद्र',
    preBoardingOrientation: 'प्रवासपूर्व मार्गदर्शन',
    preBoardingDescPrefix: 'मेट्रोमध्ये बसण्यापूर्वी किंवा उतरल्यावर लगेच',
    preBoardingDescSuffix: 'सभोवतालचे पायी मार्ग, पीएमपीएमएल बस, खाद्यपदार्थ आणि वारसा पहा.',
    stationPlusCode: 'स्थानक प्लस कोड',
    coordinateReference: 'अक्षांश-रेखांश संदर्भ',
    corridorRideTime: 'एकूण प्रवास वेळ',
    primaryLandmark: 'जवळचे प्रमुख ठिकाण',
    googleMaps: 'गुगल मॅप्स',
    stationPin: 'स्थानक पिन',
    whatsAround: 'या स्थानकाभोवती काय आहे',
    verifiedCoords: 'स्थान सत्यापित',
    partiallyVerified: 'अंशतः सत्यापित',
    liveGroundedUnverified: 'लाइव्ह-ग्राउंडेड, पूर्व-सत्यापित नाही',
    elevatedStation: 'उन्नत स्थानक',
    undergroundStation: 'भूमिगत स्थानक',

    nextStop: 'पुढील स्थानक',
    arrivingPrefix: 'पुढील स्थानक',
    pullingIntoPlatform: 'प्लॅटफॉर्मवर येत आहे • दरवाजे उघडतील',
    passingPrefix: 'पुढे जात आहोत',
    passingNoStop: 'लवकरच सुरू — थांबा नाही',
    passingCompactBadge: 'थांबा नाही',
    tunnelModeLabel: 'टनेल मोड · वेळापत्रकानुसार',
    elevatedWindowLabel: 'उन्नत खिडकी',
    arrivalOrientation: 'आगमन सूचना',
    liveWindowNarration: 'थेट खिडकी निवेदन',
    verifiedFact: 'सत्यापित माहिती',
    sourcePrefix: 'स्रोत',
    sourceVerified: 'स्रोत सत्यापित',
    liveGrounded: 'थेट सत्यापित',
    imAtStop: 'मी या स्थानकावर आहे...',
    atPrefix: 'सध्याचे स्थानक',
    terminusReached: 'अंतिम स्थानक आले',
    remainingLabel: 'अंतर बाकी',
    yourExitStop: 'तुमचे उतरण्याचे स्थानक',
    etaLabel: 'वेळ',
    secUnit: 'सेकंद',
    minUnit: 'मिनिटे',
    meterUnit: 'मी',
    kmUnit: 'किमी',

    sentenceProgress: 'माहिती',
    ofWord: 'पैकी',
    budgetLabel: 'शब्द मर्यादा',
    wordsUnit: 'शब्द',
    tier1Live: 'स्तर १: थेट जेमिनी',
    tier2Cached: 'स्तर २: ऑफलाइन मजकूर',
    tier3Station: 'स्तर ३: स्थानक कार्ड',
    tier1Desc: '१. थेट जेमिनी (आवाज + गुगल सर्च/मॅप्स · पूर्व-जतन आगमन घोषणा)',
    tier2Desc: '२. जतन केलेला माहिती संच (मोठे कॅप्शन · ऑफलाइन: केवळ मजकूर · वाचन टाइमर)',
    tier3Desc: '३. स्थानक कार्ड (नेटवर्कशिवाय मार्गदर्शन)',
    timetableSource: 'वेळापत्रक स्रोत',
    observedOutbound: 'नोंदवलेले आउटबाउंड प्रवास वेळापत्रक',
    nominalTimetable: 'नियमित मार्गिका वेळापत्रक',
    offlineTextOnly: 'ऑफलाइन: केवळ मजकूर',
    tapToAdvance: 'पुढे जाण्यासाठी टॅप करा',
    play: 'सुरू करा',
    pause: 'थांबवा',
    mute: 'आवाज बंद',
    unmute: 'आवाज सुरू',
    skipSentence: 'पुढील माहिती',
    captionSizeNormal: 'सामान्य',
    captionSizeXL: 'मोठे अक्षर',

    thenVsNow: 'तेव्हा आणि आता',
    thenLabel: 'तेव्हा · इतिहास',
    nowLabel: 'आता · आजचे पुणे',
    flipToNow: 'आता पहा',
    flipToThen: 'तेव्हा पहा',
    heritagePassportTitle: 'पुणे वारसा पासपोर्ट',
    heritagePassportSubtitle: 'तुमच्या प्रवासात पुण्याची ५ ऐतिहासिक वैभवे अनुभवा',
    discoveredCountPrefix: 'पाहिलेली ठिकाणे',
    discoveredCountSuffix: 'वारसा स्थळे',
    stampDiscovered: 'नोंदवले',
    commuterGuideTitle: 'जलद निकास आणि इंटरचेंज मार्गदर्शक',
    commuterGuideSubtitle: 'दैनिक प्रवाशांसाठी अचूक निकास दिशा आणि प्रवास-वेळ नोंद',
    commuterFastExit: 'जलद बाहेर पडण्याची दिशा',
    commuterInterchangeNote:
      'पुढे जिल्हा न्यायालयात थेट त्रि-मार्ग इंटरचेंज (पिंक मार्ग ३ ↔ पर्पल मार्ग १ ↔ अ‍ॅक्वा मार्ग २).',
    commuterDirectCorridorNote:
      'तुमच्या स्थानकापर्यंत पिंक लाईन ३ वर रहा. खाली पीएमपीएमएल बस व रिक्षा उपलब्ध आहेत.',
    hopTrackerLabel: 'आउटबाउंड / परतीचा प्रवास-वेळ ट्रॅकर',
    expandHistory: 'सविस्तर इतिहास आणि फ्लिप कार्ड पहा',
    hideHistory: 'इतिहास लपवा',

    askWhatYouSee: 'बाहेर काय दिसतेय? विचारा',
    askWhatYouSeeTitle: 'खिडकीबाहेर काय दिसतेय? विचारा',
    searchMapsGrounded: 'गुगल सर्च + मॅप्स सत्यापित',
    askPlaceholder: 'जवळचा वारसा, रस्ता किंवा पुणेरी मिसळबद्दल विचारा...',
    askBtn: 'पेठला विचारा',
    askEmptyError: 'कृपया खिडकीबाहेरच्या किंवा जवळच्या ठिकाणाबद्दल प्रश्न लिहा.',
    groundingLoading: 'गुगल सर्च आणि गुगल मॅप्सवरून माहिती पडताळत आहोत...',
    captureFrameBtn: 'फोटो काढा आणि पेठला विचारा',
    clearPhoto: 'फोटो काढा',
    cameraUnavailable: 'या ब्राउझरमध्ये कॅमेरा उपलब्ध नाही — खाली प्रश्न लिहा.',
    cameraDenied: 'कॅमेरा परवानगी नाकारली — तुम्ही खाली प्रश्न विचारू शकता.',
    networkDropped: 'नेटवर्क सिग्नल कमी आहे — जतन केलेली स्थानिक माहिती सुरू आहे.',

    verifiedReceipts: 'पुराव्यासह माहिती',
    receiptsBtn: 'पुराव्यासह: ग्राउंडेड विरुद्ध अनग्राउंडेड',
    receiptsTitle: 'पुराव्यासह तुलना',
    receiptsSubtitle: 'समोर-समोर: सत्यापित (गुगल सर्च + मॅप्स) विरुद्ध सामान्य स्मृती उत्तर',
    receiptsPlaceholder: 'पुण्याचा इतिहास किंवा मेट्रोबद्दल कोणताही प्रश्न विचारा...',
    compareLive: 'पडताळा',
    comparing: 'पडताळणी सुरू...',
    groundedTitle: 'ग्राउंडेड ✓ (सर्च + मॅप्स)',
    ungroundedTitle: 'अनग्राउंडेड ⚠ (पुराव्याशिवाय)',
    clickableReceipts: 'स्रोत व पुरावे',
    verifiedLocalPack: 'पुणे मेट्रोच्या सत्यापित स्थानिक संचातून तपासलेले.',
    ungroundedWarning:
      'कोणतीही सर्च किंवा मॅप्स पडताळणी नाही — पुराव्याशिवाय उत्तर चुकीची स्थानिक माहिती देऊ शकते.',
    receiptsPresets: [
      'बालेवाडी फाटा ते जिल्हा न्यायालय दरम्यान कोणती पिंक लाईन स्थानके सध्या थांब्याशिवाय (पास-थ्रू) आहेत?',
      'जिल्हा न्यायालय मेट्रो स्थानकापासून शनिवार वाडा आणि मेट्रो भवन किती अंतरावर आहेत?',
      '१९४९ पूर्वी सावित्रीबाई फुले पुणे विद्यापीठाच्या मुख्य इमारतीत काय होते?',
    ],

    operationalCount: 'सुरू स्थानके',
    passThroughCount: 'थांबा नाही',
    noStopShort: 'थांबा नाही',
    exitShort: 'उतरा',
    tierShortPrefix: 'स्तर',

    aroundStation: 'सभोवताल:',
    postExitGuide: 'स्थानकाबाहेरील पायी मार्गदर्शक',
    walkingRadius: 'पायी अंतर',
    exitSearchPlaceholder: 'शोधा: पुणेरी मिसळ, शाकाहारी जेवण किंवा कॉफी...',
    exitSearchBtn: 'शोधा',
    exitSearchEmptyError: 'कृपया स्थानकाभोवती शोधण्यासाठी काहीतरी लिहा.',
    groundedExitOrientation: 'सत्यापित निकास मार्गदर्शन',
    scanningNearby: 'स्थानकाभोवती सत्यापित ठिकाणे शोधत आहोत...',
    listenBtn: 'ऐका',
    walkBtn: 'पायी दिशा',
    mapsSource: 'मॅप्स स्रोत',
    openNow: 'सध्या सुरू',
    closedNow: 'बंद',
    touristExitHighlight: 'पर्यटक मोड · पुणे वारसा आणि खाद्यसंस्कृती प्राधान्य',
    commuterExitHighlight: 'प्रवासी मोड · जलद बस/रिक्षा आणि एटीएम प्राधान्य',
    categories: {
      Food: 'खाद्यपदार्थ',
      ATM: 'एटीएम',
      Hospital: 'रुग्णालय',
      'Bus/Auto': 'बस/रिक्षा',
      Heritage: 'वारसा',
      Parks: 'उद्याने',
      Shopping: 'खरेदी',
    },

    landmarksStripTitle: 'पुण्याची ऐतिहासिक वारसा स्थळे · सत्यापित इतिहासासाठी टॅप करा',
    viewAllLandmarks: 'सर्व ५ पहा →',
    landmarksModalTitle: 'पुणे वारसा स्थळे आणि पेठ माहिती',
    landmarksModalSubtitle: '3D मेट्रो परिचयातील ५ ऐतिहासिक ठिकाणांपैकी कोणतेही निवडा',
    nearestMetroLabel: 'जवळचे मेट्रो स्थानक',
    verifiedReference: 'सत्यापित संदर्भ',
    replayMetroIntro: '3D मेट्रो परिचय पुन्हा पहा',
    aboutFooterBtn: 'पेठ माहिती व वारसा स्रोत',
    attribution:
      'Data and map references: Maha-Metro, PMC. PETH is an independent hackathon project.',

    skipIntro: 'वगळा →',
    introPhase1: '०१ · 3D मेट्रो आगमन',
    introPhase2: '०२ · दरवाजे उघडत आहेत',
    introPhase3: '०३ · डब्यात प्रवेश',
    introPhase4: '०४ · पुणे वारसा दर्शन',
    introHeadline: 'पेठ · PETH',
    introSubline: 'प्रवास आणि वारशाचे जिवंत मार्गदर्शक',
    introLedText: 'PETH • पुणे मेट्रो',

    demoLabTitle: 'जज डेमो लॅब',
    demoLabSubtitle: 'थेट परीक्षक सिम्युलेटर नियंत्रणे',
    demoSectionMode: '१. प्रवास मोड बदला',
    demoAutoGps: 'ऑटो जीपीएस',
    demoSectionSpeed: '२. मेट्रो वेग सिम्युलेशन',
    demoSpeedStation: '0 किमी/तास (स्थानक)',
    demoSpeedTrain: '38 किमी/तास (मेट्रोमध्ये)',
    demoSectionEta: '३. पुढील स्थानकाची वेळ बदला',
    demoSectionResilience: '४. ऑफलाइन आणि टनेल मोड',
    demoOfflineToggle: 'ऑफलाइन / सिग्नल ड्रॉप सिम्युलेट करा',
    demoTunnelToggle: 'भूमिगत टनेल मोड सिम्युलेट करा',
    demoSectionPassThrough: '५. थांबा नसलेले स्थानक (पास-थ्रू) दाखवा',
    demoClear: 'काढा',
    demoPassThroughTag: 'थांबा नाही',
    demoSectionJump: '६. कोणत्याही सुरू स्थानकावर जा',
    demoSectionQuick: 'जलद परीक्षक नियंत्रणे',
    demoOn: 'सुरू',
    demoOff: 'बंद',

    wordmark: 'पेठ',
    puneMetroLabel: 'पुणे मेट्रो',
    pmcLabel: 'पुणे मनपा',
    enableCamera: 'कॅमेरा सुरू करा',
    cameraLiveBadge: 'थेट दृश्य',
    askShortBtn: 'विचारा',
    autoGpsActive: 'ऑटो जीपीएस',
    autoTrackingNote: 'स्वयंचलित जीपीएस आणि मॅप्स मार्ग ट्रॅकिंग सुरू',
    gpsLocating: 'जीपीएस शोधत आहे...',
    gpsEnable: 'थेट जीपीएस सुरू करा',
    gpsDenied: 'जीपीएस परवानगी नाकारली',
    gpsUnavailable: 'जीपीएस उपलब्ध नाही',
    gpsRefresh: 'जीपीएस रिफ्रेश करा',
    gpsLiveLabel: 'थेट जीपीएस',
    gpsFromStation: 'स्थानकापासून अंतर',
  },
};

export function getStationDisplayName(station: StationRecord, lang: LanguageCode): string {
  if (lang === 'mr') return station.marathi_name || station.english_name;
  if (lang === 'hi') return station.hindi_name || station.english_name;
  return station.english_name;
}

export function getLineDisplayName(line: LineDefinition, lang: LanguageCode): string {
  if (lang === 'mr') return line.marathi_name || line.name;
  if (lang === 'hi') return line.hindi_name || line.name;
  return line.name;
}

export function formatDistanceLabel(meters: number, lang: LanguageCode): string {
  const c = UI_COPY[lang];
  if (meters >= 1000) {
    const km = meters % 1000 === 0 ? `${meters / 1000}` : (meters / 1000).toFixed(1);
    return `${km} ${c.kmUnit}`;
  }
  return `${meters} ${c.meterUnit}`;
}
