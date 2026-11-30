import i18n from "i18next";
import { initReactI18next } from "react-i18next";
const T = {
  tagline: ["Community issue reporting", "सामुदायिक समस्या रिपोर्टिंग", "సామాజిక సమస్యల నివేదన"],
  hero: ["See a problem. Report it. Watch it get fixed.", "समस्या देखें। रिपोर्ट करें। समाधान देखें।", "సమస్యను చూడండి. నివేదించండి. పరిష్కారం చూడండి."],
  login: ["Log in", "लॉग इन", "లాగిన్"], logout: ["Log out", "लॉग आउट", "లాగౌట్"], register: ["Create account", "खाता बनाएँ", "ఖాతా తెరవండి"],
  email: ["Email", "ईमेल", "ఇమెయిల్"], password: ["Password", "पासवर्ड", "పాస్‌వర్డ్"], name: ["Full name", "पूरा नाम", "పూర్తి పేరు"],
  pwHint: ["At least 8 characters", "कम से कम 8 अक्षर", "కనీసం 8 అక్షరాలు"],
  haveAccount: ["Already registered?", "पहले से पंजीकृत?", "ఇప్పటికే నమోదు చేశారా?"], noAccount: ["New here?", "नए हैं?", "కొత్తవారా?"],
  registered: ["Account created. Please log in.", "खाता बन गया। लॉग इन करें।", "ఖాతా తెరవబడింది. లాగిన్ అవ్వండి."],
  dashboard: ["Dashboard", "डैशबोर्ड", "డాష్‌బోర్డ్"], report: ["Report an issue", "समस्या बताएँ", "సమస్య నివేదించండి"],
  public: ["All issues", "सभी समस्याएँ", "అన్ని సమస్యలు"], mine: ["My reports", "मेरी रिपोर्ट", "నా నివేదికలు"], assignedMe: ["My assignments", "मेरे कार्य", "నా పనులు"],
  map: ["Map", "नक्शा", "పటం"], helpdesk: ["Helpdesk", "सहायता", "సహాయం"], analytics: ["Analytics", "विश्लेषण", "విశ్లేషణ"], officers: ["Officers", "अधिकारी", "అధికారులు"],
  total: ["Total", "कुल", "మొత్తం"], open: ["Open", "खुली", "తెరిచి ఉన్నవి"], resolved: ["Resolved", "हल हुई", "పరిష్కరించినవి"], overdue: ["Overdue", "समय-सीमा पार", "గడువు దాటినవి"],
  avgTime: ["Average fix time", "औसत समाधान समय", "సగటు పరిష్కార సమయం"], breach: ["Fixed after deadline", "समय-सीमा के बाद हल", "గడువు తర్వాత పరిష్కారం"], hours: ["h", "घं", "గం"],
  recent: ["Latest reports", "नवीनतम रिपोर्ट", "తాజా నివేదికలు"], title: ["Title", "शीर्षक", "శీర్షిక"], description: ["Description", "विवरण", "వివరణ"], category: ["Category", "श्रेणी", "వర్గం"],
  severity: ["Severity", "गंभीरता", "తీవ్రత"], status: ["Status", "स्थिति", "స్థితి"], photo: ["Photo", "फ़ोटो", "ఫోటో"], location: ["Location", "स्थान", "ప్రదేశం"],
  pinHint: ["Tap the map or drag the pin to the exact spot.", "सही जगह चुनने के लिए नक्शे पर टैप करें या पिन खींचें।", "ఖచ్చితమైన చోటుకు పటంపై నొక్కండి లేదా పిన్‌ను లాగండి."],
  useGps: ["Use my location", "मेरा स्थान", "నా ప్రదేశం"], gpsFail: ["Could not get your location", "स्थान नहीं मिला", "ప్రదేశం దొరకలేదు"], needPin: ["Choose a location on the map", "नक्शे पर स्थान चुनें", "పటంపై ప్రదేశం ఎంచుకోండి"],
  suggest: ["Suggest category", "श्रेणी सुझाएँ", "వర్గం సూచించండి"], suggested: ["Suggested", "सुझाव", "సూచన"],
  aiNote: ["Your text and photo may be sent to an AI service for this suggestion. You can change the result.", "सुझाव के लिए विवरण और फ़ोटो AI सेवा को भेजे जा सकते हैं। आप परिणाम बदल सकते हैं।", "సూచన కోసం వివరణ, ఫోటో AI సేవకు పంపబడవచ్చు. ఫలితాన్ని మీరు మార్చవచ్చు."],
  submit: ["Submit report", "रिपोर्ट भेजें", "నివేదిక పంపండి"], submitted: ["Report submitted", "रिपोर्ट भेजी गई", "నివేదిక పంపబడింది"],
  dupTitle: ["Already reported nearby?", "क्या यह पहले से रिपोर्ट है?", "ఇది ఇప్పటికే నివేదించారా?"], dupText: ["These open reports look similar. Supporting one helps it get noticed.", "ये रिपोर्ट मिलती-जुलती हैं। समर्थन करें।", "ఇవి ఒకేలా ఉన్నాయి. మద్దతు ఇవ్వండి."],
  support: ["Support", "समर्थन", "మద్దతు"], supported: ["Supported", "समर्थित", "మద్దతు ఇచ్చారు"], submitAnyway: ["Mine is different, submit", "मेरी अलग है, भेजें", "నాది వేరు, పంపండి"], match: ["match", "समानता", "పోలిక"],
  sortBy: ["Sort by", "क्रम", "క్రమం"], search: ["Search", "खोजें", "వెతకండి"], all: ["All", "सभी", "అన్నీ"], newest: ["Newest", "नवीनतम", "తాజావి"], upvotes: ["Most supported", "सर्वाधिक समर्थित", "ఎక్కువ మద్దతు"], due: ["Deadline", "समय-सीमा", "గడువు"],
  none: ["Nothing here yet.", "अभी कुछ नहीं।", "ఇంకా ఏమీ లేదు."], loadFail: ["Could not load this.", "लोड नहीं हुआ।", "లోడ్ కాలేదు."], retry: ["Try again", "फिर कोशिश करें", "మళ్ళీ ప్రయత్నించండి"],
  prev: ["Previous", "पिछला", "మునుపటి"], next: ["Next", "अगला", "తదుపరి"], back: ["Back", "वापस", "వెనుకకు"],
  timeline: ["Timeline", "समयरेखा", "కాలక్రమం"], before: ["Before", "पहले", "ముందు"], after: ["After", "बाद में", "తర్వాత"], escalated: ["Escalated", "उच्च स्तर पर भेजी गई", "పై స్థాయికి పంపబడింది"],
  note: ["Note", "टिप्पणी", "గమనిక"], actions: ["Actions", "कार्रवाई", "చర్యలు"], assign: ["Assign", "सौंपें", "అప్పగించండి"], chooseOfficer: ["Choose an officer", "अधिकारी चुनें", "అధికారిని ఎంచుకోండి"],
  verify: ["Verify", "सत्यापित करें", "ధృవీకరించండి"], reject: ["Reject", "अस्वीकार", "తిరస్కరించండి"], start: ["Start work", "काम शुरू", "పని ప్రారంభం"], resolve: ["Mark resolved", "हल चिह्नित करें", "పరిష్కరించబడింది"], proof: ["Photo of the fix (required)", "समाधान की फ़ोटो (अनिवार्य)", "పరిష్కార ఫోటో (తప్పనిసరి)"],
  isFixed: ["Is it really fixed?", "क्या यह ठीक हो गया?", "నిజంగా బాగైందా?"], confirm: ["Yes, close it", "हाँ, बंद करें", "అవును, ముగించండి"], reopen: ["No, reopen", "नहीं, फिर खोलें", "లేదు, మళ్ళీ తెరవండి"],
  saved: ["Saved", "सहेजा गया", "సేవ్ అయింది"], reporter: ["Reported by", "रिपोर्टकर्ता", "నివేదించినవారు"], assignee: ["Assigned to", "जिम्मेदार", "బాధ్యులు"], addOfficer: ["Add officer", "अधिकारी जोड़ें", "అధికారిని చేర్చండి"], department: ["Department", "विभाग", "విభాగం"],
  heat: ["Heatmap", "हीटमैप", "హీట్‌మ్యాప్"], pins: ["Pins", "पिन", "పిన్‌లు"], trend: ["Reported and resolved, last 30 days", "पिछले 30 दिन", "గత 30 రోజులు"], byCat: ["By category", "श्रेणी अनुसार", "వర్గం వారీగా"], byStatus: ["By status", "स्थिति अनुसार", "స్థితి వారీగా"],
  fixByCat: ["Average fix time by category (hours)", "श्रेणी अनुसार औसत समय (घंटे)", "వర్గం వారీగా సగటు సమయం (గంటలు)"], aiAgree: ["Citizens kept the suggested category", "सुझाई श्रेणी रखी गई", "సూచించిన వర్గం ఉంచబడింది"],
  helpIntro: ["For emergencies, call these directly. Other numbers vary by city.", "आपात स्थिति में सीधे कॉल करें।", "అత్యవసరమైతే నేరుగా కాల్ చేయండి."], emergency: ["Emergency", "आपातकाल", "అత్యవసరం"], power: ["Electricity complaints", "बिजली शिकायत", "విద్యుత్ ఫిర్యాదులు"], fire: ["Fire", "अग्निशमन", "అగ్నిమాపక"],
  independent: ["An independent student project, not a government service.", "स्वतंत्र छात्र परियोजना, सरकारी सेवा नहीं।", "స్వతంత్ర విద్యార్థి ప్రాజెక్ట్, ప్రభుత్వ సేవ కాదు."], menu: ["Menu", "मेनू", "మెనూ"], language: ["Language", "भाषा", "భాష"],
  s_migrated: ["Migrated", "स्थानांतरित", "బదిలీ"], s_submitted: ["Submitted", "भेजी गई", "సమర్పించబడింది"], s_verified: ["Verified", "सत्यापित", "ధృవీకరించబడింది"], s_assigned: ["Assigned", "सौंपी गई", "అప్పగించబడింది"], s_in_progress: ["In progress", "कार्य जारी", "పని జరుగుతోంది"], s_resolved: ["Resolved", "हल हुई", "పరిష్కరించబడింది"], s_closed: ["Closed", "बंद", "ముగిసింది"], s_reopened: ["Reopened", "फिर खुली", "మళ్ళీ తెరిచారు"], s_rejected: ["Rejected", "अस्वीकृत", "తిరస్కరించబడింది"], s_open: ["Open", "खुली", "తెరిచి ఉంది"],
  v_low: ["Low", "कम", "తక్కువ"], v_medium: ["Medium", "मध्यम", "మధ్యస్థం"], v_high: ["High", "अधिक", "ఎక్కువ"], v_critical: ["Critical", "अति गंभीर", "అత్యంత తీవ్రం"],
  "c_Sanitation": ["Sanitation", "स्वच्छता", "పారిశుధ్యం"], "c_Roads": ["Roads", "सड़कें", "రోడ్లు"], "c_Electricity": ["Electricity", "बिजली", "విద్యుత్"], "c_Water Supply": ["Water supply", "जल आपूर्ति", "నీటి సరఫరా"], "c_Other": ["Other", "अन्य", "ఇతర"],
  r_user: ["Citizen", "नागरिक", "పౌరుడు"], r_officer: ["Officer", "अधिकारी", "అధికారి"], r_admin: ["Admin", "प्रशासक", "నిర్వాహకుడు"], r_system: ["System", "सिस्टम", "వ్యవస్థ"],
};
const pick = (n) => ({ translation: Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v[n]])) });
const lng = (typeof localStorage !== "undefined" && localStorage.getItem("lang")) || "en";
i18n.use(initReactI18next).init({ resources: { en: pick(0), hi: pick(1), te: pick(2) }, lng, fallbackLng: "en", keySeparator: false, nsSeparator: false, interpolation: { escapeValue: false } });
document.documentElement.lang = lng;
i18n.on("languageChanged", (l) => { localStorage.setItem("lang", l); document.documentElement.lang = l; });
export default i18n;
