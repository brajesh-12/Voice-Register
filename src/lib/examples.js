// Example phrases used by the tutorial, hints and help sheet.
// Every one of these is handled by the Basic-mode parser (rules.js),
// so they work even when no API key is set.

export const EXAMPLES = [
  { group: 'Haazri', text: 'Aaj sab aaye, sirf Mohan aur Pappu nahi aaye' },
  { group: 'Haazri', text: 'Ramesh aadha din aaya' },
  { group: 'Haazri', text: 'Kal Rakesh nahi aaya tha' },
  { group: 'Paisa', text: 'Suresh ne 500 advance liya' },
  { group: 'Paisa', text: 'Ram ko 3000 de diye' },
  { group: 'Sawaal', text: 'Is hafte Suresh ka kitna banta hai?' },
  { group: 'Sawaal', text: 'Aaj kitne log aaye?' },
  { group: 'Sawaal', text: 'Ram ka hisaab is mahine ka' },
  { group: 'Naya labour', text: 'Naya labour Kishan 650 roz' },
];

export const TUTORIAL = [
  {
    title: 'Mic dabaiye, jaise baat karte hain waise boliye',
    body: 'Ek line mein poore din ki haazri. Sirf jo nahi aaye unka naam lijiye.',
    say: EXAMPLES[0].text,
  },
  {
    title: 'Advance aur payment bhi bol ke',
    body: 'Paise wali har baat save karne se pehle app aapko padh ke sunayega.',
    say: EXAMPLES[3].text,
  },
  {
    title: 'Kuch bhi poochiye, WhatsApp pe bhejiye',
    body: 'Hisaab app khud jodega. Aap bas share dabaiye.',
    say: EXAMPLES[7].text,
  },
];
