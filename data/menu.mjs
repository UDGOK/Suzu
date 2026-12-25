// These are the public planning categories. The equipment research library is separate.
const photo=(photo,alt,focal=50)=>({photo:'/suzu/'+photo,alt,focal})
export const invitation=photo('visit/tea.webp','Afternoon light on a cup of tea in the garden lounge.',48)
export const serviceCover=photo('visit/facial.webp','A clinician gently cleanses a patient’s cheek.',66)
export const menu=[
  {
    id:'skin',name:'Skin consultation',label:'Skin',cover:photo('visit/consult.webp','A patient and clinician talking in the consultation room.',70),
    lead:'Start with what you notice in the mirror and what you want to keep just as it is.',
    items:['A private visit to discuss redness, uneven tone, texture or changes over time','A review of your current products and daily routine','A written plan for home care and any treatments you want to consider'],
    link:['Explore skin health','/care/skin-health/']
  },
  {
    id:'photography',name:'Skin photography',label:'Imaging',cover:photo('visit/imaging.webp','A patient seated at the close-up skin camera.',55),
    lead:'Choose what to photograph. You can request a closer look at one area or discuss a wider view.',
    items:['Close-up facial and skin photographs in consistent light','Optional whole-body skin photography in a private suite with a changing area','Side-by-side image review at a later visit, with your consent'],
    link:['See the private imaging suite','/visit/body-imaging/']
  },
  {
    id:'treatments',name:'Facials & firming',label:'Treatments',cover:serviceCover,
    lead:'Discuss the results you have in mind, your skin’s sensitivity and how much recovery time fits your life.',
    items:['Personalized facials with gentle cleansing and hydration','Options for uneven skin texture and tone','Consultation about noninvasive firming, suitability and recovery'],
    link:['Visit the treatment suite','/visit/treatment-suite/']
  },
  {
    id:'prevention',name:'Preventive health',label:'Prevention',cover:photo('visit/assessment.webp','A clinician preparing a blood pressure cuff.',74),
    lead:'Bring your family history and any recent results. Together, decide which additional checks could change your care.',
    items:['Heart and metabolic risk review, blood pressure, height and weight','Optional strength and body composition assessment','Selected lab work through qualified partners, with a review of results','Nutrition, activity and sleep planning'],
    link:['Plan a preventive visit','/care/preventive-care/']
  },
  {
    id:'migraine',name:'Adult migraine care',label:'Migraine',cover:photo('cinema/recovery.webp','A resting area with a soft chair and low lighting.'),
    lead:'Ask for dimmer lights, less noise or a break. Start by describing what happens on a headache day.',
    items:['Headache history, medication review and neurological examination','A written plan for attacks, prevention and referrals when needed','Optional quiet rest and a four-week check-in with a headache diary'],
    link:['Explore migraine care','/care/migraine/'],extra:['Print a headache diary','/care/migraine/#headache-diary']
  },
  {
    id:'follow-up',name:'Follow-up visits',label:'Follow-up',cover:photo('visit/journal.webp','A clinician writing down the next steps in a visit.',65),
    lead:'Return to the question that brought you in. Compare how things look and feel with where you started.',
    items:['A review of results, measurements or optional progress images','A conversation about how your plan fits daily life and any side effects','Updated next steps, timing and coordination with other clinicians'],
    link:['See how follow-up works','/care/follow-up/']
  }
]
