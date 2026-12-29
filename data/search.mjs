// Public routes only. Descriptions summarize the page, including pre-opening status.
export const origin='https://www.suzuhealth.com'
export const brand='Suzu Health'
export const absolute=path=>origin+path
export const tourFilm='/suzu/cinema/visit.mp4'
export const tourPoster='/suzu/cinema/reception.webp'
export const filmDate='2026-12-25T09:58:34-06:00'
export const profile='Suzu Health plans to open in Tulsa, Oklahoma, in summer 2027 with skin health, preventive care and adult migraine services.'
export const sources={
  migraine:'https://americanmigrainefoundation.org/migraine-diagnosis-treatment/',
  stroke:'https://www.cdc.gov/stroke/signs-symptoms/index.html',
  diary:'https://migrainetrust.org/live-with-migraine/self-management/keeping-a-migraine-diary/'
}
const pages=[
  ['/plan/','Plan a visit','Plan Your SUZU Visit | Health & Skin Care in Tulsa','Choose your goals and build a private list of questions for a future visit. Compare proposed memberships and explore a fictional care plan.'],
  ['/','Suzu Health','Suzu Health | Skin, Preventive & Migraine Care in Tulsa',
    'Suzu Health opens in Tulsa in summer 2027. Explore skin health, preventive care and adult migraine visits. Join the waitlist for booking news.'],
  ['/digital/','App & portal','Patient App & Web Portal Preview | Suzu Health Tulsa',
    'Preview the Suzu Health app and web portal planned for summer 2027. Try digital check-in, real-time result updates and clinician-reviewed summaries with sample data.'],
  ['/services/','Services','Skin, Wellness & Migraine Services in Tulsa | Suzu Health',
    'Browse the services planned for summer 2027 in Tulsa, from facials and skin photography to preventive health checks, adult migraine care and follow-up.'],
  ['/waitlist/','Opening waitlist','Join the Tulsa Waitlist for Summer 2027 | Suzu Health',
    'Join the Suzu Health email waitlist for our summer 2027 opening in Tulsa, Oklahoma. Hear when the service menu, pricing and appointments are available.'],
  ['/care/','Planned care','Skin Health, Prevention & Migraine Visits | Suzu Health',
    'Compare four types of visits planned for Suzu Health in Tulsa. Learn what to bring, which checks are optional and how follow-up would work.'],
  ['/care/skin-health/','Skin health','Skin Health Consultations in Tulsa | Suzu Health',
    'Preview a skin consultation at Suzu Health’s planned Tulsa clinic. Discuss daily routines, optional photography, treatment choices and recovery time.'],
  ['/care/preventive-care/','Preventive care','Preventive Care Visits in Tulsa | Suzu Health',
    'Learn how a planned preventive visit in Tulsa would use your health history and prior results to guide decisions about measurements and lab work.'],
  ['/care/migraine/','Migraine care','Migraine Care in Tulsa & Printable Headache Diary | Suzu Health',
    'Explore Suzu Health’s planned migraine visits in Tulsa, with adjustable lighting, a written care plan and follow-up. Print a free four-week headache diary.'],
  ['/care/follow-up/','Follow-up','Follow-Up Visits & Progress Reviews | Suzu Health Tulsa',
    'See how a follow-up at our proposed Tulsa clinic could compare symptoms, measurements or skin photographs and help you decide what to change.'],
  ['/visit/','The rooms','Inside the Planned Tulsa Clinic | Suzu Health',
    'Explore eight stops at Suzu Health in Tulsa, Oklahoma. See the indoor garden, consultation room, private imaging pod and treatment suite.'],
  ['/visit/reception/','Reception','Reception & Check-In | Suzu Health Tulsa',
    'Preview digital check-in at Suzu Health in Tulsa, see how to request a quieter welcome and choose where to discuss personal details.'],
  ['/visit/garden-lounge/','Garden lounge','Indoor Garden & Quiet Waiting Area | Suzu Health Tulsa',
    'Visit the garden lounge in Suzu Health’s Tulsa design. Find a seat under the skylight, away from the main walkway, and prepare for a private conversation.'],
  ['/visit/consultation/','Consultation','Private Skin Consultation Room | Suzu Health Tulsa',
    'Step inside the proposed Tulsa consultation room and see how to describe changes in your skin, share product labels and choose a priority for your visit.'],
  ['/visit/assessment/','Assessment','Health Assessment Room | Suzu Health Tulsa',
    'Explore the planned assessment room in Tulsa. Learn what to ask before a blood pressure check and how earlier readings can help guide the conversation.'],
  ['/visit/body-imaging/','Body imaging','Whole-Body Skin Photography & Privacy | Suzu Health Tulsa',
    'Explore the proposed whole-body skin photography pod in Tulsa, including a private changing area, curved doors, operator supervision and consent.'],
  ['/visit/skin-imaging/','Skin imaging','Close-Up Skin Photography | Suzu Health Tulsa',
    'Preview the skin imaging room at Suzu Health in Tulsa. See how to choose an area to photograph, review the image and compare changes over time.'],
  ['/visit/treatment-suite/','Treatment suite','Private Skin Treatment Suite | Suzu Health Tulsa',
    'Tour a planned Tulsa skin treatment suite. Find questions to ask about aftercare, cost, recovery and what to expect before choosing a treatment.'],
  ['/visit/gallery/','The gallery','The Gallery & Planning Your Next Visit | Suzu Health Tulsa',
    'Follow the gallery back toward reception in the Tulsa clinic design. See what to clarify about results, next steps and follow-up before you leave.'],
  ['/tour/','3D clinic tour','3D Tour of the Planned Tulsa Clinic | Suzu Health',
    'Watch a guided film or explore Suzu Health’s proposed 3,200-square-foot Tulsa clinic in 3D, from the indoor olive garden to six suites and the imaging pod.'],
  ['/questions/','Questions','Opening, Appointments & Visit FAQs | Suzu Health Tulsa',
    'Suzu Health plans to open in Tulsa in summer 2027. Find answers about joining the waitlist, appointments, membership, photography and the 3D tour.']
]
// Short lines for the limited space in a messaging app. No tracking parameters.
const previews={
  '/plan/':['Plan your visit','Choose what matters to you and explore a sample year of care in Tulsa.'],
  '/':['A quiet arrival','Opening summer 2027 in Tulsa. Explore the clinic and join the waitlist.'],
  '/digital/':['App & portal preview','Try a sample digital visit. Planned for summer 2027 in Tulsa.'],
  '/services/':['Our services','Explore six areas of care planned for summer 2027 in Tulsa.'],
  '/waitlist/':['Join the waitlist','Tulsa · Summer 2027. Get the service menu and news when booking opens.'],
  '/care/':['Planned care in Tulsa','Explore skin health, preventive care, migraine visits and follow-up.'],
  '/care/skin-health/':['Skin health','What to bring to a skin consultation and how to compare your options.'],
  '/care/preventive-care/':['Preventive care','What your health history can tell us before choosing tests.'],
  '/care/migraine/':['Migraine care','Explore a quieter visit and print a free four-week headache diary.'],
  '/care/follow-up/':['Follow-up visits','How to compare symptoms, measurements and photographs over time.'],
  '/visit/':['Inside the clinic','Explore eight stops in the planned Tulsa clinic.'],
  '/visit/reception/':['Reception','A first look at check-in and ways to request a quieter welcome.'],
  '/visit/garden-lounge/':['The garden lounge','Take a look beneath the skylight in the indoor olive garden.'],
  '/visit/consultation/':['The consultation room','A private space to talk through changes in your skin and your priorities.'],
  '/visit/assessment/':['The assessment room','What to expect before a blood pressure check.'],
  '/visit/body-imaging/':['The imaging suite','See how the design provides privacy for whole-body skin photography.'],
  '/visit/skin-imaging/':['Skin photography','A closer look at taking and comparing skin photographs with consent.'],
  '/visit/treatment-suite/':['The treatment suite','A private room for skin care and a conversation about recovery.'],
  '/visit/gallery/':['The gallery','A quiet walk back to reception with a plan for your next visit.'],
  '/tour/':['The 3D clinic tour','Explore the proposed Tulsa clinic in 3D or watch the guided film.'],
  '/questions/':['Before you visit','Answers about opening plans, appointments, privacy and the Tulsa tour.']
}
export const catalog=Object.fromEntries(pages.map(([path,label,title,description])=>{
  const slug=path.split('/').filter(Boolean).join('-')||'home'
  const [preview,summary]=previews[path]
  return [path,{path,label,title,description,preview,summary,url:absolute(path),
    share:'/suzu/share/'+slug+'.jpg',clip:'/suzu/clips/'+slug+'.mp4'}]
}))
export function currentPage(route,content){
  return catalog[content.page?.url||(route==='/'?'/':route+'/')]
}
