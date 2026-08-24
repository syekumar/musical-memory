import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'

// Embedded translations for mobile
const resources = {
  en: {
    translation: {
      nav: { home: "Home", scanMood: "Scan Mood", recommended: "Playlists", favorites: "Favorites", moodStats: "Stats", profile: "Profile", settings: "Settings", logout: "Log Out" },
      dashboard: { welcome: "Welcome back", selectMood: "Select Mood State", recommendedForYou: "Recommended For You", basedOnMood: "Based On Your Mood", browseCatalog: "Browse Catalog" },
      detect: { title: "Emotion Scanner", subtitle: "Discover music matching your emotion", scanBtn: "Scan Face Emotion", typingBtn: "Typing Sentiment", weatherBtn: "Weather Mood", pulseBtn: "Pulse & Vibe" },
      playlists: { title: "Mood Playlists", subtitle: "AI Curated journeys" },
      favorites: { title: "Favorites Vault", subtitle: "Your cherished tracks" }
    }
  },
  te: {
    translation: {
      nav: { home: "హోమ్", scanMood: "మూడ్ స్కాన్", recommended: "ప్లేలిస్ట్‌లు", favorites: "ఇష్టమైనవి", moodStats: "గణాంకాలు", profile: "ప్రొఫైల్", settings: "సెట్టింగ్‌లు", logout: "లాగ్ అవుట్" },
      dashboard: { welcome: "స్వాగతం", selectMood: "మీ మూడ్ ఎంచుకోండి", recommendedForYou: "మీ కోసం సిఫార్సులు", basedOnMood: "మీ మూడ్ ఆధారంగా", browseCatalog: "పాటల జాబితా" },
      detect: { title: "ఎమోషన్ స్కానర్", subtitle: "మీ భావోద్వేగానికి సరిపోయే సంగీతాన్ని కనుగొనండి", scanBtn: "ఫేస్ స్కాన్", typingBtn: "టైపింగ్ సెంటిమెంట్", weatherBtn: "వాతావరణ మూడ్", pulseBtn: "పల్స్ & వైబ్" },
      playlists: { title: "మూడ్ ప్లేలిస్ట్‌లు", subtitle: "AI రూపొందించిన సంగీతం" },
      favorites: { title: "ఇష్టమైన పాటలు", subtitle: "మీ ప్రత్యేక సేకరణ" }
    }
  },
  hi: {
    translation: {
      nav: { home: "होम", scanMood: "मूड स्कैन", recommended: "प्लेलिस्ट", favorites: "पसंदीदा", moodStats: "आँकड़े", profile: "प्रोफाइल", settings: "सेटिंग्स", logout: "लॉग आउट" },
      dashboard: { welcome: "स्वागत है", selectMood: "मूड चुनें", recommendedForYou: "आपके लिए खास", basedOnMood: "आपके मूड पर आधारित", browseCatalog: "कैटलॉग देखें" },
      detect: { title: "इमोशन स्कैनर", subtitle: "अपनी भावना से मेल खाने वाला संगीत खोजें", scanBtn: "फेस स्कैन", typingBtn: "टाइपिंग मूड", weatherBtn: "मौसम मूड", pulseBtn: "पल्स और वाइब" },
      playlists: { title: "मूड प्लेलिस्ट", subtitle: "AI द्वारा बनाई गई प्लेलिस्ट" },
      favorites: { title: "पसंदीदा गाने", subtitle: "आपके पसंदीदा ट्रैक" }
    }
  },
  ta: {
    translation: {
      nav: { home: "முகப்பு", scanMood: "மனநிலை ஸ்கேன்", recommended: "பிளேலிஸ்ட்கள்", favorites: "பிடித்தவை", moodStats: "புள்ளிவிவரம்", profile: "சுயவிவரம்", settings: "அமைப்புகள்", logout: "வெளியேறு" },
      dashboard: { welcome: "வரவேற்கிறோம்", selectMood: "மனநிலையைத் தேர்வுசெய்க", recommendedForYou: "உங்களுக்காக பரிந்துரைக்கப்பட்டது", basedOnMood: "உங்கள் மனநிலை அடிப்படையில்", browseCatalog: "பாடல்கள் பட்டியல்" },
      detect: { title: "உணர்ச்சி ஸ்கேனர்", subtitle: "உங்கள் மனநிலைக்கு ஏற்ற இசையைக் கண்டறியவும்" },
      playlists: { title: "மனநிலை பிளேலிஸ்ட்கள்", subtitle: "AI உருவாக்கிய பாடல்கள்" },
      favorites: { title: "பிடித்த பாடல்கள்", subtitle: "உங்கள் தொகுப்பு" }
    }
  },
  kn: {
    translation: {
      nav: { home: "ಮುಖಪುಟ", scanMood: "ಮೂಡ್ ಸ್ಕ್ಯಾನ್", recommended: "ಪ್ಲೇಪಟ್ಟಿಗಳು", favorites: "ಮೆಚ್ಚಿನವುಗಳು", moodStats: "ಅಂಕಿಅಂಶಗಳು", profile: "ಪ್ರೊಫೈಲ್", settings: "ಸೆಟ್ಟಿಂಗ್‌ಗಳು", logout: "ಲಾಗ್ ಔಟ್" },
      dashboard: { welcome: "ಸ್ವಾಗತ", selectMood: "ಮೂಡ್ ಆಯ್ಕೆಮಾಡಿ", recommendedForYou: "ನಿಮಗಾಗಿ ಶಿಫಾರಸು ಮಾಡಲಾಗಿದೆ" },
      detect: { title: "ಭಾವನೆ ಸ್ಕ್ಯಾನರ್", subtitle: "ನಿಮ್ಮ ಮನಸ್ಥಿತಿಗೆ ತಕ್ಕ ಸಂಗೀತವನ್ನು ಕಂಡುಕೊಳ್ಳಿ" }
    }
  },
  ml: {
    translation: {
      nav: { home: "ഹോം", scanMood: "മൂഡ് സ്കാൻ", recommended: "പ്ലേലിസ്റ്റുകൾ", favorites: "ഇഷ്ടപ്പെട്ടവ", moodStats: "സ്ഥിതിവിവരക്കണക്കുകൾ", profile: "പ്രൊഫൈൽ", settings: "ക്രമീകരണങ്ങൾ", logout: "ലോഗ് ഔട്ട്" },
      dashboard: { welcome: "സ്വാഗതം", selectMood: "മൂഡ് തിരഞ്ഞെടുക്കുക", recommendedForYou: "നിങ്ങൾക്കായി ശുപാർശ ചെയ്തത്" }
    }
  },
  pa: {
    translation: {
      nav: { home: "ਘਰ", scanMood: "ਮੂਡ ਸਕੈਨ", recommended: "ਪਲੇਲਿਸਟਾਂ", favorites: "ਮਨਪਸੰਦ", moodStats: "ਅੰਕੜੇ", profile: "ਪ੍ਰੋਫਾਈਲ", settings: "ਸੈਟਿੰਗਾਂ", logout: "ਲਾਗ ਆਉਟ" },
      dashboard: { welcome: "ਜੀ ਆਇਆਂ ਨੂੰ", selectMood: "ਮੂਡ ਚੁਣੋ", recommendedForYou: "ਤੁਹਾਡੇ ਲਈ ਸਿਫਾਰਸ਼ੀ" }
    }
  }
}

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', flag: '🇮🇳' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', flag: '🇮🇳' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', flag: '🇮🇳' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', flag: '🇮🇳' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', flag: '🇮🇳' },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', flag: '🇮🇳' }
]

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false
    }
  })

// Load saved language asynchronously
AsyncStorage.getItem('mood_language_code').then((code) => {
  if (code) {
    i18n.changeLanguage(code)
  }
})

export default i18n
