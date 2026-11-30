import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import type { SupportedLang } from '../types/platform.ts';

export interface ScheduledLanguageMeta {
  code: SupportedLang;
  label: string;
  native: string;
  bcp47: string;
  active: boolean;
  greeting: string;
  prompts: string[];
}

export const SCHEDULED_INDIAN_LANGUAGES: ScheduledLanguageMeta[] = [
  {
    code: 'en',
    label: 'English',
    native: 'English',
    bcp47: 'en-IN',
    active: true,
    greeting:
      'Hello! Tap the microphone or pick a prompt below. I can check live crop bids, compare market prices, estimate transport, or forecast prices.',
    prompts: [
      'Where can I get the best price for Shivamogga tomatoes?',
      'Show my active bids, early orders, and reward points.',
      'Estimate refrigerated transport for 200 kg over 150 km.',
    ],
  },
  {
    code: 'kn',
    label: 'Kannada',
    native: 'ಕನ್ನಡ',
    bcp47: 'kn-IN',
    active: true,
    greeting:
      'ನಮಸ್ಕಾರ! ಮೈಕ್ರೊಫೋನ್ ಒತ್ತಿ ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಿ ಅಥವಾ ಕೆಳಗಿನ ಪ್ರಶ್ನೆ ಆಯ್ಕೆಮಾಡಿ.',
    prompts: [
      'ನನ್ನ ಟೊಮೇಟೊಗೆ ಉತ್ತಮ ಬೆಲೆ ಎಲ್ಲಿ ಸಿಗುತ್ತದೆ?',
      'ನನ್ನ ಸಕ್ರಿಯ ಬಿಡ್‌ಗಳು ಮತ್ತು ಬಹುಮಾನ ಅಂಕಗಳನ್ನು ತೋರಿಸಿ.',
      '200 ಕೆಜಿ ತರಕಾರಿಯನ್ನು 150 ಕಿಮೀ ಸಾಗಿಸಲು ವೆಚ್ಚ ಎಷ್ಟು?',
    ],
  },
  {
    code: 'hi',
    label: 'Hindi',
    native: 'हिन्दी',
    bcp47: 'hi-IN',
    active: true,
    greeting:
      'नमस्ते! माइक दबाकर हिंदी में बोलें या नीचे दिया प्रश्न चुनें।',
    prompts: [
      'मेरे टमाटर के लिए सबसे अच्छा भाव कहाँ मिलेगा?',
      'मेरी सक्रिय बोलियाँ, अर्ली ऑर्डर और रिवॉर्ड पॉइंट दिखाओ।',
      '200 किलो टमाटर 150 किमी भेजने का किराया कितना होगा?',
    ],
  },
  {
    code: 'ta',
    label: 'Tamil',
    native: 'தமிழ்',
    bcp47: 'ta-IN',
    active: true,
    greeting:
      'வணக்கம்! மைக்ரோஃபோனை அழுத்தி தமிழில் பேசுங்கள் அல்லது கீழே உள்ள கேள்வியைத் தேர்ந்தெடுக்கவும்.',
    prompts: [
      'என் தக்காளிக்கு சிறந்த விலை எங்கு கிடைக்கும்?',
      'என் தற்போதைய ஏலங்கள் மற்றும் வெகுமதி புள்ளிகளைக் காட்டு.',
      '200 கிலோ சரக்கை 150 கி.மீ கொண்டு செல்ல போக்குவரத்து செலவு என்ன?',
    ],
  },
  {
    code: 'te',
    label: 'Telugu',
    native: 'తెలుగు',
    bcp47: 'te-IN',
    active: true,
    greeting:
      'నమస్కారం! మైక్రోఫోన్ నొక్కి తెలుగులో మాట్లాడండి లేదా క్రింది ప్రశ్నను ఎంచుకోండి.',
    prompts: [
      'నా టమోటాకు అత్యుత్తమ ధర ఎక్కడ లభిస్తుంది?',
      'నా యాక్టివ్ బిడ్‌లు మరియు రివార్డ్ పాయింట్లను చూపించు.',
      '200 కిలోల పంటను 150 కి.మీ పంపడానికి రవాణా ఖర్చు ఎంత?',
    ],
  },
  {
    code: 'mr',
    label: 'Marathi',
    native: 'मराठी',
    bcp47: 'mr-IN',
    active: true,
    greeting:
      'नमस्कार! माइक दाबून मराठीत बोला किंवा खालील प्रश्न निवडा.',
    prompts: [
      'माझ्या टोमॅटोला सर्वोत्तम भाव कुठे मिळेल?',
      'माझ्या सक्रिय बोली आणि रिवॉर्ड पॉइंट्स दाखवा.',
      '200 किलो माल 150 किमी नेण्यासाठी वाहतूक खर्च किती येईल?',
    ],
  },
  {
    code: 'ml',
    label: 'Malayalam',
    native: 'മലയാളം',
    bcp47: 'ml-IN',
    active: true,
    greeting:
      'നമസ്കാരം! മൈക്രോഫോൺ അമർത്തി മലയാളത്തിൽ സംസാരിക്കുക അല്ലെങ്കിൽ താഴെയുള്ള ചോദ്യം തിരഞ്ഞെടുക്കുക.',
    prompts: [
      'എന്റെ തക്കാളിക്ക് ഏറ്റവും നല്ല വില എവിടെ ലഭിക്കും?',
      'എന്റെ സജീവ ബിഡുകളും റിവാർഡ് പോയിന്റുകളും കാണിക്കുക.',
      '200 കിലോ പച്ചക്കറി 150 കി.മീ എത്തിക്കാൻ ഗതാഗത ചെലവ് എത്ര?',
    ],
  },
  {
    code: 'gu',
    label: 'Gujarati',
    native: 'ગુજરાતી',
    bcp47: 'gu-IN',
    active: true,
    greeting:
      'નમસ્તે! માઇક દબાવીને ગુજરાતીમાં બોલો અથવા નીચેનો પ્રશ્ન પસંદ કરો.',
    prompts: [
      'મારા ટામેટાં માટે શ્રેષ્ઠ ભાવ ક્યાં મળશે?',
      'મારી સક્રિય બોલીઓ અને રિવોર્ડ પોઇન્ટ્સ બતાવો.',
      '200 કિલો પાક 150 કિમી મોકલવાનો પરિવહન ખર્ચ કેટલો થશે?',
    ],
  },
  {
    code: 'bn',
    label: 'Bengali',
    native: 'বাংলা',
    bcp47: 'bn-IN',
    active: true,
    greeting:
      'নমস্কার! মাইক্রোফোনে চাপ দিয়ে বাংলায় কথা বলুন অথবা নিচের প্রশ্নটি বেছে নিন।',
    prompts: [
      'আমার টমেটোর জন্য সবচেয়ে ভালো দাম কোথায় পাব?',
      'আমার সক্রিয় বিড এবং রিওয়ার্ড পয়েন্ট দেখান।',
      '২০০ কেজি ফসল ১৫০ কিমি পাঠাতে পরিবহন খরচ কত হবে?',
    ],
  },
  {
    code: 'pa',
    label: 'Punjabi',
    native: 'ਪੰਜਾਬੀ',
    bcp47: 'pa-IN',
    active: true,
    greeting:
      'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮਾਈਕ ਦਬਾ ਕੇ ਪੰਜਾਬੀ ਵਿੱਚ ਬੋਲੋ ਜਾਂ ਹੇਠਾਂ ਦਿੱਤੇ ਸਵਾਲ ਦੀ ਚੋਣ ਕਰੋ।',
    prompts: [
      'ਮੇਰੇ ਟਮਾਟਰ ਲਈ ਸਭ ਤੋਂ ਵਧੀਆ ਭਾਅ ਕਿੱਥੇ ਮਿਲੇਗਾ?',
      'ਮੇਰੀਆਂ ਸਰਗਰਮ ਬੋਲੀਆਂ ਅਤੇ ਇਨਾਮ ਅੰਕ ਦਿਖਾਓ।',
      '200 ਕਿਲੋ ਫ਼ਸਲ 150 ਕਿਲੋਮੀਟਰ ਭੇਜਣ ਦਾ ਕਿਰਾਇਆ ਕਿੰਨਾ ਹੋਵੇਗਾ?',
    ],
  },
  {
    code: 'or',
    label: 'Odia',
    native: 'ଓଡ଼ିଆ',
    bcp47: 'or-IN',
    active: true,
    greeting:
      'ନମସ୍କାର! ମାଇକ୍ ଦବାଇ ଓଡ଼ିଆରେ କୁହନ୍ତୁ କିମ୍ବା ତଳେ ଥିବା ପ୍ରଶ୍ନ ବାଛନ୍ତୁ।',
    prompts: [
      'ମୋ ଟମାଟୋ ପାଇଁ ସର୍ବୋତ୍ତମ ଦର କେଉଁଠି ମିଳିବ?',
      'ମୋର ସକ୍ରିୟ ବିଡ୍ ଏବଂ ପୁରସ୍କାର ପଏଣ୍ଟ ଦେଖାଅ।',
      '200 କିଲୋ ଫସଲ 150 କିମି ନେବାକୁ ପରିବହନ ଖର୍ଚ୍ଚ କେତେ?',
    ],
  },
  {
    code: 'ur',
    label: 'Urdu',
    native: 'اردو',
    bcp47: 'ur-IN',
    active: true,
    greeting:
      'السلام علیکم! مائیک دبا کر اردو میں بولیں یا نیچے دیا گیا سوال منتخب کریں۔',
    prompts: [
      'میرے ٹماٹر کے لیے سب سے اچھی قیمت کہاں ملے گی؟',
      'میری فعال بولیاں اور انعامی پوائنٹس دکھائیں۔',
      '200 کلو فصل 150 کلومیٹر بھیجنے کا کرایہ کتنا ہوگا؟',
    ],
  },
  {
    code: 'as',
    label: 'Assamese',
    native: 'অসমীয়া',
    bcp47: 'as-IN',
    active: true,
    greeting:
      'নমস্কাৰ! মাইক টিপি অসমীয়াত কওক বা তলৰ প্ৰশ্নটো বাছনি কৰক।',
    prompts: [
      'মোৰ বিলাহীৰ বাবে আটাইতকৈ ভাল দাম ক’ত পাম?',
      'মোৰ সক্ৰিয় নিলাম আৰু পুৰস্কাৰ পইণ্ট দেখুৱাওক।',
      '২০০ কেজি শস্য ১৫০ কিঃমিঃ পঠিয়াবলৈ খৰচ কিমান হ’ব?',
    ],
  },
  {
    code: 'kok',
    label: 'Konkani',
    native: 'कोंकणी',
    bcp47: 'kok-IN',
    active: true,
    greeting:
      'नमस्कार! मायक दाबून कोंकणींत उलयतात वा सकयलो प्रस्न निवडात.',
    prompts: [
      'म्हज्या टमाटांक सगळ्यांत बरो दर खंय मेळटलो?',
      'म्हज्यो सक्रिय बोली आनी रिवॉर्ड पाँइंट्स दाखयात.',
      '200 किलो माल 150 किमी व्हरपाक खर्च कितलो येतलो?',
    ],
  },
  {
    code: 'ks',
    label: 'Kashmiri',
    native: 'कॉशुर',
    bcp47: 'ks-IN',
    active: true,
    greeting:
      'आदाब! माइक दबٲवِتھ کٲشرِس منٛز ؤنِو یا بۄنہٕ دِتھ سوال چُھو۔',
    prompts: [
      'मेानि टमाटरस खातिर बेहतरीन कीमत कति मिलि?',
      'मेानि सक्रिय बोली तअ इनाम प्वाइंट वुछनाव।',
      '200 किलो माल 150 किमी नेनस कति खरच यियि?',
    ],
  },
  {
    code: 'mni',
    label: 'Manipuri',
    native: 'মৈতৈলোন্',
    bcp47: 'mni-IN',
    active: true,
    greeting:
      'খুরুমজরি! মাইক নম্বীদুনা মৈতৈলোন্দা ঙাংবীয়ু নত্ত্রগা মখাগী ৱাহং অসি খনবীয়ু।',
    prompts: [
      'ঐগী খামেন অশিনবা অসিগী খ্বাইদগী ফবা মমল কদাইদা ফংগনি?',
      'ঐগী হৌজিক লৈরিবা বিদশিং অমসুং রিৱার্দ পইন্ত উৎপীয়ু।',
      'কেজি 200 পোৎ কিমি 150 পুথোকপদা কয়া চংনি?',
    ],
  },
  {
    code: 'ne',
    label: 'Nepali',
    native: 'नेपाली',
    bcp47: 'ne-NP',
    active: true,
    greeting:
      'नमस्ते! माइक थिचेर नेपालीमा बोल्नुहोस् वा तलको प्रश्न छान्नुहोस्।',
    prompts: [
      'मेरो गोलभेडाको लागि सबैभन्दा राम्रो मूल्य कहाँ पाइन्छ?',
      'मेरा सक्रिय बोलीहरू र पुरस्कार अंक देखाउनुहोस्।',
      '200 केजी बाली 150 किमी पठाउन ढुवानी खर्च कति लाग्छ?',
    ],
  },
  {
    code: 'sa',
    label: 'Sanskrit',
    native: 'संस्कृतम्',
    bcp47: 'sa-IN',
    active: true,
    greeting:
      'नमस्ते! ध्वनिग्राहकं नुत्वा संस्कृतेन वदतु अथवा अधः प्रश्नं चिनोतु।',
    prompts: [
      'मम रक्तफलस्य उत्तमं मूल्यं कुत्र लभ्यते?',
      'मम सक्रियपणान् पुरस्काराङ्कान् च दर्शयतु।',
      '200 किलोग्राम् धान्यं 150 कि.मी. नेतुं परिवहनव्ययः कः?',
    ],
  },
  {
    code: 'sd',
    label: 'Sindhi',
    native: 'सिन्धी',
    bcp47: 'sd-IN',
    active: true,
    greeting:
      'اسلام عليڪم! مائڪ دٻائي سنڌي ۾ ڳالهايو يا هيٺ ڏنل سوال چونڊيو.',
    prompts: [
      'منهنجي ٽماٽي لاءِ بهترين اگهه ڪٿي ملندو؟',
      'منهنجون سرگرم ٻوليون ۽ انعامي پوائنٽس ڏيکاريو.',
      '200 ڪلو مال 150 ڪلوميٽر موڪلڻ جو ڪرايو ڪيترو ٿيندو؟',
    ],
  },
  {
    code: 'mai',
    label: 'Maithili',
    native: 'मैथिली',
    bcp47: 'mai-IN',
    active: true,
    greeting:
      'प्रणाम! माइक दबा कऽ मैथिली मे बाजू या नीचाँ देल प्रश्न चुनू।',
    prompts: [
      'हमर टमाटर लेल सबसँ नीक दाम कतय भेटत?',
      'हमर सक्रिय बोली आ रिवॉर्ड पॉइंट देखाउ।',
      '200 किलो फसल 150 किमी पठेबाक भाड़ा कतेक लागत?',
    ],
  },
  {
    code: 'doi',
    label: 'Dogri',
    native: 'डोगरी',
    bcp47: 'doi-IN',
    active: true,
    greeting:
      'नमस्ते! माइक दबाइयै डोगरी च बोलो जां हेठ दित्ता सवाल चुनो।',
    prompts: [
      'मेरे टमाटर आस्तै सबतूं बधिया भाव कुत्थै मिलग?',
      'मेरियां सक्रिय बोलियां ते इनाम अंक दस्सो।',
      '200 किलो फसल 150 किमी भेजने दा किराया किन्ना होग?',
    ],
  },
  {
    code: 'brx',
    label: 'Bodo',
    native: 'बड़ो',
    bcp47: 'brx-IN',
    active: true,
    greeting:
      'खुंबाय! माइक थुनानै बड़ो रावजों बुं एबा गाहायाव होनाय सोंलुखौ सायख।',
    prompts: [
      'आंनि बांलाय बेसेबां मोजां बेसेन बबेयाव मोनगोन?',
      'आंनि दा सोलिगासिनो थानाय बिद आरो बान्था पइन्टफोरखौ दिन्थि।',
      '200 कि.ग्रा. आबादखौ 150 कि.मि. दैथायहरनो बेसेबां खरसा जागोन?',
    ],
  },
  {
    code: 'sat',
    label: 'Santali',
    native: 'ᱥᱟᱱᱛᱟᱲᱤ',
    bcp47: 'sat-IN',
    active: true,
    greeting:
      'ᱡᱚᱦᱟᱨ! ᱢᱟᱭᱤᱠ ᱚᱛᱟ ᱠᱟᱛᱮ ᱥᱟᱱᱛᱟᱲᱤ ᱛᱮ ᱨᱚᱲ ᱢᱮ ᱥᱮ ᱞᱟᱛᱟᱨ ᱨᱮᱱᱟᱜ ᱠᱩᱠᱞᱤ ᱵᱟᱪᱷᱟᱣ ᱢᱮ᱾',
    prompts: [
      'ᱤᱧᱟᱜ ᱴᱚᱢᱟᱴᱚ ᱞᱟᱹᱜᱤᱫ ᱡᱚᱛᱚ ᱠᱷᱚᱱ ᱱᱟᱯᱟᱭ ᱫᱟᱢ ᱚᱠᱟᱨᱮ ᱧᱟᱢᱚᱜᱼᱟ?',
      'ᱤᱧᱟᱜ ᱵᱤᱰ ᱟᱨ ᱨᱤᱣᱟᱨᱰ ᱯᱚᱭᱮᱱᱴ ᱩᱫᱩᱜ ᱢᱮ᱾',
      '200 ᱠᱤᱞᱳ ᱪᱟᱥ 150 ᱠᱤᱢᱤ ᱤᱫᱤ ᱞᱟᱹᱜᱤᱫ ᱛᱤᱱᱟᱹᱜ ᱠᱷᱚᱨᱚᱪ ᱦᱩᱭᱩᱜᱼᱟ?',
    ],
  },
];

export function getLanguageMeta(code: string): ScheduledLanguageMeta {
  return (
    SCHEDULED_INDIAN_LANGUAGES.find((l) => l.code === code) ||
    SCHEDULED_INDIAN_LANGUAGES[0]
  );
}

const enTranslation = {
  brand: 'AgriConnect AI',
  tagline: 'From Farm to Market, Smarter and Faster',
  freeBanner: 'Farmer registration and marketplace trading are always 100% FREE.',
  loginTitle: 'Choose Your Portal Role',
  loginSubtitle: 'Sign in with your 10-digit mobile number and Demo OTP (123456).',
  roles: {
    farmer: 'Farmer',
    buyer: 'Buyer',
    logistics_partner: 'Logistics Partner',
    trading_centre: 'Trading Centre',
    admin: 'Admin',
  },
  roleDesc: {
    farmer: 'List crops, receive live bids, confirm perishable early orders & earn rewards.',
    buyer: 'Bid in real time, pre-book perishable harvests & pay via sandbox wallet.',
    logistics_partner: 'Accept cold-chain loads, share GPS & inspect freight demand.',
    trading_centre: 'Manage bulk lots, aggregated early-order demand & price boards.',
    admin: 'Verify accounts, oversee transactions, disputes, reviews & drone sim.',
  },
  nav: {
    dashboard: 'Dashboard',
    marketplace: 'Live Marketplace',
    myCrops: 'My Crop Listings',
    earlyOrders: 'Perishable Early Orders',
    transactions: 'Transactions & Receipts',
    wallet: 'Sandbox Wallet',
    rewards: 'Farmer Rewards',
    tradingCentre: 'Trading Centre Hub',
    logistics: 'Logistics & Cold-Chain',
    assistant: 'Voice & AI Assistant',
    admin: 'Admin Overview',
  },
  actions: {
    requestOtp: 'Send Demo OTP',
    verifyLogin: 'Verify & Enter Workspace',
    signOut: 'Sign Out',
    listCrop: 'List New Crop',
    placeBid: 'Place Live Bid',
    acceptBid: 'Accept Bid',
    rejectBid: 'Reject',
    preBook: 'Pre-Book Early Order (20% Advance)',
    confirmOrder: 'Confirm Order (+30 pts)',
    rejectRefund: 'Reject & Refund 20%',
    harvestFailed: 'Harvest Failed (Refund 20%)',
    addMoney: 'Add Money (Sandbox)',
    payNow: 'Pay from Sandbox Wallet',
  },
};

type TranslationShape = typeof enTranslation;

function makeTranslation(overrides: Partial<TranslationShape>): TranslationShape {
  return {
    ...enTranslation,
    ...overrides,
    roles: { ...enTranslation.roles, ...(overrides.roles || {}) },
    roleDesc: { ...enTranslation.roleDesc, ...(overrides.roleDesc || {}) },
    nav: { ...enTranslation.nav, ...(overrides.nav || {}) },
    actions: { ...enTranslation.actions, ...(overrides.actions || {}) },
  };
}

const resources: Record<string, { translation: TranslationShape }> = {
  en: { translation: enTranslation },
  kn: {
    translation: makeTranslation({
      tagline: 'ಹೊಲದಿಂದ ಮಾರುಕಟ್ಟೆಗೆ — ವೇಗವಾಗಿ ಮತ್ತು ಬುದ್ಧಿವಂತಿಕೆಯಿಂದ',
      freeBanner: 'ರೈತರ ನೋಂದಣಿ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ವ್ಯಾಪಾರ ಯಾವಾಗಲೂ 100% ಉಚಿತವಾಗಿದೆ.',
      loginTitle: 'ನಿಮ್ಮ ಪೋರ್ಟಲ್ ಪಾತ್ರವನ್ನು ಆಯ್ಕೆಮಾಡಿ',
      loginSubtitle: 'ನಿಮ್ಮ 10-ಅಂಕಿಯ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಮತ್ತು ಡೆಮೊ OTP (123456) ಮೂಲಕ ಲಾಗಿನ್ ಆಗಿ.',
      roles: {
        farmer: 'ರೈತ',
        buyer: 'ಖರೀದಿದಾರ',
        logistics_partner: 'ಸಾರಿಗೆ ಪಾಲುದಾರ',
        trading_centre: 'ವ್ಯಾಪಾರ ಕೇಂದ್ರ',
        admin: 'ನಿರ್ವಾಹಕ',
      },
      roleDesc: {
        farmer: 'ಬೆಳೆಗಳನ್ನು ಪಟ್ಟಿ ಮಾಡಿ, ನೇರ ಬಿಡ್ ಪಡೆಯಿರಿ, ಮುಂಗಡ ಆರ್ಡರ್ ದೃಢೀಕರಿಸಿ ಮತ್ತು ಅಂಕ ಗಳಿಸಿ.',
        buyer: 'ನೇರ ಬಿಡ್ ಮಾಡಿ, ಹಾಳಾಗುವ ಬೆಳೆ ಮುಂಗಡ ಬುಕ್ ಮಾಡಿ ಮತ್ತು ಸ್ಯಾಂಡ್‌ಬಾಕ್ಸ್ ವ್ಯಾಲೆಟ್ ಬಳಸಿ.',
        logistics_partner: 'ಕೋಲ್ಡ್-ಚೈನ್ ಲೋಡ್ ಸ್ವೀಕರಿಸಿ, GPS ಹಂಚಿಕೊಳ್ಳಿ ಮತ್ತು ಸರಕು ಬೇಡಿಕೆ ನೋಡಿ.',
        trading_centre: 'ಬೃಹತ್ ಲಾಟ್‌ಗಳು, ಒಟ್ಟು ಮುಂಗಡ ಬೇಡಿಕೆ ಮತ್ತು ಬೆಲೆ ಫಲಕವನ್ನು ನಿರ್ವಹಿಸಿ.',
        admin: 'ಖಾತೆ ಪರಿಶೀಲನೆ, ವಹಿವಾಟು, ವಿವಾದಗಳು ಮತ್ತು ಡ್ರೋನ್ ಸಿಮ್ಯುಲೇಶನ್ ಮೇಲ್ವಿಚಾರಣೆ.',
      },
      nav: {
        dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
        marketplace: 'ನೇರ ಮಾರುಕಟ್ಟೆ',
        myCrops: 'ನನ್ನ ಬೆಳೆ ಪಟ್ಟಿಗಳು',
        earlyOrders: 'ಮುಂಗಡ ಆರ್ಡರ್‌ಗಳು',
        transactions: 'ವಹಿವಾಟು ಮತ್ತು ರಸೀದಿ',
        wallet: 'ಸ್ಯಾಂಡ್‌ಬಾಕ್ಸ್ ವ್ಯಾಲೆಟ್',
        rewards: 'ರೈತ ಬಹುಮಾನಗಳು',
        tradingCentre: 'ವ್ಯಾಪಾರ ಕೇಂದ್ರ ಹಬ್',
        logistics: 'ಸಾರಿಗೆ ಮತ್ತು ಕೋಲ್ಡ್-ಚೈನ್',
        assistant: 'ಧ್ವನಿ ಮತ್ತು AI ಸಹಾಯಕ',
        admin: 'ನಿರ್ವಾಹಕ ಕನ್ಸೋಲ್',
      },
      actions: {
        requestOtp: 'ಡೆಮೊ OTP ಕಳುಹಿಸಿ',
        verifyLogin: 'ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಪ್ರವೇಶಿಸಿ',
        signOut: 'ಲಾಗ್ ಔಟ್',
        listCrop: 'ಹೊಸ ಬೆಳೆ ಸೇರಿಸಿ',
        placeBid: 'ನೇರ ಬಿಡ್ ಸಲ್ಲಿಸಿ',
        acceptBid: 'ಬಿಡ್ ಸ್ವೀಕರಿಸಿ',
        rejectBid: 'ತಿರಸ್ಕರಿಸಿ',
        preBook: 'ಮುಂಗಡ ಬುಕ್ ಮಾಡಿ (20% ಮುಂಗಡ)',
        confirmOrder: 'ಆರ್ಡರ್ ದೃಢೀಕರಿಸಿ (+30 ಅಂಕ)',
        rejectRefund: 'ತಿರಸ್ಕರಿಸಿ ಮತ್ತು 20% ಮರುಪಾವತಿ',
        harvestFailed: 'ಬೆಳೆ ವಿಫಲ (20% ಮರುಪಾವತಿ)',
        addMoney: 'ಹಣ ಸೇರಿಸಿ (ಸ್ಯಾಂಡ್‌ಬಾಕ್ಸ್)',
        payNow: 'ವ್ಯಾಲೆಟ್‌ನಿಂದ ಪಾವತಿಸಿ',
      },
    }),
  },
  hi: {
    translation: makeTranslation({
      tagline: 'खेत से बाज़ार तक, स्मार्ट और तेज़',
      freeBanner: 'किसानों का पंजीकरण और मंडी व्यापार हमेशा 100% मुफ़्त है।',
      loginTitle: 'अपनी पोर्टल भूमिका चुनें',
      loginSubtitle: 'अपने 10-अंकीय मोबाइल नंबर और डेमो OTP (123456) से लॉगिन करें।',
      roles: {
        farmer: 'किसान',
        buyer: 'खरीदार',
        logistics_partner: 'लॉजिस्टिक्स पार्टनर',
        trading_centre: 'व्यापार केंद्र',
        admin: 'एडमिन',
      },
      roleDesc: {
        farmer: 'फसल सूचीबद्ध करें, लाइव बोली पाएं, अर्ली ऑर्डर कन्फर्म करें और रिवॉर्ड कमाएं।',
        buyer: 'लाइव बोली लगाएं, शीघ्र खराब होने वाली फसल प्री-बुक करें और सैंडबॉक्स वॉलेट उपयोग करें।',
        logistics_partner: 'कोल्ड-चेन लोड स्वीकार करें, GPS साझा करें और माल मांग देखें।',
        trading_centre: 'थोक लॉट, कुल अर्ली-ऑर्डर मांग और मूल्य बोर्ड प्रबंधित करें।',
        admin: 'उपयोगकर्ता सत्यापन, लेन-देन, विवाद और ड्रोन सिमुलेशन की निगरानी।',
      },
      nav: {
        dashboard: 'डैशबोर्ड',
        marketplace: 'लाइव मार्केटप्लेस',
        myCrops: 'मेरी फसल सूचियां',
        earlyOrders: 'पेरिशेबल अर्ली ऑर्डर',
        transactions: 'लेन-देन और रसीदें',
        wallet: 'सैंडबॉक्स वॉलेट',
        rewards: 'किसान रिवॉर्ड्स',
        tradingCentre: 'व्यापार केंद्र हब',
        logistics: 'लॉजिस्टिक्स और कोल्ड-चेन',
        assistant: 'वॉइस और AI सहायक',
        admin: 'एडमिन अवलोकन',
      },
      actions: {
        requestOtp: 'डेमो OTP भेजें',
        verifyLogin: 'सत्यापित करें और प्रवेश करें',
        signOut: 'लॉग आउट',
        listCrop: 'नई फसल जोड़ें',
        placeBid: 'लाइव बोली लगाएं',
        acceptBid: 'बोली स्वीकार करें',
        rejectBid: 'अस्वीकार करें',
        preBook: 'अर्ली ऑर्डर बुक करें (20% एडवांस)',
        confirmOrder: 'ऑर्डर कन्फर्म करें (+30 अंक)',
        rejectRefund: 'अस्वीकार और 20% रिफंड',
        harvestFailed: 'फसल विफल (20% रिफंड)',
        addMoney: 'पैसे जोड़ें (सैंडबॉक्स)',
        payNow: 'सैंडबॉक्स वॉलेट से भुगतान',
      },
    }),
  },
  ta: {
    translation: makeTranslation({
      tagline: 'வயலில் இருந்து சந்தைக்கு — வேகமாகவும் புத்திசாலித்தனமாகவும்',
      freeBanner: 'விவசாயிகள் பதிவு மற்றும் சந்தை வர்த்தகம் எப்போதும் 100% இலவசம்.',
      loginTitle: 'உங்கள் பங்கைத் தேர்ந்தெடுக்கவும்',
      roles: { farmer: 'விவசாயி', buyer: 'வாங்குபவர்', logistics_partner: 'போக்குவரத்து', trading_centre: 'வர்த்தக மையம்', admin: 'நிர்வாகி' },
      nav: {
        dashboard: 'முகப்பு',
        marketplace: 'நேரடி சந்தை',
        myCrops: 'என் பயிர்கள்',
        earlyOrders: 'முன்பதிவு ஆர்டர்கள்',
        transactions: 'பரிவர்த்தனைகள்',
        wallet: 'சோதனை பணப்பை',
        rewards: 'விவசாயி வெகுமதிகள்',
        tradingCentre: 'வர்த்தக மையம்',
        logistics: 'குளிர்சாதன போக்குவரத்து',
        assistant: 'குரல் & AI உதவியாளர்',
        admin: 'நிர்வாகம்',
      },
      actions: { ...enTranslation.actions, signOut: 'வெளியேறு', listCrop: 'புதிய பயிர் சேர்க்கவும்' },
    }),
  },
  te: {
    translation: makeTranslation({
      tagline: 'పొలం నుండి మార్కెట్‌కు — మరింత వేగంగా మరియు తెలివిగా',
      freeBanner: 'రైతుల నమోదు మరియు మార్కెట్ వ్యాపారం ఎల్లప్పుడూ 100% ఉచితం.',
      loginTitle: 'మీ పోర్టల్ పాత్రను ఎంచుకోండి',
      roles: { farmer: 'రైతు', buyer: 'కొనుగోలుదారు', logistics_partner: 'రవాణా భాగస్వామి', trading_centre: 'వ్యాపార కేంద్రం', admin: 'అడ్మిన్' },
      nav: {
        dashboard: 'డాష్‌బోర్డ్',
        marketplace: 'లైవ్ మార్కెట్',
        myCrops: 'నా పంటలు',
        earlyOrders: 'ముందస్తు ఆర్డర్లు',
        transactions: 'లావాదేవీలు',
        wallet: 'శాండ్‌బాక్స్ వాలెట్',
        rewards: 'రైతు రివార్డులు',
        tradingCentre: 'ట్రేడింగ్ సెంటర్',
        logistics: 'కోల్డ్-చైన్ రవాణా',
        assistant: 'వాయిస్ & AI సహాయకుడు',
        admin: 'అడ్మిన్',
      },
      actions: { ...enTranslation.actions, signOut: 'సైన్ అవుట్', listCrop: 'కొత్త పంట చేర్చండి' },
    }),
  },
  mr: {
    translation: makeTranslation({
      tagline: 'शेतापासून बाजारापर्यंत — अधिक स्मार्ट आणि जलद',
      freeBanner: 'शेतकरी नोंदणी आणि बाजार व्यापार नेहमी 100% मोफत आहे.',
      loginTitle: 'तुमची भूमिका निवडा',
      roles: { farmer: 'शेतकरी', buyer: 'खरेदीदार', logistics_partner: 'वाहतूक भागीदार', trading_centre: 'व्यापार केंद्र', admin: 'प्रशासक' },
      nav: {
        dashboard: 'डॅशबोर्ड',
        marketplace: 'थेट बाजारपेठ',
        myCrops: 'माझी पिके',
        earlyOrders: 'अर्ली ऑर्डर',
        transactions: 'व्यवहार व पावत्या',
        wallet: 'सँडबॉक्स वॉलेट',
        rewards: 'शेतकरी बक्षिसे',
        tradingCentre: 'व्यापार केंद्र',
        logistics: 'कोल्ड-चेन वाहतूक',
        assistant: 'व्हॉइस आणि AI सहाय्यक',
        admin: 'प्रशासक',
      },
      actions: { ...enTranslation.actions, signOut: 'बाहेर पडा', listCrop: 'नवीन पीक जोडा' },
    }),
  },
  ml: {
    translation: makeTranslation({
      tagline: 'പാടത്തുനിന്ന് വിപണിയിലേക്ക് — വേഗത്തിലും ബുദ്ധിപരമായും',
      freeBanner: 'കർഷക രജിസ്ട്രേഷനും വിപണി വ്യാപാരവും എപ്പോഴും 100% സൗജന്യം.',
      loginTitle: 'നിങ്ങളുടെ റോൾ തിരഞ്ഞെടുക്കുക',
      roles: { farmer: 'കർഷകൻ', buyer: 'വാങ്ങുന്നയാൾ', logistics_partner: 'ഗതാഗത പങ്കാളി', trading_centre: 'വ്യാപാര കേന്ദ്രം', admin: 'അഡ്മിൻ' },
      nav: {
        dashboard: 'ഡാഷ്‌ബോർഡ്',
        marketplace: 'തത്സമയ വിപണി',
        myCrops: 'എന്റെ വിളകൾ',
        earlyOrders: 'മുൻകൂർ ഓർഡറുകൾ',
        transactions: 'ഇടപാടുകൾ',
        wallet: 'സാൻഡ്‌ബോക്സ് വാലറ്റ്',
        rewards: 'കർഷക റിവാർഡുകൾ',
        tradingCentre: 'വ്യാപാര കേന്ദ്രം',
        logistics: 'കോൾഡ്-ചെയിൻ ഗതാഗതം',
        assistant: 'വോയ്‌സ് & AI സഹായി',
        admin: 'അഡ്മിൻ',
      },
      actions: { ...enTranslation.actions, signOut: 'സൈൻ ഔട്ട്', listCrop: 'പുതിയ വിള ചേർക്കുക' },
    }),
  },
  gu: {
    translation: makeTranslation({
      tagline: 'ખેતરથી બજાર સુધી — સ્માર્ટ અને ઝડપી',
      freeBanner: 'ખેડૂત નોંધણી અને બજાર વેપાર હંમેશા 100% મફત છે.',
      loginTitle: 'તમારી ભૂમિકા પસંદ કરો',
      roles: { farmer: 'ખેડૂત', buyer: 'ખરીદદાર', logistics_partner: 'લોજિસ્ટિક્સ', trading_centre: 'વેપાર કેન્દ્ર', admin: 'એડમિન' },
      nav: {
        dashboard: 'ડેશબોર્ડ',
        marketplace: 'લાઇવ માર્કેટપ્લેસ',
        myCrops: 'મારા પાક',
        earlyOrders: 'અર્લી ઓર્ડર',
        transactions: 'વ્યવહારો',
        wallet: 'સેન્ડબોક્સ વોલેટ',
        rewards: 'ખેડૂત રિવોર્ડ્સ',
        tradingCentre: 'ટ્રેડિંગ સેન્ટર',
        logistics: 'કોલ્ડ-ચેઇન લોજિસ્ટિક્સ',
        assistant: 'વોઇસ અને AI સહાયક',
        admin: 'એડમિન',
      },
      actions: { ...enTranslation.actions, signOut: 'સાઇન આઉટ', listCrop: 'નવો પાક ઉમેરો' },
    }),
  },
  bn: {
    translation: makeTranslation({
      tagline: 'খামার থেকে বাজারে — আরও স্মার্ট ও দ্রুত',
      freeBanner: 'কৃষক নিবন্ধন এবং বাজার বাণিজ্য সর্বদা ১০০% বিনামূল্যে।',
      loginTitle: 'আপনার ভূমিকা নির্বাচন করুন',
      roles: { farmer: 'কৃষক', buyer: 'ক্রেতা', logistics_partner: 'পরিবহন অংশীদার', trading_centre: 'বাণিজ্য কেন্দ্র', admin: 'অ্যাডমিন' },
      nav: {
        dashboard: 'ড্যাশবোর্ড',
        marketplace: 'লাইভ মার্কেট',
        myCrops: 'আমার ফসল',
        earlyOrders: 'আগাম অর্ডার',
        transactions: 'লেনদেন ও রসিদ',
        wallet: 'স্যান্ডবক্স ওয়ালেট',
        rewards: 'কৃষক পুরস্কার',
        tradingCentre: 'ট্রেডিং সেন্টার',
        logistics: 'কোল্ড-চেইন পরিবহন',
        assistant: 'ভয়েস ও AI সহায়ক',
        admin: 'অ্যাডমিন',
      },
      actions: { ...enTranslation.actions, signOut: 'সাইন আউট', listCrop: 'নতুন ফসল যোগ করুন' },
    }),
  },
  pa: {
    translation: makeTranslation({
      tagline: 'ਖੇਤ ਤੋਂ ਮੰਡੀ ਤੱਕ — ਸਮਾਰਟ ਅਤੇ ਤੇਜ਼',
      freeBanner: 'ਕਿਸਾਨ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਅਤੇ ਮੰਡੀ ਵਪਾਰ ਹਮੇਸ਼ਾ 100% ਮੁਫ਼ਤ ਹੈ।',
      loginTitle: 'ਆਪਣੀ ਭੂਮਿਕਾ ਚੁਣੋ',
      roles: { farmer: 'ਕਿਸਾਨ', buyer: 'ਖਰੀਦਦਾਰ', logistics_partner: 'ਲੌਜਿਸਟਿਕਸ', trading_centre: 'ਵਪਾਰ ਕੇਂਦਰ', admin: 'ਐਡਮਿਨ' },
      nav: {
        dashboard: 'ਡੈਸ਼ਬੋਰਡ',
        marketplace: 'ਲਾਈਵ ਮਾਰਕੀਟ',
        myCrops: 'ਮੇਰੀਆਂ ਫ਼ਸਲਾਂ',
        earlyOrders: 'ਅਗਾਊਂ ਆਰਡਰ',
        transactions: 'ਲੈਣ-ਦੇਣ',
        wallet: 'ਸੈਂਡਬੌਕਸ ਵਾਲਿਟ',
        rewards: 'ਕਿਸਾਨ ਇਨਾਮ',
        tradingCentre: 'ਟ੍ਰੇਡਿੰਗ ਸੈਂਟਰ',
        logistics: 'ਕੋਲਡ-ਚੇਨ ਲੌਜਿਸਟਿਕਸ',
        assistant: 'ਵੌਇਸ ਅਤੇ AI ਸਹਾਇਕ',
        admin: 'ਐਡਮਿਨ',
      },
      actions: { ...enTranslation.actions, signOut: 'ਸਾਈਨ ਆਉਟ', listCrop: 'ਨਵੀਂ ਫ਼ਸਲ ਜੋੜੋ' },
    }),
  },
  or: {
    translation: makeTranslation({
      tagline: 'କ୍ଷେତରୁ ବଜାରକୁ — ଅଧିକ ସ୍ମାର୍ଟ ଓ ଦ୍ରୁତ',
      freeBanner: 'ଚାଷୀ ପଞ୍ଜୀକରଣ ଏବଂ ବଜାର ବାଣିଜ୍ୟ ସର୍ବଦା 100% ମାଗଣା।',
      loginTitle: 'ଆପଣଙ୍କ ଭୂମିକା ବାଛନ୍ତୁ',
      roles: { farmer: 'ଚାଷୀ', buyer: 'କ୍ରେତା', logistics_partner: 'ପରିବହନ', trading_centre: 'ବାଣିଜ୍ୟ କେନ୍ଦ୍ର', admin: 'ଆଡମିନ୍' },
      nav: {
        dashboard: 'ଡ୍ୟାସବୋର୍ଡ',
        marketplace: 'ଲାଇଭ୍ ମାର୍କେଟ୍',
        myCrops: 'ମୋ ଫସଲ',
        earlyOrders: 'ଅଗ୍ରୀମ ଅର୍ଡର',
        transactions: 'କାରବାର',
        wallet: 'ୱାଲେଟ୍',
        rewards: 'ଚାଷୀ ପୁରସ୍କାର',
        tradingCentre: 'ଟ୍ରେଡିଂ ସେଣ୍ଟର',
        logistics: 'କୋଲ୍ଡ-ଚେନ୍ ପରିବହନ',
        assistant: 'ଭଏସ୍ ଓ AI ସହାୟକ',
        admin: 'ଆଡମିନ୍',
      },
      actions: { ...enTranslation.actions, signOut: 'ସାଇନ୍ ଆଉଟ୍', listCrop: 'ନୂଆ ଫସଲ ଯୋଡ଼ନ୍ତୁ' },
    }),
  },
  ur: {
    translation: makeTranslation({
      tagline: 'کھیت سے منڈی تک — تیز اور ہوشیار',
      freeBanner: 'کسانوں کی رجسٹریشن اور منڈی تجارت ہمیشہ 100% مفت ہے۔',
      loginTitle: 'اپنا کردار منتخب کریں',
      roles: { farmer: 'کسان', buyer: 'خریدار', logistics_partner: 'لاجسٹکس', trading_centre: 'تجارتی مرکز', admin: 'ایڈمن' },
      nav: {
        dashboard: 'ڈیش بورڈ',
        marketplace: 'لائیو مارکیٹ',
        myCrops: 'میری فصلیں',
        earlyOrders: 'پیشگی آرڈرز',
        transactions: 'لین دین',
        wallet: 'سینڈ باکس والٹ',
        rewards: 'کسان انعامات',
        tradingCentre: 'ٹریڈنگ سینٹر',
        logistics: 'کولڈ چین لاجسٹکس',
        assistant: 'وائس اور AI اسسٹنٹ',
        admin: 'ایڈمن',
      },
      actions: { ...enTranslation.actions, signOut: 'سائن آؤٹ', listCrop: 'نئی فصل شامل کریں' },
    }),
  },
  as: {
    translation: makeTranslation({
      tagline: 'খেতিপথাৰৰ পৰা বজাৰলৈ — অধিক স্মাৰ্ট আৰু দ্ৰুত',
      freeBanner: 'কৃষকৰ পঞ্জীয়ন আৰু বজাৰ ব্যৱসায় সদায় ১০০% বিনামূলীয়া।',
      loginTitle: 'আপোনাৰ ভূমিকা বাছনি কৰক',
      roles: { farmer: 'কৃষক', buyer: 'ক্ৰেতা', logistics_partner: 'পৰিবহন', trading_centre: 'বাণিজ্য কেন্দ্ৰ', admin: 'এডমিন' },
      nav: { ...enTranslation.actions, ...enTranslation.nav, assistant: 'ভইচ আৰু AI সহায়ক', dashboard: 'ডেশ্ববৰ্ড', marketplace: 'লাইভ বজাৰ' },
    }),
  },
  kok: {
    translation: makeTranslation({
      tagline: 'शेतापासून बाजारात — स्मार्ट आनी वेगवान',
      freeBanner: 'शेतकारांची नोंदणी आनी बाजार व्यापार सदांच 100% मोफत आसा.',
      loginTitle: 'तुमची भूमिका निवडात',
      roles: { farmer: 'शेतकरी', buyer: 'खरेदीदार', logistics_partner: 'वाहतूक', trading_centre: 'व्यापार केंद्र', admin: 'अ‍ॅडमिन' },
      nav: { ...enTranslation.nav, assistant: 'व्हॉइस आनी AI सहाय्यक', dashboard: 'डॅशबोर्ड', marketplace: 'लाइव्ह बाजारपेठ' },
    }),
  },
  ks: {
    translation: makeTranslation({
      tagline: 'ज़मीन प्यठ बाज़ारस ताम — तेज़ तअ होशियार',
      freeBanner: 'ज़मींदार रजिस्ट्रेशन तअ मंडी तिजारत हमेशा 100% मुफ्त छ।',
      loginTitle: 'پنُن رول ژارِو',
      roles: { farmer: 'ज़मींदार', buyer: 'ख़रीददार', logistics_partner: 'ट्रांसपोर्ट', trading_centre: 'व्यापार केंद्र', admin: 'एडमिन' },
      nav: { ...enTranslation.nav, assistant: 'आवाज़ तअ AI मददगार' },
    }),
  },
  mni: {
    translation: makeTranslation({
      tagline: 'লৌবুক্তগী কৈথেল ফাওবা — হেন্না স্মার্ত অমসুং থুনা',
      freeBanner: 'লৌমী রেজিস্ত্রেসন অমসুং কৈথেল লল্লোন-ইতিক মতম পুম্নমক্তা ১০০% লেম্না ওই।',
      loginTitle: 'নহাক্কী থৌদাং খনবীয়ু',
      roles: { farmer: 'লৌমী', buyer: 'লৈবা মী', logistics_partner: 'পোৎ পুথোক-পুশিন', trading_centre: 'লল্লোন-ইতিক কেন্দ্র', admin: 'এদমিন' },
      nav: { ...enTranslation.nav, assistant: 'খোল্লাও অমসুং AI মতেং পাংবা' },
    }),
  },
  ne: {
    translation: makeTranslation({
      tagline: 'खेतदेखि बजारसम्म — अझ स्मार्ट र छिटो',
      freeBanner: 'किसान दर्ता र बजार व्यापार सधैं १००% निःशुल्क छ।',
      loginTitle: 'आफ्नो भूमिका छान्नुहोस्',
      roles: { farmer: 'किसान', buyer: 'खरिददार', logistics_partner: 'ढुवानी साझेदार', trading_centre: 'व्यापार केन्द्र', admin: 'प्रशासक' },
      nav: { ...enTranslation.nav, assistant: 'भ्वाइस र AI सहायक', dashboard: 'ड्यासबोर्ड', marketplace: 'लाइभ मार्केट' },
    }),
  },
  sa: {
    translation: makeTranslation({
      tagline: 'क्षेत्रात् आपणं प्रति — शीघ्रं चतुरं च',
      freeBanner: 'कृषकपञ्जीकरणं विपणिवाणिज्यं च सर्वदा १००% निःशुल्कम् अस्ति।',
      loginTitle: 'स्वकीयां भूमिकां चिनोतु',
      roles: { farmer: 'कृषकः', buyer: 'क्रेता', logistics_partner: 'परिवहनसहायकः', trading_centre: 'वाणिज्यकेन्द्रम्', admin: 'प्रशासकः' },
      nav: { ...enTranslation.nav, assistant: 'ध्वनि-AI सहायकः', dashboard: 'मुख्यपटलम्', marketplace: 'जीवद्विपणिः' },
    }),
  },
  sd: {
    translation: makeTranslation({
      tagline: 'کيت کان بازار تائين — تيز ۽ سمارٽ',
      freeBanner: 'هاري رجسٽريشن ۽ منڊي واپار هميشه 100% مفت آهي.',
      loginTitle: 'پنهنجو ڪردار چونڊيو',
      roles: { farmer: 'هاري', buyer: 'خريدار', logistics_partner: 'ٽرانسپورٽ', trading_centre: 'واپار مرڪز', admin: 'ايڊمن' },
      nav: { ...enTranslation.nav, assistant: 'وائس ۽ AI مددگار' },
    }),
  },
  mai: {
    translation: makeTranslation({
      tagline: 'खेत सँ बाजार धरि — स्मार्ट आ तेज',
      freeBanner: 'किसानक पंजीकरण आ मंडी व्यापार हमेशा 100% निःशुल्क अछि।',
      loginTitle: 'अपन भूमिका चुनू',
      roles: { farmer: 'किसान', buyer: 'खरीदार', logistics_partner: 'परिवहन', trading_centre: 'व्यापार केंद्र', admin: 'एडमिन' },
      nav: { ...enTranslation.nav, assistant: 'वॉइस आ AI सहायक', dashboard: 'डैशबोर्ड', marketplace: 'लाइव बाजार' },
    }),
  },
  doi: {
    translation: makeTranslation({
      tagline: 'खेतै शा मंडी तगर — स्मार्ट ते तेज',
      freeBanner: 'किसानें दा पंजीकरण ते मंडी बपार हमेशा 100% मुफ्त ऐ।',
      loginTitle: 'अपनी भूमिका चुनो',
      roles: { farmer: 'किसान', buyer: 'खरीददार', logistics_partner: 'लॉजिस्टिक्स', trading_centre: 'बपार केंद्र', admin: 'एडमिन' },
      nav: { ...enTranslation.nav, assistant: 'वॉइस ते AI मददगार' },
    }),
  },
  brx: {
    translation: makeTranslation({
      tagline: 'आबादनिफ्राय हाथाइसिम — गोख्रों आरो सोलोंथाइ गोनां',
      freeBanner: 'आबादारि रेजिस्ट्रेसन आरो हाथाइ फालांगिया अरायबो १००% बेसेन नाङा।',
      loginTitle: 'नोंथांनि बिफावखौ सायख',
      roles: { farmer: 'आबादारि', buyer: 'बायग्रा', logistics_partner: 'दैथायग्रा', trading_centre: 'फालांगि मिरु', admin: 'एदमिन' },
      nav: { ...enTranslation.nav, assistant: 'खोनासं आरो AI हेफाजाबगिरि' },
    }),
  },
  sat: {
    translation: makeTranslation({
      tagline: 'ᱵᱟᱹᱫᱽ ᱠᱷᱚᱱ ᱵᱟᱡᱟᱨ ᱛᱮ — ᱞᱚᱜᱚᱱ ᱟᱨ ᱥᱢᱟᱨᱴ',
      freeBanner: 'ᱪᱟᱹᱥᱤ ᱧᱩᱛᱩᱢ ᱚᱞ ᱟᱨ ᱵᱟᱡᱟᱨ ᱵᱮᱯᱟᱨ ᱥᱟᱨᱟ ᱫᱤᱱ ᱑᱐᱐% ᱢᱟᱜᱽᱱᱟ ᱜᱮᱭᱟ᱾',
      loginTitle: 'ᱟᱢᱟᱜ ᱠᱟᱹᱢᱤ ᱵᱟᱪᱷᱟᱣ ᱢᱮ',
      roles: { farmer: 'ᱪᱟᱹᱥᱤ', buyer: 'ᱠᱤᱨᱤᱧᱤᱡ', logistics_partner: 'ᱥᱟᱜᱟᱲᱚᱢ', trading_centre: 'ᱵᱮᱯᱟᱨ ᱛᱟᱞᱢᱟ', admin: 'ᱮᱰᱢᱤᱱ' },
      nav: { ...enTranslation.nav, assistant: 'ᱟᱲᱟᱝ ᱟᱨ AI ᱜᱚᱲᱚ', dashboard: 'ᱰᱮᱥᱵᱳᱨᱰ', marketplace: 'ᱞᱟᱭᱤᱵᱽ ᱵᱟᱡᱟᱨ' },
    }),
  },
};

i18n.use(initReactI18next).init({
  resources,
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
});

export default i18n;
