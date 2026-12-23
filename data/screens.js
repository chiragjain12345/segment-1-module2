/* Segment 1 · screen records (38). Source check marks are converted to `correct: true` and never displayed.
   Designer notes, model responses and conditional cues live in their own fields and are shown only when needed. */
(function () {
  const N = 'Narrator', P = 'PIC', C = 'Cousin';
  const cue = (speaker, text) => ({ speaker, text });

  // Learning-path details: what the stage is about, what the learner does, and its picture (a round crop).
  const STAGES = {
    '1.1': { title: 'Reception and badge', kind: 'Watch and speak', desc: 'Meet the person in charge, introduce yourself and get your staff badge.', art: 'A07', pos: '55% 40%' },
    '1.2': { title: 'Photography walk', kind: 'Play', desc: 'Walk around your new workplace and photograph every safety sign you see.', art: 'A15', pos: '55% 45%' },
    '1.3': { title: 'Read and decode', kind: 'Practise', desc: 'Sort your photos, crack the colour and shape code, and repair broken signs.', art: 'A16', pos: '30% 20%' },
    '1.4': { title: 'Sign maker’s workshop', kind: 'Practise', desc: 'Choose the right colour and shape so each new workshop sign can be approved.', art: 'A12', pos: '50% 45%' },
    '1.5': { title: 'Why signs use pictures', kind: 'Read', desc: 'Read why signs use pictures and colours, then explain it to your cousin.', art: 'A09', pos: '50% 20%', optional: true },
    '1.6': { title: 'Read, understand and act', kind: 'Practise', desc: 'Find the right exit, follow warnings and work out a mystery sign and word.', art: 'A13', pos: '72% 45%' },
    '1.7': { title: 'Report to reception', kind: 'Speak', desc: 'Tell the person in charge two signs you saw and where you saw them.', art: 'A04', pos: '50% 50%' },
    '1.8': { title: 'Railway station and bridge', kind: 'Speak', desc: 'Warn your cousin about two signs at the station and explain why.', art: 'A14', pos: '40% 45%' }
  };

  const READING_1_3_1 = {
    prompt: ['Why are signs important?', 'What are the different kinds of signs?'],
    intro: 'Workplaces have different kinds of signs to keep people safe, prevent accidents and guide people. Signs help employees and visitors understand what to do, what not to do and where to go during an emergency.',
    listLead: 'There are different kinds of workplace safety signs:',
    list: [
      'Caution signs alert us to possible risks, such as wet floors.',
      'Warning and danger signs warn us about hazards, such as high voltage.',
      'Mandatory signs tell us what we must do, such as wearing a safety helmet.',
      'Prohibition signs tell us what is not allowed, such as smoking or entering restricted areas.',
      'Emergency signs help us find emergency exits and safe areas.',
      'Fire safety signs help us locate fire extinguishers and fire alarms.'
    ],
    outro: 'Understanding and following workplace signs helps everyone stay safe, avoid injuries and respond quickly during emergencies.'
  };

  // Provisional R-A2 copy (pending editorial review).
  const READING_R_A2 = [
    'A workplace can be busy.',
    'Pictures help people understand signs even if they cannot read the language.',
    'Colour and shape give us clues too.',
    'If you are unsure, read the words or ask someone.'
  ];
  const GLOSSARY = {
    clue: { word: 'clue', match: 'clues', meaning: 'something that helps you understand', ipa: '/kluː/' },
    language: { word: 'language', match: 'language', meaning: 'words people use to communicate', ipa: '/ˈlæŋ.ɡwɪdʒ/' }
  };

  const SCREENS = [
    // ───────── 1.1 Reception and badge ─────────
    { id: '1.1.1', stage: '1.1', title: 'Greet and get your badge', heading: 'Welcome to the workplace', kind: 'video',
      assets: ['A19', 'A08'], goal: 'Greet someone when entering a new workplace.', context: 'Monday, 9 AM. The learner arrives at a new workplace.',
      shots: [
        { asset: 'A19', label: 'Monday, 9 AM', cues: [], hold: 1600, caption: 'bottom-left' },
        { asset: 'A08', cues: [cue(P, 'Good morning! Welcome. You must be new here.')], caption: 'bottom-right' }
      ] },
    { id: '1.1.2', stage: '1.1', title: 'Introduce yourself', kind: 'badge', assets: ['A06', 'A10'],
      goal: 'Introduce yourself by sharing basic information.',
      cues: { intro: [cue(N, 'Introduce yourself.')], askName: [cue(P, 'Sorry, what is your name?')], askJob: [cue(P, 'What will you be doing here?')] },
      text: { instruction: 'Introduce yourself.', name: 'Name', job: 'Job' },
      feedback: { complete: 'Your badge is ready.' } },
    { id: '1.1.3', stage: '1.1', title: 'Ask the person’s name', kind: 'askName', assets: ['A07'],
      goal: 'An introduction should be a two-way conversation.',
      cues: { intro: [cue(P, 'Here is your badge.'), cue(N, 'You do not know their name yet. Ask.')], reply: [cue(P, 'I am {pic}. I look after this work area.')] },
      text: { instruction: 'Ask their name.', help: 'May I know your name?' },
      feedback: { done: 'Good! Asking someone’s name is friendly.' } },
    { id: '1.1.4', stage: '1.1', title: 'Receive your first task', kind: 'task', assets: ['A08', 'A15'],
      goal: 'Listen to and understand a workplace instruction.',
      cues: { intro: [cue(P, 'Take a walk around the workplace. Take photos of any signs you see. Come back to me when you are done.')] },
      text: { task: 'Your task: Explore the workplace. Take photos of signs.' } },

    // ───────── 1.2 Photography walk ─────────
    { id: '1.2.1', stage: '1.2', title: 'Explore, capture and recall signs', heading: 'Photography game instruction', kind: 'camera', place: 'entrance', guided: true,
      assets: ['A00', 'A16'], goal: 'Notice signs in the surrounding area.',
      cues: { intro: [cue(N, 'Look around the workplace. Move the camera over a sign and take a photo. Make sure the whole sign is inside the frame.')] },
      text: { instruction: 'Find and photograph the signs.' }, feedback: { saved: 'Photo saved!' } },
    { id: '1.2.2', stage: '1.2', title: 'Round 1 – Entrance', kind: 'camera', place: 'entrance', assets: ['A00'],
      goal: 'Scan the entrance for signs.', cues: { intro: [cue(N, 'Look for signs at the entrance.')] },
      text: { instruction: 'Entrance', next: 'Next place' },
      feedback: { saved: 'Photo saved.', partial: 'Get the whole sign in the picture.' } },
    { id: '1.2.3', stage: '1.2', title: 'Round 2 – Corridor', kind: 'camera', place: 'corridor', assets: ['A15'],
      goal: 'Find signs among other workplace information.', cues: { intro: [cue(N, 'Now look around the corridor.')] },
      text: { instruction: 'Corridor', next: 'Next place' }, feedback: { saved: 'Photo saved.', partial: 'Get the whole sign in the picture.' } },
    { id: '1.2.4', stage: '1.2', title: 'Round 3 – Pantry', kind: 'camera', place: 'pantry', assets: ['A01'],
      goal: 'Identify signs related to safety and instructions.', cues: { intro: [cue(N, 'Look for signs in the pantry.')] },
      text: { instruction: 'Pantry', next: 'Next place' }, feedback: { saved: 'Photo saved.', partial: 'Get the whole sign in the picture.' } },
    { id: '1.2.5', stage: '1.2', title: 'Round 4 – Meeting room', kind: 'camera', place: 'meeting', assets: ['MEET'],
      goal: 'Scan the room for important signs.', cues: { intro: [cue(N, 'Look around the meeting room.')] },
      text: { instruction: 'Meeting room', next: 'Finish walk' },
      feedback: { saved: 'Photo saved.', partial: 'Get the whole sign in the picture.', missed: 'There may be more signs. Would you like to look again?' } },
    { id: '1.2.6', stage: '1.2', title: 'Recall and reflect', kind: 'recall', assets: ['A15'],
      goal: 'Recall what was observed and predict why signs are important.',
      cues: { guess: [cue(N, 'How many signs did you photograph?')], check: [cue(N, 'Let us check.')], predict: [cue(N, 'Why do you think workplaces have so many signs?')] },
      text: { guess: 'How many signs did you photograph?', predict: 'Why are signs important?', stem: 'I think' },
      feedback: { close: 'Good memory!', other: 'Signs can be easy to miss.', saved: 'Let us find out.' },
      designer: ['I think signs help us stay safe.', 'I think signs help us find places.', 'I think signs tell us what to do.', 'I think signs warn us about danger.', 'I think signs help us follow rules.'] },

    // ───────── 1.3 Read and decode ─────────
    { id: '1.3.1', stage: '1.3', title: 'Read, classify and decode signs', heading: 'Read and check your prediction', kind: 'reading', assets: ['A15'],
      goal: 'Skim for the main idea and scan for specific information.', article: 'signsCom', articleLabel: 'Open the Signs.com article',
      cues: { intro: [cue(N, 'You have seen many signs. Let us find out why workplaces need them. Read the paragraph quickly. Then look at the list of signs.')] },
      reading: READING_1_3_1 },
    { id: '1.3.2', stage: '1.3', title: 'Check your understanding', kind: 'mcq', assets: ['A15'],
      goal: 'Identify the main message and relevant section of a text.',
      cues: { intro: [cue(N, 'Use what you read to answer these questions.')] },
      questions: [
        { q: 'What is the main message of the article?', skill: 'Identifying the main message.',
          options: [{ t: 'Workplaces need signs to look organised.' }, { t: 'Workplace signs help people stay safe and follow rules.', correct: true }, { t: 'Workplace signs only help during emergencies.' }],
          right: 'That’s right! Signs help us stay safe and guide our actions.', wrong: 'Read the opening and closing paragraphs again.' },
        { q: 'Which part of the article tells you about the different kinds of signs?', skill: 'Locating relevant information in a text.',
          options: [{ t: 'The opening paragraph' }, { t: 'The list of signs', correct: true }, { t: 'The last paragraph' }],
          right: 'That’s right! The list explains the different kinds of signs.', wrong: 'Look for the part that names and explains each type of sign.' },
        { q: 'Which signs tell us what we must do?', skill: 'Identifying specific information from the relevant section.',
          options: [{ t: 'Prohibition signs' }, { t: 'Mandatory signs', correct: true }, { t: 'Emergency signs' }],
          right: 'That’s right! Mandatory signs tell us what we must do.', wrong: 'Read the descriptions of the different signs again.' }
      ] },
    { id: '1.3.3', stage: '1.3', title: 'Round 1 – Label your photographs', kind: 'sort', assets: ['A16'],
      goal: 'Identify the five categories of signs.',
      cues: { intro: [cue(N, 'Look at each photograph. Drag it to the correct group.')] },
      feedback: { right: 'Yes! This is {article} {group} sign. {explain}', wrong: 'Read what this group means. Does this sign tell you {ask}?' },
      // Source sample list — reference only. The real walk album is sorted from the sign catalogue.
      referenceOnly: [
        ['Prohibition – Not allowed', 'No Smoking', 'Corridor'], ['', 'No Entry', 'Restricted room'], ['', 'No Mobile Phones', 'Work area'],
        ['Caution – Possible danger', 'Caution: Wet Floor', 'Corridor'], ['', 'Caution: Watch Your Step', 'Staircase'], ['', 'Caution: Hot Surface', 'Pantry'],
        ['Mandatory – You must do it', 'Wear Safety Helmet', 'Workshop'], ['', 'Wear Safety Gloves', 'Work area'],
        ['Emergency – Safety or help', 'Emergency Exit', 'Corridor'], ['', 'First Aid', 'Staff room'],
        ['Fire Safety – Fire equipment', 'Fire Extinguisher', 'Corridor'], ['', 'Fire Alarm', 'Near exit']
      ] },
    { id: '1.3.4a', stage: '1.3', title: 'Round 2 – Crack the colour and shape code', kind: 'code', assets: ['A16'],
      goal: 'Understand how colour, shape and meaning work together.',
      cues: { intro: [cue(N, 'Look at the signs in each group. Choose their colour, shape and meaning.')] },
      feedback: { colour: 'Look at the colour of the sign.', shape: 'Look at the outline.', meaning: 'Read the group name again.' } },
    { id: '1.3.4b', stage: '1.3', title: 'Round 2 – Sign Repair Challenge', kind: 'repair', assets: ['A16'],
      goal: 'Understand how colour, shape and meaning work together.',
      cues: { intro: [cue(N, 'It’s time for a challenge! Can you repair all five signs? Look carefully and choose the correct option.')] },
      items: [
        { q: 'No Smoking – Choose the correct colour.', type: 'colour', sign: { shape: 'circle-bar', colour: 'red', picto: 'cigarette', label: 'NO SMOKING' },
          options: [{ v: 'blue' }, { v: 'red', correct: true }, { v: 'green' }], explain: 'A red circle with a diagonal bar means not allowed. Smoking is not allowed here.' },
        { q: 'Wet Floor – Choose the correct shape.', type: 'shape', sign: { shape: 'triangle', colour: 'yellow', picto: 'wetfloor', label: 'CAUTION — WET FLOOR' },
          options: [{ v: 'circle' }, { v: 'square', t: 'Rectangle' }, { v: 'triangle', correct: true }], explain: 'A yellow triangle warns about possible danger. The floor may be slippery.' },
        { q: 'Wear Safety Helmet – Choose the correct colour.', type: 'colour', sign: { shape: 'circle', colour: 'blue', picto: 'helmet', label: 'WEAR SAFETY HELMET' },
          options: [{ v: 'blue', correct: true }, { v: 'yellow' }, { v: 'green' }], explain: 'A blue circle tells you what you must do. You must wear a safety helmet.' },
        { q: 'Emergency Exit – Choose the correct colour.', type: 'colour', sign: { shape: 'square', colour: 'green', picto: 'exit', label: 'EMERGENCY EXIT' },
          options: [{ v: 'red' }, { v: 'green', correct: true }, { v: 'blue' }], explain: 'A green square or rectangle shows safety or help. This sign shows the way out.' },
        { q: 'Fire Extinguisher – Choose the correct meaning.', type: 'meaning', sign: { shape: 'square', colour: 'red', picto: 'extinguisher', label: 'FIRE EXTINGUISHER' },
          options: [{ v: 'Not allowed' }, { v: 'Fire equipment is here', correct: true }, { v: 'Must wear protection' }], explain: 'A red square or rectangle shows fire equipment. A fire extinguisher is here.' }
      ],
      feedback: { right: 'Sign repaired!', colour: 'Think about what this sign tells you.', shape: 'Recall the shape of the signs you photographed.', meaning: 'Look at the symbol again.', done: 'Challenge complete! All five signs have been restored.' } },
    { id: '1.3.4c', stage: '1.3', title: 'Crack the Sign Code', kind: 'explore', assets: ['A16'],
      goal: 'Understand how colour, shape and picture communicate meaning before words.',
      cues: { intro: [cue(N, 'You don’t always need to read the words to understand a sign. Look at its colour, shape and picture. Together, they help you understand its message.')] },
      reps: { prohibition: 'E1', caution: 'P3', mandatory: 'C2', emergency: 'M1', fire: 'C4' },
      pictureNames: { E1: 'a cigarette', P3: 'a person slipping', C2: 'a glove', M1: 'a person running to a door', C4: 'a fire extinguisher' },
      feedback: { done: 'Red does not always mean the same thing. Look at the shape and picture too.' } },
    { id: '1.3.5a', stage: '1.3', title: 'Check your code', kind: 'checkCode', assets: ['A16'], article: 'smi', articleLabel: 'Open the SMI article',
      goal: 'Verify the colour and shape patterns using a reference.',
      cues: { intro: [cue(N, 'You have made a code card. Read about the colours and shapes of safety signs to check it.')] },
      question: { q: 'Does red always mean the same thing?', options: [{ t: 'Yes' }, { t: 'No', correct: true }] },
      feedback: { any: 'Red can mean different things. Look at the shape as well.' } },
    { id: '1.3.5b', stage: '1.3', title: 'Think and Decode', kind: 'decode', assets: ['A16'],
      goal: 'Explain why visual features are important and how to interpret an unfamiliar sign.',
      cues: { q1: [cue(N, 'Both signs use red. Do they mean the same thing?')], q2: [cue(N, 'Now look at this new sign. How can you work out what to do without reading its words?')] },
      q1: { q: 'Does red always mean the same thing? Look at the signs and explain your answer.', options: [{ t: 'Yes' }, { t: 'No', correct: true }],
        yes: 'Look again. One sign tells you not to smoke. The other shows where fire equipment is located. Do they give the same message? Try again.',
        no: 'That’s right! Both signs use red, but they have different meanings.', general: 'Red can have different meanings. Look at the shape and picture too.' },
      q2: { q: 'Look at this sign. What should you do?', options: [{ t: 'Cover your eyes' }, { t: 'Wear ear protection', correct: true }, { t: 'Leave the room' }],
        right: 'That’s right! You must wear ear protection.', wrong: 'Look at the picture inside the blue circle. Which part of your body does it show you need to protect? Try again.',
        follow: 'How did the colour, shape and picture help you understand what to do?', followHint: 'What does the blue circle mean? What does the picture show?',
        model: 'The blue circle tells me what I must do. The picture tells me to protect my ears.',
        final: 'Well done! You can use colour, shape and picture to understand an unfamiliar sign. If you are still unsure, read the words or ask someone before acting.' },
      q3: { q: 'Why should we look at the colour, shape and picture before reading the words?', stem: 'I think', hints: ['Quickly', 'visual clues', 'meaning', 'action'],
        feedback: 'Visual clues help us understand a sign quickly, even before reading its words. If you are unsure, read the words or ask someone before acting.' } },

    // ───────── 1.4 Sign maker's workshop ─────────
    { id: '1.4.1', stage: '1.4', title: 'Fix the Sign Maker’s Mistakes', heading: 'Game introduction', kind: 'workshopIntro', assets: ['A05'],
      goal: 'Apply the sign code to check unfamiliar safety signs.',
      cues: { intro: [cue(N, 'The sign maker has sent three new signs. Some have mistakes. Look at each sign, check its message and fix it if needed.')] },
      text: { title: 'Fix the Sign Maker’s Mistakes', start: 'Start Game' } },
    { id: '1.4.2', stage: '1.4', title: 'Sign 1 – Safety glasses', kind: 'editor', assets: ['A12'], signId: 'glasses', counter: 0,
      goal: 'Apply the visual code to a mandatory instruction.',
      cues: { intro: [cue(N, 'Look at the sign. Do its colour and shape match the message?')] },
      sign: { start: { colour: 'yellow', shape: 'triangle' }, target: { colour: 'blue', shape: 'circle' }, picto: 'glasses', label: 'WEAR SAFETY GLASSES', region: 'glasses', place: 'the workshop entrance' },
      feedback: { right: 'Well done! Blue circles tell you what you must do.', wrong: 'Which colour and shape tell you what you must do? Check your code card.' } },
    { id: '1.4.3', stage: '1.4', title: 'Sign 2 – Forklift trucks', kind: 'editor', assets: ['A12'], signId: 'forklift', counter: 1,
      goal: 'Apply the visual code to an unfamiliar warning sign.',
      cues: { intro: [cue(N, 'Check the next sign. Does it warn you about possible danger?')] },
      sign: { start: { colour: 'blue', shape: 'circle' }, target: { colour: 'yellow', shape: 'triangle' }, picto: 'forklift', label: 'CAUTION – FORKLIFT TRUCKS', region: 'forklift', place: 'the vehicle movement area' },
      feedback: { right: 'That’s right! Yellow triangles warn you about possible danger.', wrong: 'Which colour and shape are used to warn you about danger?' } },
    { id: '1.4.4', stage: '1.4', title: 'Sign 3 – Fire alarm', kind: 'editor', assets: ['A12'], signId: 'alarm', counter: 2,
      goal: 'Recognise when the colour, shape and picture correctly communicate a sign’s meaning.',
      cues: { intro: [cue(N, 'Does this sign need fixing, or is it already correct?')] },
      sign: { start: { colour: 'red', shape: 'square' }, target: { colour: 'red', shape: 'square' }, picto: 'alarm', label: 'FIRE ALARM', region: 'alarm', place: 'the wall near the fire alarm' },
      feedback: { right: 'Well done! This sign was already correct. Red square signs show where fire safety equipment is located.', wrong: 'Check your code card. Which colour and shape show fire safety equipment?' } },
    { id: '1.4.5', stage: '1.4', title: 'Game completion', kind: 'workshopDone', assets: ['A12'],
      goal: 'Reinforce the relationship between colour, shape, picture and meaning.',
      cues: { intro: [cue(N, 'Well done! You have checked all three signs. Their colours, shapes and pictures now match their messages.')] },
      text: { done: 'All three signs approved!', save: 'Save to My Signs' } },

    // ───────── 1.5 Optional reading (hidden by default) ─────────
    { id: '1.5.1', stage: '1.5', optional: true, title: 'Why signs use pictures', heading: 'Predict and read', kind: 'readR', assets: ['A15'],
      goal: 'Understand why signs use pictures and standard colours.',
      cues: { intro: [cue(N, 'Why do signs use pictures instead of only words? Think about it and read the passage.')] },
      text: { title: 'Why do signs use pictures? Read to find out.' }, passage: READING_R_A2, glossary: GLOSSARY, provisional: true },
    { id: '1.5.2', stage: '1.5', optional: true, title: 'Find the answer in the passage', kind: 'highlight', assets: ['A15'],
      goal: 'Locate information that explains a reason.',
      cues: { intro: [cue(N, 'Find and highlight the sentence that explains why signs use pictures.')] },
      text: { instruction: 'Highlight the sentence that tells you why signs use pictures.' }, passage: READING_R_A2, target: 1,
      feedback: { right: 'Pictures help people understand signs even if they cannot read the language.', wrong: 'Look for the sentence about language and reading.' } },
    { id: '1.5.3', stage: '1.5', optional: true, title: 'Read the colour table', kind: 'tableTap', assets: ['A15'],
      goal: 'Understand that the same colour can have different meanings.',
      cues: { intro: [cue(N, 'Look at the table. Which colour has two different meanings?')] },
      text: { instruction: 'Tap the two rows that use the same colour.' },
      feedback: { right: 'Red has two meanings. The shape helps you understand which one.', wrong: 'Look for a colour that appears twice.' } },
    { id: '1.5.4', stage: '1.5', optional: true, title: 'Explain it to your cousin', kind: 'chat', assets: ['A09'],
      goal: 'Explain the reason in your own words.',
      cues: { intro: [cue(C, 'I am coming to see you on Saturday. I cannot read English signs. How will I understand them?'), cue(N, 'Reply to your cousin in one sentence.')], thanks: [cue(C, 'Thank you!')] },
      text: { instruction: 'Reply to your cousin.' },
      model: 'Pictures and colours help you understand signs without reading English.' },

    // ───────── 1.6 Read, understand and act ─────────
    { id: '1.6.1', stage: '1.6', title: 'Read, Understand and Act', heading: 'Find the correct exit', kind: 'exit', assets: ['A17'],
      goal: 'Read every word of a sign before deciding what action to take.',
      cues: { intro: [cue(N, 'You want to go outside. Read the signs carefully. Which sign shows you the way out?')] },
      feedback: { right: 'That’s right! EXIT shows the way out.', wrong: 'NO EXIT means you cannot go out this way. A FIRE ALARM warns people about a fire. Read every word before deciding.' } },
    { id: '1.6.2', stage: '1.6', title: 'Place the box', kind: 'box', assets: ['A18'],
      goal: 'Interpret a written instruction and take the appropriate action.',
      cues: { intro: [cue(N, 'You need to put this box down. Where should you put it?')] },
      feedback: { right: 'That’s right! You can store the box here.', wrong: 'KEEP CLEAR means you must not block this area.' } },
    { id: '1.6.3', stage: '1.6', title: 'Follow the warning', kind: 'warning', assets: ['A02'],
      goal: 'Understand and follow a written warning even when the danger is not visible.',
      cues: { intro: [cue(N, 'The floor looks dry, but there is a warning sign. What should you do?')] },
      options: [{ t: 'Run' }, { t: 'Walk normally' }, { t: 'Walk carefully', correct: true }],
      feedback: { right: 'Good! You followed the warning and walked carefully.', wrong: 'A floor can look dry and still be slippery. Read the warning and try again.' } },
    { id: '1.6.4', stage: '1.6', title: 'Mystery sign – Look for clues', kind: 'mystery', assets: ['A13'], region: ['A13', 'sign'], zoom: 1.9,
      goal: 'Use visual features and surroundings to infer the meaning of an unfamiliar sign.',
      cues: { intro: [cue(N, 'You have not seen this sign before. Look at its colour, shape and picture. What do you think it means?')] },
      text: { stem: 'I think this sign means', look: 'Look at the place.', keep: 'Keep my guess', change: 'Change it', follow: 'What helped you understand the sign?' },
      model: 'The yellow triangle warns me about danger. The picture shows a hand near moving parts. The sign is on a machine. So I should keep my hands away.' },
    { id: '1.6.5', stage: '1.6', title: 'Mystery word – Flammable', kind: 'flammable', assets: ['A11'], region: ['A11', 'flammable'], zoom: 2.3,
      goal: 'Infer the meaning of an unfamiliar word using pictures and contextual clues.',
      cues: { intro: [cue(N, 'Look at the picture, the word and the place. What do you think ‘flammable’ means?')] },
      text: { stem1: 'I think flammable means', stem2: 'because' },
      word: { word: 'Flammable', ipa: '/ˈflæm.ə.bəl/', meaning: 'Something that can catch fire easily.' },
      model: 'Flammable means something can catch fire easily. The flame picture and the nearby No Smoking sign give us clues.',
      feedback: { done: 'Read the words, look at the picture and check the surroundings. If you are still unsure, ask someone before acting.' } },

    // ───────── 1.7 Report to reception ─────────
    { id: '1.7.1', stage: '1.7', title: 'Report back', heading: 'Return to reception', kind: 'video', assets: ['A19', 'A10'],
      goal: 'Report what was observed.',
      shots: [{ asset: 'A19', badge: true, cues: [cue(P, 'You are back! How was your walk? What did you see?')], caption: 'bottom-left' }] },
    { id: '1.7.2', stage: '1.7', title: 'Report two things', kind: 'report', assets: ['A06', 'A04'],
      goal: 'Say what you saw and where you saw it.',
      cues: { intro: [cue(N, 'Tell the person in charge about two things you saw and where you saw them.')] },
      text: { q: 'What did you see? Where did you see it?' },
      feedback: { two: 'Clear! The person in charge knows what you found.' } },
    { id: '1.7.3', stage: '1.7', title: 'Follow-up and model response', kind: 'reportFollow', assets: ['A06', 'A04'],
      goal: 'Add missing information to make a report clear.',
      cues: { where: [cue(P, 'Where was that?')], more: [cue(P, 'Good. Anything else?')], model: [cue(P, 'I saw a first-aid box in the pantry and a fire exit in the meeting room.')] },
      text: { frame: 'Try: “The _____ is in the _____.”' },
      feedback: { two: 'Great! You know where the important things are.', incomplete: 'Remember to mention what you saw and where.' } },

    // ───────── 1.8 Railway station and bridge ─────────
    { id: '1.8.1', stage: '1.8', title: 'Help your cousin – Staff-only door', kind: 'warn', variant: 'staff', assets: ['A03', 'A09'],
      goal: 'Read a prohibition sign and use appropriate safety vocabulary in a spoken warning.',
      cues: {
        introDirect: [cue(N, 'Saturday. Your cousin is visiting. They cannot read English signs. You meet them at the railway station.')],
        intro: [cue(N, 'You are at the railway station with your cousin.'), cue(C, 'We can go this way. It is quicker!'), cue(N, 'Stop your cousin and explain what the sign means.')],
        why: [cue(C, 'Why? What does the sign say?')], thanks: [cue(C, 'All right, thank you.')] },
      text: { instruction: 'Warn your cousin. Explain why.' },
      model: 'Stop! Don’t go in there. The sign says Staff Only.',
      feedback: { right: 'Well done! You read the sign and gave a clear warning.' } },
    { id: '1.8.2', stage: '1.8', title: 'Help your cousin – Platform warning', kind: 'warn', variant: 'platform', assets: ['A14', 'A20'],
      goal: 'Use safety vocabulary to give a clear spoken warning and explain the danger.',
      cues: { intro: [cue(N, 'Your cousin is standing too close to the platform edge. What would you say?')] },
      text: { instruction: 'Warn your cousin. Explain why.', hints: ['Careful', 'Danger', 'Step back'] },
      model: 'Careful! Step back behind the yellow line. The train is coming.',
      feedback: { right: 'Well done! You gave a clear safety warning.', wrong: 'Read the sign again. What should your cousin do to stay safe?' } },
    { id: '1.8.3', stage: '1.8', title: 'Segment completion and bridge', kind: 'bridge', assets: ['A20', 'A08'],
      goal: 'Connect written safety signs with spoken instructions and warnings.',
      shots: [
        { asset: 'A20', cues: [cue(C, 'Thank you for helping me understand the signs.'), cue(N, 'Signs tell us what to do. People also give us instructions and warnings.')], caption: 'bottom-left' },
        { asset: 'A08', label: 'Monday morning', cues: [cue(P, 'Can you bring the box of supplies from the entrance to your desk?')], caption: 'bottom-right' }
      ],
      text: { next: 'Next: Listen to instructions and warnings.' } }
  ];

  window.SEG1_SCREENS = { STAGES, SCREENS, GLOSSARY };
})();
