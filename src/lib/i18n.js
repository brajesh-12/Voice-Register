// App languages. Every on-screen and spoken text goes through t(key, vars).
// English, Hinglish (Hindi in Roman letters) and Hindi (Devanagari) are ready;
// other Indian languages are listed as coming soon.

export const LANGUAGES = [
  { id: 'en', name: 'English', sample: 'Everyone came today', cta: 'Continue', speech: 'en-IN', locale: 'en-IN' },
  { id: 'hinglish', name: 'Hinglish', sample: 'Aaj sab aaye', cta: 'Aage badhein', speech: 'hi-IN', locale: 'en-IN' },
  { id: 'hi', name: 'हिंदी', sample: 'आज सब आए', cta: 'आगे बढ़ें', speech: 'hi-IN', locale: 'hi-IN' },
];
export const COMING_SOON = ['मराठी', 'বাংলা', 'தமிழ்', 'తెలుగు', 'ગુજરાતી', 'ಕನ್ನಡ'];

let current = 'hinglish';
export function setLanguage(id) { current = LANGUAGES.some((l) => l.id === id) ? id : 'hinglish'; }
export function getLanguage() { return current; }
export function speechLang() { return LANGUAGES.find((l) => l.id === current)?.speech || 'hi-IN'; }
export function locale() { return LANGUAGES.find((l) => l.id === current)?.locale || 'en-IN'; }

// t('added_n', { n: 3 }) → "3 log jode gaye."
export function t(key, vars = {}) {
  if (key === 'people_n' && Number(vars.n) === 1) key = 'people_1';
  const entry = STRINGS[key];
  if (!entry) return key;
  const text = entry[current] ?? entry.hinglish ?? entry.en;
  return text.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
}

// "2 ghante" / "1 hour" / "2 घंटे"
export function hours(h) {
  const one = h === 1;
  if (current === 'en') return `${h} ${one ? 'hour' : 'hours'}`;
  if (current === 'hi') return `${h} ${one ? 'घंटा' : 'घंटे'}`;
  return `${h} ${one ? 'ghanta' : 'ghante'}`;
}

const STRINGS = {
  /* language screen */
  lang_title: { en: 'Choose your language', hinglish: 'Apni bhasha chuniye', hi: 'अपनी भाषा चुनिए' },
  lang_sub: { en: 'You can speak and read the app in this language. You can change it later.', hinglish: 'App isi bhasha mein bolega aur dikhayega. Baad mein badal sakte hain.', hi: 'ऐप इसी भाषा में बोलेगा और दिखाएगा। बाद में बदल सकते हैं।' },
  lang_continue: { en: 'Continue', hinglish: 'Aage badhein', hi: 'आगे बढ़ें' },
  coming_soon: { en: 'Coming soon', hinglish: 'Jald aa raha hai', hi: 'जल्द आ रहा है' },
  language: { en: 'Language', hinglish: 'Bhasha', hi: 'भाषा' },

  /* empty home */
  empty_title: { en: 'Fill your register by speaking', hinglish: 'Register ab bolkar bharein', hi: 'रजिस्टर अब बोलकर भरें' },
  empty_sub: { en: 'Attendance, advances and wages — no writing, no typing. Just speak.', hinglish: 'Haazri, advance aur hisaab — bina likhe, bina type kiye. Bas boliye.', hi: 'हाज़िरी, एडवांस और हिसाब — बिना लिखे, बिना टाइप किए। बस बोलिए।' },
  create_register: { en: 'Create a register', hinglish: 'Naya register banao', hi: 'नया रजिस्टर बनाओ' },
  see_sample: { en: 'See a sample register', hinglish: 'Sample register dekho', hi: 'सैंपल रजिस्टर देखो' },
  back: { en: 'Back', hinglish: 'Wapas', hi: 'वापस' },

  /* register types */
  type_title: { en: 'Which register do you want?', hinglish: 'Kaunsa register banana hai?', hi: 'कौन सा रजिस्टर बनाना है?' },
  type_sub: { en: 'Labour attendance is ready. Others are coming soon.', hinglish: 'Abhi labour haazri taiyaar hai. Baaki jald aa rahe hain.', hi: 'अभी लेबर हाज़िरी तैयार है। बाकी जल्द आ रहे हैं।' },
  type_labour: { en: 'Labour attendance', hinglish: 'Labour haazri', hi: 'लेबर हाज़िरी' },
  type_labour_d: { en: 'Attendance, wages, advance, accounts', hinglish: 'Haazri, dihadi, advance, hisaab', hi: 'हाज़िरी, दिहाड़ी, एडवांस, हिसाब' },
  type_stock: { en: 'Shop stock', hinglish: 'Dukaan ka stock', hi: 'दुकान का स्टॉक' },
  type_stock_d: { en: 'Goods in, goods out', hinglish: 'Maal aaya, maal gaya', hi: 'माल आया, माल गया' },
  type_fees: { en: 'Tuition fees', hinglish: 'Tuition fees', hi: 'ट्यूशन फ़ीस' },
  type_fees_d: { en: 'Who paid, who owes', hinglish: 'Kisne di, kiski baaki', hi: 'किसने दी, किसकी बाकी' },
  type_orders: { en: 'Orders', hinglish: 'Orders', hi: 'ऑर्डर' },
  type_orders_d: { en: 'WhatsApp orders, delivery', hinglish: 'WhatsApp orders, delivery', hi: 'व्हाट्सऐप ऑर्डर, डिलीवरी' },

  /* setup */
  setup_title: { en: 'Labour attendance register', hinglish: 'Labour haazri register', hi: 'लेबर हाज़िरी रजिस्टर' },
  site_name: { en: 'Site name', hinglish: 'Site ka naam', hi: 'साइट का नाम' },
  site_placeholder: { en: 'e.g. Sector 21 site', hinglish: 'jaise: Sector 21 site', hi: 'जैसे: सेक्टर 21 साइट' },
  say_site: { en: 'Say the site name', hinglish: 'Site ka naam boliye', hi: 'साइट का नाम बोलिए' },
  labour_wage: { en: 'Workers and daily wage', hinglish: 'Labour aur roz ki dihadi', hi: 'लेबर और रोज़ की दिहाड़ी' },
  create_btn: { en: 'Create register', hinglish: 'Register banao', hi: 'रजिस्टर बनाओ' },
  people_n: { en: '{n} people', hinglish: '{n} log', hi: '{n} लोग' },
  people_1: { en: '1 person', hinglish: '1 log', hi: '1 व्यक्ति' },
  remove_x: { en: 'Remove {name}', hinglish: '{name} hatao', hi: '{name} हटाओ' },

  /* worker adder */
  name: { en: 'Name', hinglish: 'Naam', hi: 'नाम' },
  wage_rs: { en: 'Daily wage (₹)', hinglish: 'Dihadi (₹)', hi: 'दिहाड़ी (₹)' },
  add: { en: 'Add', hinglish: 'Add', hi: 'जोड़ें' },
  or: { en: 'or', hinglish: 'aur', hi: 'या' },
  voice_list_ph: { en: 'Say: "Ramesh 700, Suresh 650…"', hinglish: 'Boliye: "Ramesh 700, Suresh 650…"', hi: 'बोलिए: "रमेश 700, सुरेश 650…"' },
  say_names: { en: 'Say worker names', hinglish: 'Labour ke naam boliye', hi: 'लेबर के नाम बोलिए' },
  taken: { en: '{name} is already in the list.', hinglish: '{name} pehle se list mein hai.', hi: '{name} पहले से लिस्ट में है।' },
  added_one: { en: '{name} added.', hinglish: '{name} jod diya.', hi: '{name} जोड़ दिया।' },
  all_taken: { en: 'All of these are already in the list.', hinglish: 'Yeh sab pehle se list mein hain.', hi: 'ये सब पहले से लिस्ट में हैं।' },
  need_name_wage: { en: 'Say a name with a wage, like "Ramesh 700, Suresh 650".', hinglish: 'Naam aur dihadi saath boliye, jaise "Ramesh 700, Suresh 650".', hi: 'नाम और दिहाड़ी साथ बोलिए, जैसे "रमेश 700, सुरेश 650"।' },
  added_n: { en: '{n} added.', hinglish: '{n} log jode gaye.', hi: '{n} लोग जोड़े गए।' },
  per_day: { en: '{amt} / day', hinglish: '{amt} / din', hi: '{amt} / दिन' },

  /* tutorial */
  tut1_title: { en: 'Tap the mic and speak naturally', hinglish: 'Mic dabaiye, jaise baat karte hain waise boliye', hi: 'माइक दबाइए, जैसे बात करते हैं वैसे बोलिए' },
  tut1_body: { en: "One sentence for the whole day's attendance. Just name who didn't come.", hinglish: 'Ek line mein poore din ki haazri. Sirf jo nahi aaye unka naam lijiye.', hi: 'एक लाइन में पूरे दिन की हाज़िरी। सिर्फ़ जो नहीं आए उनका नाम लीजिए।' },
  tut2_title: { en: 'Advances and payments too', hinglish: 'Advance aur payment bhi bol ke', hi: 'एडवांस और पेमेंट भी बोलकर' },
  tut2_body: { en: 'Anything about money is read back to you before saving.', hinglish: 'Paise wali har baat save karne se pehle app aapko padh ke sunayega.', hi: 'पैसे वाली हर बात सेव करने से पहले ऐप आपको पढ़कर सुनाएगा।' },
  tut3_title: { en: 'Ask anything, share on WhatsApp', hinglish: 'Kuch bhi poochiye, WhatsApp pe bhejiye', hi: 'कुछ भी पूछिए, व्हाट्सऐप पर भेजिए' },
  tut3_body: { en: 'The app does the maths. You just tap share.', hinglish: 'Hisaab app khud jodega. Aap bas share dabaiye.', hi: 'हिसाब ऐप खुद जोड़ेगा। आप बस शेयर दबाइए।' },
  say_like: { en: 'Say it like this:', hinglish: 'Aise boliye:', hi: 'ऐसे बोलिए:' },
  try_it: { en: 'Try it', hinglish: 'Try karke dekho', hi: 'करके देखो' },
  skip: { en: 'Skip', hinglish: 'Skip', hi: 'छोड़ें' },
  next: { en: 'Next', hinglish: 'Aage', hi: 'आगे' },
  start: { en: 'Get started', hinglish: 'Shuru karein', hi: 'शुरू करें' },

  /* app shell */
  choose_register: { en: 'Choose register', hinglish: 'Register chuniye', hi: 'रजिस्टर चुनिए' },
  new_register: { en: '+ New register', hinglish: '+ Naya register', hi: '+ नया रजिस्टर' },
  basic_mode: { en: 'Basic mode', hinglish: 'Basic mode', hi: 'बेसिक मोड' },
  ai_mode: { en: 'AI mode', hinglish: 'AI mode', hi: 'AI मोड' },
  no_key: { en: 'Running without an API key', hinglish: 'Bina API key ke chal raha hai', hi: 'बिना API key के चल रहा है' },
  help: { en: 'Help', hinglish: 'Madad', hi: 'मदद' },
  prev_day: { en: 'Previous day', hinglish: 'Pichla din', hi: 'पिछला दिन' },
  next_day: { en: 'Next day', hinglish: 'Agla din', hi: 'अगला दिन' },
  today_attendance: { en: "Today's Attendance", hinglish: 'Aaj Ki Haazri', hi: 'आज की हाज़िरी' },
  attendance: { en: 'Attendance', hinglish: 'Haazri', hi: 'हाज़िरी' },
  prev_month: { en: 'Previous month', hinglish: 'Pichla mahina', hi: 'पिछला महीना' },
  next_month: { en: 'Next month', hinglish: 'Agla mahina', hi: 'अगला महीना' },
  pick_month: { en: 'Choose month', hinglish: 'Mahina chuniye', hi: 'महीना चुनिए' },
  hisaab: { en: 'Accounts', hinglish: 'Hisaab', hi: 'हिसाब' },
  this_week: { en: 'This week', hinglish: 'Is hafte', hi: 'इस हफ़्ते' },
  all_time: { en: 'Since the start', hinglish: 'Shuru se ab tak', hi: 'शुरू से अब तक' },
  tab_register: { en: 'Register', hinglish: 'Register', hi: 'रजिस्टर' },
  speak: { en: 'Speak', hinglish: 'Boliye', hi: 'बोलिए' },
  add_labour: { en: 'Add workers', hinglish: 'Naya labour jodo', hi: 'नया लेबर जोड़ो' },
  close: { en: 'Close', hinglish: 'Band karo', hi: 'बंद करो' },
  done: { en: 'Done', hinglish: 'Ho gaya', hi: 'हो गया' },
  help_title: { en: 'You can say', hinglish: 'Aise boliye', hi: 'ऐसे बोलिए' },
  g_attendance: { en: 'Attendance', hinglish: 'Haazri', hi: 'हाज़िरी' },
  g_money: { en: 'Money', hinglish: 'Paisa', hi: 'पैसा' },
  g_questions: { en: 'Questions', hinglish: 'Sawaal', hi: 'सवाल' },
  g_new: { en: 'New worker', hinglish: 'Naya labour', hi: 'नया लेबर' },
  reset_data: { en: 'Reset all data', hinglish: 'Sab data reset karo', hi: 'सारा डेटा रीसेट करो' },
  reset_confirm: { en: 'Delete all data?', hinglish: 'Saara data mita dein?', hi: 'सारा डेटा मिटा दें?' },

  /* register */
  st_present: { en: 'Present', hinglish: 'Present', hi: 'हाज़िर' },
  st_absent: { en: 'Absent', hinglish: 'Nahi aaya', hi: 'नहीं आया' },
  st_half: { en: 'Half day', hinglish: 'Aadha din', hi: 'आधा दिन' },
  mark: { en: 'Mark', hinglish: 'Mark karo', hi: 'मार्क करो' },
  stat_present: { en: 'Present', hinglish: 'Present', hi: 'हाज़िर' },
  stat_absent: { en: 'Absent', hinglish: 'Absent', hi: 'गैरहाज़िर' },
  stat_advance: { en: 'Advance', hinglish: 'Advance', hi: 'एडवांस' },
  pending_today: { en: "Today's attendance isn't marked yet", hinglish: 'Aaj ki haazri abhi baaki hai', hi: 'आज की हाज़िरी अभी बाकी है' },
  pending_day: { en: 'No attendance marked for this day', hinglish: 'Is din ki haazri nahi lagi', hi: 'इस दिन की हाज़िरी नहीं लगी' },
  pending_hint: { en: 'Tap the mic and say: "Everyone came today except …"', hinglish: 'Mic dabaiye aur boliye: "Aaj sab aaye, sirf … nahi aaye"', hi: 'माइक दबाइए और बोलिए: "आज सब आए, सिर्फ़ … नहीं आए"' },
  search: { en: 'Search by name', hinglish: 'Search by name', hi: 'नाम से खोजें' },
  clear_search: { en: 'Clear search', hinglish: 'Search saaf karo', hi: 'खोज साफ़ करो' },
  filter: { en: 'Filter', hinglish: 'Filter', hi: 'फ़िल्टर' },
  f_all: { en: 'All', hinglish: 'Sab', hi: 'सब' },
  f_absent: { en: 'Absent', hinglish: 'Nahi aaye', hi: 'नहीं आए' },
  f_pending: { en: 'Not marked', hinglish: 'Baaki', hi: 'बाकी' },
  nobody: { en: 'Nobody found.', hinglish: 'Koi nahi mila.', hi: 'कोई नहीं मिला।' },
  say_hint: { en: 'Say:', hinglish: 'Boliye:', hi: 'बोलिए:' },
  wage_line: { en: '{amt}/day', hinglish: '{amt}/din', hi: '{amt}/दिन' },
  adv_short: { en: 'adv', hinglish: 'adv', hi: 'एडवांस' },
  adv_inline: { en: 'advance {amt}', hinglish: 'advance {amt}', hi: 'एडवांस {amt}' },
  edit_day: { en: '{name}: attendance and overtime', hinglish: '{name}: haazri aur overtime', hi: '{name}: हाज़िरी और ओवरटाइम' },

  /* day sheet */
  overtime: { en: 'Overtime', hinglish: 'Overtime', hi: 'ओवरटाइम' },
  ot_full_only: { en: 'Overtime only on a full day', hinglish: 'Overtime sirf poore din pe', hi: 'ओवरटाइम सिर्फ़ पूरे दिन पर' },
  ot_add: { en: 'Add extra hours', hinglish: 'Extra ghante jodiye', hi: 'एक्स्ट्रा घंटे जोड़िए' },
  ot_less: { en: 'One hour less', hinglish: 'Ek ghanta kam', hi: 'एक घंटा कम' },
  ot_more: { en: 'One hour more', hinglish: 'Ek ghanta zyada', hi: 'एक घंटा ज़्यादा' },
  per_hour: { en: '{amt}/hour', hinglish: '{amt}/ghanta', hi: '{amt}/घंटा' },
  src_worker: { en: 'only for {name}', hinglish: 'sirf {name} ke liye', hi: 'सिर्फ़ {name} के लिए' },
  src_site: { en: 'for the whole site', hinglish: 'poori site ke liye', hi: 'पूरी साइट के लिए' },
  src_auto: { en: 'auto: wage ÷ {n}', hinglish: 'auto: dihadi ÷ {n}', hi: 'ऑटो: दिहाड़ी ÷ {n}' },
  change: { en: 'Change', hinglish: 'Badlo', hi: 'बदलो' },
  ot_rate_label: { en: 'Overtime rate (₹ per hour)', hinglish: 'Overtime rate (₹ per ghanta)', hi: 'ओवरटाइम रेट (₹ प्रति घंटा)' },
  only_x: { en: 'Only {name}', hinglish: 'Sirf {name}', hi: 'सिर्फ़ {name}' },
  whole_site: { en: 'Whole site', hinglish: 'Poori site', hi: 'पूरी साइट' },
  back_auto: { en: 'Back to auto ({amt})', hinglish: 'Auto pe wapas ({amt})', hi: 'ऑटो पर वापस ({amt})' },
  cancel: { en: 'Cancel', hinglish: 'Cancel', hi: 'रद्द करें' },
  advance: { en: 'Advance', hinglish: 'Advance', hi: 'एडवांस' },
  adv_given: { en: '{amt} given', hinglish: '{amt} diya', hi: '{amt} दिया' },
  adv_remove: { en: 'Remove {amt} advance', hinglish: '{amt} advance hatao', hi: '{amt} एडवांस हटाओ' },
  adv_more: { en: 'More advance (optional)', hinglish: 'Aur advance (optional)', hi: 'और एडवांस (वैकल्पिक)' },
  adv_amount: { en: 'Advance amount (optional)', hinglish: 'Advance amount (optional)', hi: 'एडवांस रकम (वैकल्पिक)' },
  adv_label: { en: 'Advance amount', hinglish: 'Advance amount', hi: 'एडवांस रकम' },
  save: { en: 'Save', hinglish: 'Save karo', hi: 'सेव करो' },
  save_adv: { en: 'Save · {amt} advance', hinglish: 'Save karo · {amt} advance', hi: 'सेव करो · {amt} एडवांस' },

  /* hisaab */
  p_week: { en: 'This week', hinglish: 'Is hafte', hi: 'इस हफ़्ते' },
  p_month: { en: 'Month', hinglish: 'Mahina', hi: 'महीना' },
  all_for: { en: '{name}: since the start', hinglish: '{name}: shuru se ab tak', hi: '{name}: शुरू से अब तक' },
  earned: { en: 'Earned', hinglish: 'Kamaya', hi: 'कमाया' },
  paid: { en: 'Paid', hinglish: 'Diya', hi: 'दिया' },
  due: { en: 'Due', hinglish: 'Baaki', hi: 'बाकी' },
  sort: { en: 'Sort:', hinglish: 'Sort:', hi: 'क्रम:' },
  sort_name: { en: 'Name (A–Z)', hinglish: 'Naam (A–Z)', hi: 'नाम (अ–ज्ञ)' },
  sort_paid: { en: 'Advance given', hinglish: 'Advance diya', hi: 'एडवांस दिया' },
  sort_due: { en: 'Due', hinglish: 'Baaki', hi: 'बाकी' },
  sort_earned: { en: 'Earned', hinglish: 'Kamaya', hi: 'कमाया' },
  col_name: { en: 'Name', hinglish: 'Naam', hi: 'नाम' },
  col_days: { en: 'Days', hinglish: 'Din', hi: 'दिन' },
  whatsapp: { en: 'Send on WhatsApp', hinglish: 'WhatsApp pe bhejo', hi: 'व्हाट्सऐप पर भेजो' },
  prev_year: { en: 'Previous year', hinglish: 'Pichla saal', hi: 'पिछला साल' },
  next_year: { en: 'Next year', hinglish: 'Agla saal', hi: 'अगला साल' },

  /* voice sheet */
  vs_listening: { en: 'Listening…', hinglish: 'Sun raha hoon…', hi: 'सुन रहा हूँ…' },
  vs_thinking: { en: 'Understanding…', hinglish: 'Samajh raha hoon…', hi: 'समझ रहा हूँ…' },
  vs_answer: { en: 'Answer', hinglish: 'Jawab', hi: 'जवाब' },
  vs_understood: { en: 'Here is what I understood', hinglish: 'Yeh samjha', hi: 'यह समझा' },
  vs_speak: { en: 'Speak', hinglish: 'Boliye', hi: 'बोलिए' },
  vs_speak_then_tap: { en: 'Speak, then tap the mic again…', hinglish: 'Boliye, phir mic dobara dabaiye…', hi: 'बोलिए, फिर माइक दोबारा दबाइए…' },
  vs_speak_dots: { en: 'Speak…', hinglish: 'Boliye…', hi: 'बोलिए…' },
  vs_type_ph: { en: 'Speak or type here', hinglish: 'Boliye ya yahan type karein', hi: 'बोलिए या यहाँ टाइप करें' },
  vs_understand: { en: 'Go', hinglish: 'Samjho', hi: 'समझो' },
  vs_stop: { en: 'Stop', hinglish: 'Rok do', hi: 'रोको' },
  vs_start: { en: 'Start speaking', hinglish: 'Bolna shuru karein', hi: 'बोलना शुरू करें' },
  vs_done_tap: { en: 'Done? Tap', hinglish: 'Ho gaya? Dabaiye', hi: 'हो गया? दबाइए' },
  vs_tap_speak: { en: 'Tap and speak', hinglish: 'Dabaiye aur boliye', hi: 'दबाइए और बोलिए' },
  vs_no_mic: { en: "The mic won't work in this browser. Open in Chrome or type.", hinglish: 'Is browser mein mic nahi chalega. Chrome mein kholiye ya type kariye.', hi: 'इस ब्राउज़र में माइक नहीं चलेगा। Chrome में खोलिए या टाइप कीजिए।' },
  vs_check: { en: 'check before saving', hinglish: 'save karne se pehle check karein', hi: 'सेव करने से पहले जाँच लें' },
  vs_ambiguous: { en: '"{heard}": {options}? Say the name clearly.', hinglish: '"{heard}": {options}? Naam saaf boliye.', hi: '"{heard}": {options}? नाम साफ़ बोलिए।' },
  vs_or: { en: ' or ', hinglish: ' ya ', hi: ' या ' },
  vs_unknown_name: { en: '"{name}" is not in the register. If new, say: "New labour {name} 600 per day"', hinglish: '"{name}" register mein nahi hai. Naya labour hai to boliye: "Naya labour {name} 600 roz"', hi: '"{name}" रजिस्टर में नहीं है। नया लेबर है तो बोलिए: "नया लेबर {name} 600 रोज़"' },
  vs_confirm: { en: 'Correct, save it', hinglish: 'Sahi hai, save karo', hi: 'सही है, सेव करो' },
  vs_full: { en: 'See full accounts', hinglish: 'Poora hisaab dekho', hi: 'पूरा हिसाब देखो' },
  vs_not_understood: { en: "Didn't understand. Try saying:", hinglish: 'Samajh nahi aaya. Aise boliye:', hi: 'समझ नहीं आया। ऐसे बोलिए:' },
  vs_you_can_say: { en: 'You can say', hinglish: 'Aise bol sakte hain', hi: 'ऐसे बोल सकते हैं' },
  vs_ai_failed: { en: "AI didn't respond. Try typing.", hinglish: 'AI se jawab nahi aaya. Type karke try karein.', hi: 'AI से जवाब नहीं आया। टाइप करके कोशिश करें।' },
  vs_no_voice: { en: "Couldn't hear you, please try again.", hinglish: 'Awaaz sunai nahi di, dobara try karein.', hi: 'आवाज़ सुनाई नहीं दी, दोबारा कोशिश करें।' },
  vs_mic_permission: { en: 'Please allow the microphone.', hinglish: 'Mic ki permission dijiye.', hi: 'माइक की अनुमति दीजिए।' },
  op_present_n: { en: '{n} present for the full day', hinglish: '{n} log poore din present', hi: '{n} लोग पूरे दिन हाज़िर' },
  op_absent: { en: '{name} absent', hinglish: '{name} nahi aaya', hi: '{name} नहीं आया' },
  op_half: { en: '{name} half day', hinglish: '{name} aadha din', hi: '{name} आधा दिन' },
  op_present: { en: '{name} present', hinglish: '{name} present', hi: '{name} हाज़िर' },
  op_advance: { en: '{amt} advance to {name}', hinglish: '{name} ko {amt} advance', hi: '{name} को {amt} एडवांस' },
  op_payment: { en: '{amt} paid to {name}', hinglish: '{name} ko {amt} diye', hi: '{name} को {amt} दिए' },
  op_add_worker: { en: 'New worker: {name}, {amt} per day', hinglish: 'Naya labour: {name}, {amt} roz', hi: 'नया लेबर: {name}, {amt} रोज़' },
  op_overtime: { en: '{name}: {h} overtime ({amt})', hinglish: '{name}: {h} overtime ({amt})', hi: '{name}: {h} ओवरटाइम ({amt})' },
  vs_conversation: { en: 'Bol Khata', hinglish: 'Bol Khata', hi: 'बोल खाता' },
  vs_follow_up: { en: 'Tap to ask something else', hinglish: 'Aur kuch poochna hai? Dabaiye', hi: 'और कुछ पूछना है? दबाइए' },
  vs_type_instead: { en: 'Type instead', hinglish: 'Type karein', hi: 'टाइप करें' },
  vs_speak_instead: { en: 'Speak instead', hinglish: 'Bolkar batayein', hi: 'बोलकर बताएँ' },
  vs_send: { en: 'Send', hinglish: 'Bhejo', hi: 'भेजो' },
  vs_not_saved: { en: 'not saved', hinglish: 'save nahi kiya', hi: 'सेव नहीं किया' },
  vs_ai_answer: { en: 'AI answer, read from your register', hinglish: 'AI ka jawab, aapke register se', hi: 'AI का जवाब, आपके रजिस्टर से' },
  is_it_right: { en: 'Is that right?', hinglish: 'Sahi hai?', hi: 'सही है?' },
  saved_money: { en: 'Saved. Money noted too.', hinglish: 'Save ho gaya. Paisa bhi likh diya.', hi: 'सेव हो गया। पैसा भी लिख दिया।' },
  saved: { en: 'Attendance saved.', hinglish: 'Haazri save ho gayi.', hi: 'हाज़िरी सेव हो गई।' },
  no_mic_support: { en: 'This browser has no mic support. Use Chrome or type.', hinglish: 'Is browser mein mic support nahi hai. Chrome use karein ya type karein.', hi: 'इस ब्राउज़र में माइक नहीं है। Chrome इस्तेमाल करें या टाइप करें।' },

  /* undo + edit worker */
  toast_saved: { en: 'Saved', hinglish: 'Save ho gaya', hi: 'सेव हो गया' },
  toast_removed: { en: '{name} removed', hinglish: '{name} hata diya', hi: '{name} हटा दिया' },
  undo: { en: 'Undo', hinglish: 'Wapas lo', hi: 'वापस लो' },
  edit_worker: { en: 'Edit name or wage', hinglish: 'Naam ya dihadi badlo', hi: 'नाम या दिहाड़ी बदलो' },
  remove_worker: { en: 'Remove from register', hinglish: 'Register se hatao', hi: 'रजिस्टर से हटाओ' },
  remove_confirm: { en: 'Remove {name}? Their attendance and payments will be deleted too.', hinglish: '{name} ko hatayein? Unki haazri aur paise ka record bhi mit jayega.', hi: '{name} को हटाएँ? उनकी हाज़िरी और पैसों का रिकॉर्ड भी मिट जाएगा।' },

  /* wage changes */
  days_x: { en: '{days} days × {wage}', hinglish: '{days} din × {wage}', hi: '{days} दिन × {wage}' },
  wage_from: { en: 'From', hinglish: 'Kab se', hi: 'कब से' },
  wage_fix_all: { en: 'It was a mistake: fix all past days too', hinglish: 'Galti thi: purane din bhi sudhaaro', hi: 'गलती थी: पुराने दिन भी सुधारो' },
  wage_from_note: { en: 'Days before {date} stay at {old}.', hinglish: '{date} se pehle ke din {old} pe hi rahenge.', hi: '{date} से पहले के दिन {old} पर ही रहेंगे।' },
  wage_fix_note: { en: 'All of their days will be counted at the new wage.', hinglish: 'Unke saare din nayi dihadi se gine jayenge.', hi: 'उनके सारे दिन नई दिहाड़ी से गिने जाएँगे।' },
  wage_next: { en: '{amt} from {date}', hinglish: '{date} se {amt}', hi: '{date} से {amt}' },
  op_wage_change: { en: '{name}: daily wage {amt} from {date}', hinglish: '{name}: {date} se dihadi {amt}', hi: '{name}: {date} से दिहाड़ी {amt}' },

  /* periods */
  per_week: { en: 'This week', hinglish: 'Is hafte', hi: 'इस हफ़्ते' },
  per_month: { en: 'This month', hinglish: 'Is mahine', hi: 'इस महीने' },
  per_last_week: { en: 'Last week', hinglish: 'Pichle hafte', hi: 'पिछले हफ़्ते' },
  per_last_month: { en: 'Last month', hinglish: 'Pichle mahine', hi: 'पिछले महीने' },
  per_all: { en: 'Since the start', hinglish: 'Shuru se', hi: 'शुरू से' },
  today: { en: 'Today', hinglish: 'Aaj', hi: 'आज' },
  yesterday: { en: 'Yesterday', hinglish: 'Kal', hi: 'कल' },

  /* WhatsApp message */
  wa_title: { en: '*{site}* — accounts ({period})', hinglish: '*{site}* — hisaab ({period})', hi: '*{site}* — हिसाब ({period})' },
  wa_line: { en: '{name}: {days} days × {wage}', hinglish: '{name}: {days} din × {wage}', hi: '{name}: {days} दिन × {wage}' },
  wa_ot: { en: ' + {h} OT', hinglish: ' + {h} OT', hi: ' + {h} ओवरटाइम' },
  wa_adv: { en: ', advance {amt}', hinglish: ', advance {amt}', hi: ', एडवांस {amt}' },
  wa_paid: { en: ', paid {amt}', hinglish: ', diye {amt}', hi: ', दिए {amt}' },
  wa_due: { en: ' → *due {amt}*', hinglish: ' → *baaki {amt}*', hi: ' → *बाकी {amt}*' },
  wa_total: { en: 'Total due: *{amt}*', hinglish: 'Kul baaki: *{amt}*', hi: 'कुल बाकी: *{amt}*' },
};
