export const rooms = [
  {
    key: 'reception',
    slug: 'reception',
    lead: 'Check in on your phone or through the web portal before you arrive. Our team can also help you at the stone desk.',
    story: [
      [
        'A personal greeting',
        'Let the team know the name you’d like them to use. If you prefer a quiet introduction in the lounge, mention it here.',
        'Could you come over to my seat when it’s time?'
      ],
      [
        'A little discretion',
        'Choose how you’d like us to let you know there’s an update. We plan to keep the details inside the app and portal.',
        'Can we talk about what goes in a voicemail?'
      ],
      [
        'The shape of today',
        'Before you head to the garden, ask which parts of the visit are planned and which you can decide on after meeting your clinician.',
        'What’s included in the visit I booked?'
      ]
    ],
    faq: [
      ['What if I’m unsure how to describe my concern?', 'A few everyday words are enough to begin. You can work through the details with your clinician in private.'],
      ['Can someone help me with a form?', 'Tell the person at reception which part you’d like help with. Ask for a private place if the form includes sensitive information.']
    ],
    care: 'preventive-care'
  },
  {
    key: 'garden',
    slug: 'garden-lounge',
    lead: 'Light falls through a round skylight onto an olive tree at the center of the lounge.',
    story: [
      [
        'Find your spot',
        'The stone planter curves around the tree. From a seat along the outer wall, you can look across the canopy and see the gallery entrance.',
        'Is there a seat away from the main walkway?'
      ],
      [
        'A moment to remember',
        'If a concern comes and goes, think back to the last time you noticed it. A particular morning or a recent trip can bring back useful details.',
        'Can we talk about something that’s cleared up for now?'
      ],
      [
        'A familiar face',
        'If someone came with you, decide where you’d like their company. You might welcome a second set of ears for the plan at the end.',
        'Could my partner join us for the last part?'
      ]
    ],
    faq: [
      ['Is the garden outdoors?', 'The garden is part of the indoor lounge. The proposed design brings the tree and seating together under a circular skylight.'],
      ['Where does the conversation about my health begin?', 'The lounge is a shared space. Save personal details for the consultation room, where you can sit down with your clinician.']
    ],
    care: 'skin-health'
  },
  {
    key: 'consult',
    slug: 'consultation',
    lead: 'Take a seat beside the curved banquette and talk about how your skin feels as well as how it looks.',
    story: [
      [
        'Start with a day',
        'Walk your clinician through an ordinary morning. The way your skin feels after washing or under makeup can be easier to describe than a general concern.',
        'Why does my skin feel tight after I wash it?'
      ],
      [
        'Trace the changes',
        'Lay out the order in which things happened. If you changed several products at once, say so, even if you can’t remember the exact dates.',
        'Can I show you the labels on my phone?'
      ],
      [
        'Choose a priority',
        'Name one difference you’d welcome in daily life. Feeling comfortable without makeup or spending less time on a routine can help guide the discussion.',
        'Where would you start if I want to keep things simple?'
      ]
    ],
    faq: [
      ['What if I have several concerns?', 'Mention them at the beginning. You and your clinician can decide what to cover today and what deserves a separate conversation.'],
      ['How can I describe a look I want to keep?', 'Point out the features or expressions you value. It’s useful to say what you want to leave alone, too.']
    ],
    care: 'skin-health',
    otherCare: ['migraine']
  },
  {
    key: 'assessment',
    slug: 'assessment',
    lead: 'A measurement starts with a question about what you and your clinician hope to learn.',
    story: [
      [
        'The reason to check',
        'Ask how a proposed measurement relates to the concern you came in with. Talk through what the different results might mean for your next decision.',
        'Would the result change what we do today?'
      ],
      [
        'Comfort during the check',
        'If you’re having your blood pressure taken, let your clinician know about anything that makes the cuff uncomfortable or the position difficult to hold.',
        'Could we adjust where my arm rests?'
      ],
      [
        'A reading in context',
        'If you have earlier readings, share where and when you took them. Your clinician can talk you through which comparisons are useful and why.',
        'How does this compare with what I recorded at home?'
      ]
    ],
    faq: [
      ['Is there a standard set of checks for every visit?', 'The proposed assessment depends on the reason for your visit and your conversation with the clinician. Ask which checks are optional.'],
      ['What if I already had a similar check elsewhere?', 'Mention the date and bring the result if it’s available. Ask whether it answers the question you’re discussing today.']
    ],
    care: 'preventive-care',
    otherCare: ['migraine']
  },
  {
    key: 'scan',
    slug: 'body-imaging',
    lead: 'Step inside Suite 02, a proposed private space for whole-body skin photography.',
    story: [
      ['A screened entrance', 'A curved wall blocks the view from the gallery into Suite 02. Before you change, a team member would explain the photographs, which areas would be visible and who could see the images.', 'Can I choose which areas to include?'],
      ['Time to change', 'The team member would step out and close the suite door. Behind a second door, you could change in private. Once you have your robe on, signal “Ready” to call the operator back.', 'Can I have a little more time?'],
      ['Inside the pod', 'Step in wearing your robe. In this design, you would press “Close” and the curved panels would slide together once the doorway is clear. Closing the doors does not start a photograph.', 'What if I’m uncomfortable standing here?'],
      ['With your permission', 'A trained operator would confirm your consent, guide your position and supervise the photographs. They may need to see your pose and the images. You could ask to pause or stop at any time.', 'Who would be able to see my photographs?'],
      ['When you’re ready', 'Put your robe back on before opening the pod. The suite door stays closed as you return to the changing room. Once dressed, you could review the photographs with your clinician.', 'How long would you keep the images?']
    ],
    faq: [
      ['Can I decline photography?', 'Yes. You could choose to skip photography or stop partway through. Your clinician could talk you through other ways to follow the changes you’ve noticed.'],
      ['What if the sliding doors won’t open?', 'The design includes a separate rear door that would open by hand into the screened suite. This proposed exit still needs safety review.'],
      ['Can I schedule this today?', 'Suite 02 is a design study. The layout and clinical procedures are still under review, and appointments are not yet available.']
    ],
    care: 'preventive-care'
  },
  {
    key: 'skin',
    slug: 'skin-imaging',
    lead: 'A photograph can keep a record of the particular change you came to discuss.',
    story: [
      [
        'Choose the view',
        'Point out the area you want to follow. Before agreeing to a photograph, ask what the frame would include and who would be able to see it.',
        'Could we photograph just the area on my cheek?'
      ],
      [
        'Settle into the light',
        'Your clinician may ask you to turn slightly or move a strand of hair. Ask to see how the area appears from each angle.',
        'Can I see the view from the other side?'
      ],
      [
        'Read the image together',
        'Look at the photograph with your clinician and describe how the area feels. A still image leaves out experiences like tenderness or tightness.',
        'What should we look at together next time?'
      ]
    ],
    faq: [
      ['Can I decide against photographs?', 'Yes. You can decline photography and talk through other ways to describe and follow the changes you’ve noticed.'],
      ['What if I have a photo from home?', 'You can offer to show it to your clinician. Explain when and where you took it, especially if the area looks different today.']
    ],
    care: 'skin-health'
  },
  {
    key: 'energy',
    slug: 'treatment-suite',
    lead: 'The private suite gives you space to ask what a treatment involves before you decide.',
    story: [
      [
        'Consider the tradeoffs',
        'Talk about your plans after the visit. If you have a trip or an important event coming up, ask how recovery could affect it.',
        'What might I notice when I go back to work?'
      ],
      [
        'Before the first touch',
        'For a facial, ask which products your clinician plans to use. Mention any past reactions and agree on a signal to pause while your eyes are closed.',
        'Can I raise my hand if I need a break?'
      ],
      [
        'Back at the mirror',
        'Before leaving the chair, ask your clinician to walk through the areas you discussed and explain what to expect once you’re home.',
        'Could we go over my usual evening routine together?'
      ]
    ],
    faq: [
      ['Do I have to choose a treatment today?', 'You can take time to consider your options. Ask which decisions can wait and what information would help you choose.'],
      ['What should a cost estimate cover?', 'Ask for the cost of the proposed treatment, any separate charges for products or follow-up visits, and which items are optional.']
    ],
    care: 'skin-health'
  },
  {
    key: 'corridor',
    slug: 'gallery',
    lead: 'The gallery leads back toward reception, with a last chance to make sure your plan fits everyday life.',
    story: [
      [
        'A final conversation',
        'Before stepping into the shared gallery, describe the plan in your own words. Ask your clinician to fill in anything that’s still unclear.',
        'Have I got the order of those steps right?'
      ],
      [
        'Make room for questions',
        'Look for released results and care team replies in your app or web portal. Ask whom to contact if an update hasn’t arrived.',
        'Who should I ask for when I call?'
      ],
      [
        'A reason to return',
        'Choose a question to revisit together. It might be about a change in comfort, a reading you recorded or how a new routine fits your mornings.',
        'What would be helpful to bring to our next visit?'
      ]
    ],
    faq: [
      ['What if the plan feels hard to follow?', 'Say which part seems difficult. Time, cost and comfort are all useful things to discuss before you leave.'],
      ['What happens at a follow-up?', 'Start with what has changed since your last visit. You may review earlier notes, measurements or photographs together and decide what to keep or adjust.']
    ],
    care: 'follow-up'
  }
]
