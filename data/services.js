export const services = [
  {
    slug: 'skin-health',
    name: 'Skin health',
    lead: 'What do you see in the mirror? How does your skin feel by evening?',
    story: [
      [
        'Your daily routine',
        'Walk your clinician through an ordinary morning and evening. Mention what feels comfortable, what you’ve stopped using and when you first noticed a change.',
        'Could we start with the redness around my nose?'
      ],
      [
        'In the same light',
        'If you choose photography, pick an area you’d like to revisit. Your clinician can show you the first image and explain how you could compare it later.',
        'Can we take a closer look at that one area?'
      ],
      [
        'Time to decide',
        'Talk through what each option involves, from care at home to a visit in the treatment suite. Consider cost, recovery and the features you want to preserve.',
        'What would this involve over the next few weeks?'
      ]
    ],
    faq: [
      ['What if I don’t remember my product names?', 'You can describe what you use and how it feels. A photo of the labels can help if you have one.'],
      ['Would I need to decide on treatment during the consultation?', 'You can take time to consider your options. Agreeing to a consultation leaves both photography and treatment up to you.']
    ],
    roomKeys: ['consult', 'skin', 'energy']
  },
  {
    slug: 'preventive-care',
    name: 'Preventive care',
    lead: 'Bring a question about your health history, a past result or a pattern you’ve noticed in your family.',
    story: [
      [
        'One question first',
        'Take a moment in the garden to think about what prompted your visit. A conversation with a relative or an old lab report might be the starting point.',
        'Where should I begin with my family history?'
      ],
      [
        'Your history in context',
        'Share what other clinicians have already checked and which results you’d like to understand. Together, identify any questions that those earlier visits left open.',
        'What can we learn from the results I already have?'
      ],
      [
        'What a check adds',
        'Before a blood pressure reading, body measurement or lab test, discuss what you might learn, what it would cost and how the result could affect your next decision.',
        'Would a different result change our plan?'
      ]
    ],
    faq: [
      ['Will everyone have the same tests?', 'The proposed visit has no fixed set of tests. Your clinician would discuss options in light of your priorities and ask your permission before proceeding.'],
      ['What if I already have a primary care clinician?', 'You can describe the care you already receive and ask which questions to take back to your primary care clinician.']
    ],
    roomKeys: ['garden', 'consult', 'assessment']
  },
  {
    slug: 'migraine',
    name: 'Migraine care',
    lead: 'What would you like to get back to doing on the days a headache gets in the way? That’s where our planned Tulsa visits begin.',
    story: [
      [
        'Your headache history',
        'Describe a recent attack, what you felt before it started and how long it lasted. Your clinician would review your medicines, check for warning signs and perform a neurological exam. You can also talk about sleep, neck or jaw pain and your menstrual cycle, if relevant.',
        'Which parts of my history matter most?'
      ],
      [
        'A plan in writing',
        'Together, you’d choose a goal and discuss what to do during an attack, whether preventive treatment makes sense and when to seek urgent help. Your written plan would include any referrals and a date to check in.',
        'What can I do if an attack starts at work?'
      ],
      [
        'How are your days?',
        'We’d plan to check in after four weeks. Compare your headache days, days you took medicine for an attack and days you missed activities. Discuss any side effects and what you’d like to change.',
        'The pain is less intense, but I’m still missing family time. What can we change?'
      ]
    ],
    faq: [
      ['Can I ask for less light and sound?', 'Yes. We’re planning a quiet place to wait, adjustable lighting and optional rest after the visit. You could choose silence or soft music and ask for a break at any point.'],
      ['Will I need a scan?', 'Migraine is usually diagnosed from your history and examination. Your clinician would explain when a specific test, imaging study or specialist visit might help and how it could change your care.'],
      ['Can I book a visit?', 'We plan to open in summer 2027. Appointments are not yet available. Please continue care with your current clinician.']
    ],
    roomKeys: ['consult', 'assessment']
  },
  {
    slug: 'follow-up',
    name: 'Follow-up',
    lead: 'Return to the question you started with. What has changed, and what still deserves attention?',
    story: [
      [
        'Between visits',
        'Tell your clinician what the plan looked like on a busy day. Mention any steps you skipped, unexpected changes or questions that came up at home.',
        'Could we simplify my evening routine?'
      ],
      [
        'Side by side',
        'If you chose skin photography, look at earlier and recent views together. Compare what you see in the images with what you’ve felt day to day.',
        'My skin feels different. Can you see a change?'
      ],
      [
        'The next conversation',
        'Before you leave, agree on what stays the same, what you’d like to adjust and which question to revisit if you come back.',
        'What should I keep track of until then?'
      ]
    ],
    faq: [
      ['What if I don’t have earlier photos?', 'You can return to your original goals, talk through your experience and review any previous measurements that relate to your question.'],
      ['How soon would I come back?', 'The timing depends on what you and your clinician decide to review. You can discuss whether another visit would be useful and why.']
    ],
    roomKeys: ['consult', 'skin', 'corridor']
  }
]
