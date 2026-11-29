// Example phrases used by the tutorial, hints and help sheet, per language.
// Every one of these is handled by the Basic-mode parser (rules.js),
// so they work even when no API key is set.
import { getLanguage, t } from './i18n.js';

const SETS = {
  hinglish: [
    ['attendance', 'Aaj sab aaye, sirf Mohan aur Pappu nahi aaye'],
    ['attendance', 'Ramesh aadha din aaya'],
    ['attendance', 'Kal Rakesh nahi aaya tha'],
    ['attendance', 'Raju ne 2 ghante overtime kiya'],
    ['money', 'Suresh ne 500 advance liya'],
    ['money', 'Ram ko 3000 de diye'],
    ['questions', 'Is hafte Suresh ka kitna banta hai?'],
    ['questions', 'Aaj kitne log aaye?'],
    ['questions', 'Ram ka hisaab is mahine ka'],
    ['questions', 'Sonu ko advance kab diya tha?'],
    ['questions', 'Ram is mahine kitne din aaya?'],
    ['questions', 'Is hafte kiska kiska overtime hai?'],
    ['questions', 'Sabse zyada chhutti kisne li?'],
    ['questions', 'Mohan kab kab nahi aaya?'],
    ['questions', 'Is hafte kul kitna dena hai?'],
    ['new', 'Naya labour Kishan 650 roz'],
  ],
  en: [
    ['attendance', 'Everyone came today except Mohan and Pappu'],
    ['attendance', 'Ramesh came for half day'],
    ['attendance', 'Rakesh was absent yesterday'],
    ['attendance', 'Raju did 2 hours overtime'],
    ['money', 'Suresh took 500 advance'],
    ['money', 'Paid 3000 to Ram'],
    ['questions', 'How much is due to Suresh this week?'],
    ['questions', 'How many people came today?'],
    ['questions', "Ram's account for this month"],
    ['questions', 'When did Sonu get an advance?'],
    ['questions', 'How many days did Ram work this month?'],
    ['questions', 'Who has overtime this week?'],
    ['questions', 'Who took the most leave?'],
    ['questions', 'When was Mohan absent?'],
    ['questions', 'How much do we owe in total this week?'],
    ['new', 'New worker Kishan 650 per day'],
  ],
  hi: [
    ['attendance', 'आज सब आए, सिर्फ़ मोहन और पप्पू नहीं आए'],
    ['attendance', 'रमेश आधा दिन आया'],
    ['attendance', 'कल राकेश नहीं आया था'],
    ['attendance', 'राजू ने 2 घंटे ओवरटाइम किया'],
    ['money', 'सुरेश ने 500 एडवांस लिया'],
    ['money', 'राम को 3000 दे दिए'],
    ['questions', 'इस हफ़्ते सुरेश का कितना बनता है?'],
    ['questions', 'आज कितने लोग आए?'],
    ['questions', 'राम का हिसाब इस महीने का'],
    ['questions', 'सोनू को एडवांस कब दिया था?'],
    ['questions', 'राम इस महीने कितने दिन आया?'],
    ['questions', 'इस हफ़्ते किस-किस का ओवरटाइम है?'],
    ['questions', 'सबसे ज़्यादा छुट्टी किसने ली?'],
    ['questions', 'मोहन कब कब नहीं आया?'],
    ['questions', 'इस हफ़्ते कुल कितना देना है?'],
    ['new', 'नया लेबर किशन 650 रोज़'],
  ],
};

export const GROUPS = ['attendance', 'money', 'questions', 'new'];
export const groupLabel = (g) => t({ attendance: 'g_attendance', money: 'g_money', questions: 'g_questions', new: 'g_new' }[g]);

export function examples() {
  return (SETS[getLanguage()] || SETS.hinglish).map(([group, text]) => ({ group, text }));
}

// Tutorial cards: title/body from i18n, the phrase to try from the examples above.
export function tutorial() {
  const ex = examples();
  return [
    { title: t('tut1_title'), body: t('tut1_body'), say: ex[0].text },
    { title: t('tut2_title'), body: t('tut2_body'), say: ex[4].text },
    { title: t('tut3_title'), body: t('tut3_body'), say: ex[8].text },
  ];
}
