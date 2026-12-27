// Collections are derived from the authenticated brand catalog. No private assets or
// patient information are bundled in the frontend. Keep specific prefixes first.
export const campaigns = [
  {id:'science', label:'Science of SUZU', description:'Technology and how care works', match:/^social\/science-of-suzu-/},
  {id:'launch', label:'Summer 2027 launch', description:'Opening invitations and waitlist', match:/^(?:social\/(?:summer-2027-(?!calm-)|instagram-launch$|story-launch$)|motion\/tulsa-opening-short$|signage\/(?:apple-tv-waitlist|vertical-waitlist|waitlist-qr)$)/},
  {id:'calm', label:'Calm & migraine', description:'Gentle health education', match:/^social\/summer-2027-calm-/},
  {id:'quiet', label:'Quiet Arrival', description:'A quieter patient experience', match:/\/(?:a-quiet-arrival|quiet-arrival)-/},
  {id:'family', label:'Family moments', description:'Care shared with loved ones', match:/^social\/family-/},
  {id:'regional', label:'Regional films', description:'Oklahoma, Texas and Kansas', match:/^social\/regional-/},
  {id:'journal', label:'SUZU Journal', description:'Editorial stories and stills', match:/^(?:social|studio)\/journal-/},
  {id:'signature', label:'Signature films', description:'Cinematic brand storytelling', match:/^social\/animated-/},
  {id:'universe', label:'Brand Universe', description:'Creative direction and concept book', match:/^studio\/brand-universe-/},
  {id:'essentials', label:'Brand essentials', description:'Identity, print, fonts and more'}
]
export function campaignOf(item){
  return campaigns.find(c=>c.match?.test(item.key))?.id || 'essentials'
}
export function campaignGroups(items){
  const grouped = new Map(campaigns.map(c=>[c.id,[]]))
  for(const item of items)grouped.get(campaignOf(item)).push(item)
  return campaigns.map(c=>({...c,items:grouped.get(c.id)})).filter(c=>c.items.length)
}
