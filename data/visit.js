export const interior = id => '/suzu/interiors/Suzu_'+id+'.jpg'
export const pictures = [
  ['Conservatory','The indoor garden','An olive tree in the light of a circular skylight, surrounded by curved lounge seating.'],
  ['Arrival','Reception','A curved stone desk beneath the Suzu wordmark.'],
  ['Corridor','The gallery','A sunlit passage with oak doors and ribbed glass.'],
  ['Treatment','A private suite','A reclining treatment chair in a warm ivory room with oak cabinets.']
]

// The order follows a sample patient visit. Each key also identifies a
// camera position in the existing virtual walk, which has a different route.
export const stops = [
  {
    key:'reception', name:'Reception', title:'Welcome to', accent:'Suzu.',
    photo:interior('Arrival'), alt:pictures[1][2], focal:42,
    copy:'Check in at the stone desk. Our team will confirm your details and ask what brings you here today.',
    details:[
      ['At the desk','Confirm your contact information and let us know if you need any help getting around the clinic.'],
      ['In private','Save personal health questions for your clinician. If you have a list of medications or skin products, keep it handy.']
    ]
  },
  {
    key:'garden', name:'Garden lounge', title:'A quiet', accent:'moment.',
    photo:interior('Conservatory'), alt:pictures[0][2], focal:55,
    copy:'Settle in beneath the olive tree. Your clinician will meet you here and walk with you to a private room.',
    details:[
      ['Take a seat','Choose a spot near the tree or a quieter seat along the curved wall.'],
      ['Before you go in','Think of the one question you most want answered. It can be as simple as “What has changed since my last visit?”']
    ]
  },
  {
    key:'consult', name:'Consultation', title:'Your', accent:'priorities.',
    photo:'/suzu/visit/consult.webp', alt:'A clinician listening to a patient during a private conversation.', focal:78,
    copy:'Talk about what you’ve noticed, the products you use and what you’d like to change.',
    details:[
      ['What you’ve noticed','Describe when the change began and how it affects your day. Photos or a list of products you’ve tried can help tell the story.'],
      ['What matters to you','Talk through your health history, the results you’d like and how much time you can set aside for care or recovery.']
    ]
  },
  {
    key:'assessment', name:'Assessment', title:'A first', accent:'reading.',
    photo:'/suzu/visit/assessment.webp', alt:'A clinician fitting a blood pressure cuff around a patient’s upper arm.', focal:77,
    copy:'If it fits your visit, your clinician may check your blood pressure and explain the reading in the context of your health history.',
    details:[
      ['Before a measurement','Your clinician explains the purpose of each proposed check and asks for your permission.'],
      ['Reading together','For a blood pressure check, a cuff wraps around your arm, inflates and releases. You can ask what the numbers mean and whether to check again.']
    ]
  },
  {
    key:'scan', name:'Body imaging', title:'A private', accent:'pod.',
    photo:'/suzu/pod/open.webp', alt:'Curved glass doors stand open beneath a ring of light in the proposed imaging suite.', focal:50,
    copy:'In Suite 02, you could change in private, put on a robe and step into the pod for optional skin photography.',
    details:[
      ['Time to change','A curved screen shelters the suite entrance. You could change behind a second door, put on a robe and signal Ready to call the operator back.'],
      ['Your permission','Closing the pod would never start a photograph. A trained operator would confirm your consent and supervise imaging. You could pause or stop at any time.']
    ]
  },
  {
    key:'skin', name:'Skin imaging', title:'A closer', accent:'look.',
    photo:'/suzu/visit/imaging.webp', alt:'A patient at a camera for skin photographs under consistent lighting.', focal:52,
    copy:'With your permission, we can photograph your skin in consistent light. At a later visit, you can compare the images side by side.',
    details:[
      ['Your permission','Ask how the photographs would be used, stored and shared before you decide. You can decline photography.'],
      ['A point of comparison','Your clinician helps you settle into position and captures a set of views. Repeating those angles later makes it easier to see what has changed.']
    ]
  },
  {
    key:'energy', name:'Treatment suite', title:'Your', accent:'choice.',
    photo:interior('Treatment'), alt:pictures[3][2], focal:50,
    copy:'Review costs, options and recovery together. If you choose a facial, your clinician starts by gently cleansing your skin.',
    details:[
      ['Before treatment','Discuss the proposed steps, expected benefits, risks and alternatives. Ask about the full cost and time for recovery before you decide.'],
      ['In your suite','For a facial, settle into the reclining chair while your clinician explains each step. Ask to pause at any time. You can also leave with a plan and decide later.']
    ]
  },
  {
    key:'corridor', name:'The gallery', title:'Before you', accent:'leave.',
    photo:interior('Corridor'), alt:pictures[2][2], focal:49,
    copy:'Leave with a plan for daily care, what to watch for and when to check in again.',
    details:[
      ['At home','Review your care instructions and ask whom to contact if something changes or you have a question.'],
      ['At your next visit','Decide when to come back and which questions, photos or measurements you’d like to revisit together.']
    ]
  }
]
