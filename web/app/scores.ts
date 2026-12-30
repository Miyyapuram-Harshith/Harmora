// Original Harmora miniatures. Each token takes one eighth note.
// A dash sustains the preceding note within that bar. A dot is a rest.
export type Score={
  telugu?:{title:string;lines:string[]};
  title:string; key:string; sa:number; bpm:number; beats:number;
  level:string; focus:string; harmony:string; melody:string;
};
export const slug=(score:Score)=>score.title.toLowerCase().replaceAll(" ","-");
export const scores:Score[]=[
  {
    title:"Matti Vaasana",key:"D major",sa:2,bpm:82,beats:4,level:"Easy",
    telugu:{title:"మట్టి వాసన",lines:["తొలి చినుకు","నేల తాకి","మట్టి వాసన","తెచ్చిందే","చెట్టు కింద","చిన్న గుంట","నీలి నింగి","దాచిందే"]},
    focus:"Play the first two bars on the B string and high e. Let the last D ring.",
    harmony:"D G D A Bm G A D",
    melody:"D4 - E4 F#4 A4 - - - | G4 - F#4 - E4 D4 - - | F#4 E4 D4 - A3 - B3 - | C#4 - E4 - A3 - - - | B3 - D4 - F#4 E4 - - | G4 - E4 D4 B3 - - - | A3 B3 C#4 - E4 - - - | F#4 - E4 - D4 - - -"
  },
  {
    title:"Vennela Ooyala",key:"C major",sa:0,bpm:68,beats:3,level:"Easy",
    telugu:{title:"వెన్నెల ఊయల",lines:["వెన్నెల","ఊయల","వేప చెట్టు","కొమ్మన","నిదుర","రాగమే","నానమ్మ","గొంతున"]},
    focus:"Count three soft beats. Keep the first note of each pair of bars a little louder.",
    harmony:"C Am F G Em F G C",
    melody:"E4 - G4 - E4 - | C4 - E4 D4 - - | A3 C4 F4 - E4 - | D4 - B3 G3 - - | B3 - D4 - E4 - | F4 - A4 G4 - - | G4 - D4 - B3 - | E4 D4 C4 - - -"
  },
  {
    title:"Padava Daari",key:"A minor",sa:9,bpm:92,beats:4,level:"Easy",
    telugu:{title:"పడవ దారి",lines:["పడవ దారి","నీటి మీద","గీత గీసి","పోయిందే","అలలు వచ్చి","ఆ గీతను","మెల్ల మెల్లగా","చెరిపాయే"]},
    focus:"Alternate down and up picks on the short notes. Listen for G sharp over E7.",
    harmony:"Am C G Am Dm Am E7 Am",
    melody:"A3 - C4 B3 A3 - - - | G3 - C4 - E4 D4 - - | B3 - G3 A3 B3 - - - | C4 - B3 - A3 - - - | D4 E4 F4 - A4 - - - | E4 - C4 B3 A3 - - - | B3 C4 B3 - G#3 - B3 - | C4 - B3 A3 - - - -"
  },
  {
    title:"Gaali Patam",key:"G major",sa:7,bpm:104,beats:4,level:"Intermediate",
    telugu:{title:"గాలి పటం",lines:["డాబా మీద","దారం చేత","గాలి పటం","ఎగిరింది","మబ్బు చాటు","దాటి వచ్చి","నా నీడను","తాకింది"]},
    focus:"Leave the opening eighth silent. Repeat that pickup in bar five one octave higher.",
    harmony:"G D Em C G Am D7 G",
    melody:". G3 A3 B3 D4 - - - | F#4 - E4 D4 A3 - - - | B3 - E4 D4 B3 - - - | C4 E4 G4 - - - - - | . G4 A4 B4 D5 - - - | C5 - B4 A4 E4 - - - | F#4 A4 C5 - A4 - - - | B4 - A4 G4 - - - -"
  },
  {
    title:"Chiru Gajjelu",key:"E minor",sa:4,bpm:98,beats:3,level:"Intermediate",
    telugu:{title:"చిరు గజ్జెలు",lines:["చిరు గజ్జెలు","మోగగానే","గడప దాటి","వచ్చె గాలి","అడుగులతో","తాళమేసి","తులసి చుట్టూ","తిరిగింది"]},
    focus:"Play the first five eighths evenly. Let the open high e answer the fretted notes.",
    harmony:"Em D C B7 Em Am B7 Em",
    melody:"E4 F#4 G4 B4 G4 - | A4 - F#4 E4 D4 - | E4 G4 E4 - C4 - | B3 D#4 F#4 - A4 - | G4 B4 G4 F#4 E4 - | C4 - E4 A4 G4 - | F#4 A4 F#4 - D#4 - | E4 - B3 E4 - -"
  },
  {
    title:"Edu Adugulu",key:"D minor",sa:2,bpm:108,beats:7,level:"Advanced",
    telugu:{title:"ఏడు అడుగులు",lines:["ఏడు అడుగులు వేసి","ఏటి ఒడ్డున ఆగి","రేగు పండును కోసి","రెండు ముక్కలు చేసి","ఒకటి నీకు ఇచ్చా","ఒకటి నేను తిన్నా","పులుపు తగిలిన వేళ","కలిసి నవ్వుకున్నాం"]},
    focus:"Accent beats one, four and six. Practice the 3 + 2 + 2 grouping without the accompaniment first.",
    harmony:"Dm C Bb A7 Dm Gm A7 Dm",
    melody:"D4 - F4 E4 D4 - A3 - C4 - D4 - F4 - | E4 - G4 E4 C4 - G3 - C4 - D4 E4 - - | F4 - D4 C4 Bb3 - F3 - Bb3 - D4 - F4 - | E4 - C#4 B3 A3 - C#4 - E4 - G4 E4 - - | F4 A4 G4 - F4 - E4 - D4 - A3 - D4 - | G3 Bb3 D4 - G4 - F4 - D4 - Bb3 - G3 - | A3 - C#4 E4 G4 - A4 - G4 - E4 C#4 - - | D4 F4 A4 - F4 - E4 - C#4 - D4 - - -"
  },
  {
    title:"Amber Kite",key:"G major",sa:7,bpm:78,beats:4,level:"Easy",
    focus:"Sustain the high notes over each chord change.",
    harmony:"G Em C D Bm C D7 G",
    melody:"B3 - D4 - G4 - - - | E4 - B3 - D4 - E4 - | G4 - E4 - C4 - - - | A3 - D4 - F#4 - A4 - | B4 - F#4 - D4 - - - | E4 - G4 - E4 - C4 - | A3 - C4 - F#4 - D4 - | B3 - G3 - - - - -"
  },
  {
    title:"Steps by the Tank",key:"D major pentatonic",sa:2,bpm:88,beats:4,level:"Easy",
    focus:"Sing the melody against Sa, then play it on one instrument.",
    harmony:"D G D Bm G A Bm D",
    melody:"D4 - F#4 E4 D4 - A3 - | B3 - D4 - E4 - - - | F#4 - A4 - F#4 E4 D4 - | B3 - F#4 - D4 - - - | D4 E4 F#4 - B4 - A4 - | E4 - A4 - E4 - - - | F#4 - D4 B3 A3 - B3 - | D4 - - - - - . ."
  },
  {
    title:"Paper Lanterns",key:"C major",sa:0,bpm:84,beats:3,level:"Easy",
    focus:"Accent beat one and leave space before the next phrase.",
    harmony:"C G Am Em F Dm G7 C",
    melody:"E4 - G4 - C5 - | B4 - D4 - . . | A4 - E4 - C4 - | B3 - E4 - - - | A3 - C4 - F4 - | D4 - A4 - F4 - | B4 - G4 F4 D4 - | E4 - C4 - - -"
  },
  {
    title:"Monsoon Window",key:"A minor",sa:9,bpm:92,beats:4,level:"Intermediate",
    focus:"Keep the offbeat entries steady against the click.",
    harmony:"Am7 Fmaj7 Dm Em Am C E7 Am",
    melody:". E4 A4 - C5 B4 A4 - | G4 A4 - E4 C4 - . E4 | F4 - D4 A3 D4 F4 A4 - | B4 - G4 E4 - - . . | . C5 B4 - A4 E4 C4 - | E4 - G4 C5 - B4 G4 - | G#4 - B4 D5 B4 - E4 - | C5 B4 A4 - - - - -"
  },
  {
    title:"Indigo Ferry",key:"E minor",sa:4,bpm:106,beats:3,level:"Intermediate",
    focus:"Keep the three-beat pulse as the bass changes.",
    harmony:"Em Cmaj7 Am B7 Em G B7 Em",
    melody:"G4 - B4 E5 D5 B4 | C5 - G4 B4 - E4 | A4 C5 - B4 A4 E4 | F#4 - D#4 - B3 - | E4 G4 B4 - G4 B4 | D5 - B4 G4 - D4 | A4 F#4 D#4 B3 F#4 - | E4 - - - . ."
  },
  {
    title:"Courtyard Echo",key:"D minor",sa:2,bpm:96,beats:4,level:"Intermediate",
    focus:"Match the returning phrase one octave higher.",
    harmony:"Dm C Bb A7 Dm C A7 Dm",
    melody:"D3 F3 G3 - A3 G3 F3 - | E3 - G3 C4 B3 - G3 - | F3 Bb3 - A3 F3 D3 F3 - | E3 - C#3 E3 A3 - . . | D4 F4 G4 - A4 G4 F4 - | E4 - G4 C5 B4 - G4 - | G4 - E4 C#4 A3 C#4 E4 - | F4 E4 D4 - - - - -"
  },
  {
    title:"Seven Lamps",key:"B minor",sa:11,bpm:112,beats:7,level:"Advanced",
    focus:"Group seven quarter notes as 3 + 2 + 2. Start with the melody muted.",
    harmony:"Bm G A F#m Em G F#7 Bm",
    melody:"B3 D4 F#4 - E4 D4 B3 - F#3 A3 B3 - D4 - | G4 - D4 B3 A3 B3 G3 - B3 D4 G4 - F#4 - | A4 E4 C#4 - E4 A4 G4 - E4 C#4 B3 - A3 - | C#4 - F#4 A4 G4 F#4 C#4 - A3 C#4 F#4 - . . | B3 E4 G4 - F#4 E4 B3 - E3 G3 B3 - D4 - | G4 F#4 D4 - B3 D4 G4 - B4 A4 G4 - D4 - | A#3 C#4 E4 - F#4 E4 C#4 - A#3 F#3 C#4 - E4 - | D4 C#4 B3 - F#3 A3 B3 - - - - - . ."
  },
  {
    title:"After the Last Tram",key:"F major",sa:5,bpm:118,beats:4,level:"Advanced",
    focus:"Listen for the bass of each inversion before adding the melody.",
    harmony:"Fmaj7 C/E Dm7 Bbmaj7 Gm7 C7 Am7 F",
    melody:"A4 C5 - E5 D5 C5 A4 G4 | E4 G4 C5 B4 - G4 E4 - | F4 A4 C5 - D5 A4 F4 E4 | D4 - A4 F4 D4 C4 Bb3 - | . G3 Bb3 D4 F4 D4 G4 - | E4 C4 G4 Bb4 A4 - G4 E4 | C5 - E5 C5 A4 G4 E4 - | F4 C4 A3 - F3 - - -"
  }
];
