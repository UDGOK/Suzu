// The preview uses a fixed local clinic clock. Times are minutes since midnight.
export function bookingRules(people,services,{baseDay='2027-07-14',now=11*60+20}={}){
  const serviceById=new Map(services.map(item=>[item.id,item]))
  const patientIds=new Set(people.map(item=>item.id))
  const turnover=10
  return function checkBooking(visits,candidate,{allowPast=false}={}){
    const {id,day,start,patient,service,room,provider}=candidate
    const entry=serviceById.get(service)
    if(!entry)return 'Choose a service.'
    if(!patientIds.has(patient))return 'Choose a patient.'
    if(!entry.rooms.includes(room))return 'Choose a compatible suite for this service.'
    if(!entry.providers.includes(provider))return 'Choose a provider who offers this service.'
    const date=new Date(day+'T00:00:00Z')
    if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==day)return 'Choose a valid date.'
    const end=start+entry.minutes
    if(!Number.isInteger(start)||start<480||end>1080)return 'Visits must start and finish between 8 AM and 6 PM.'
    if(!allowPast&&(day<baseDay||(day===baseDay&&start<now)))return 'Choose a time from now onward.'
    for(const visit of visits){
      if(visit.day!==day||visit.status==='Cancelled'||(id&&id===visit.id))continue
      const existing=serviceById.get(visit.service)
      const gap=Math.max(visit.start-end,start-(visit.start+existing.minutes))
      if(gap>=turnover)continue
      if(visit.room===room)return 'This suite is occupied or within its 10-minute reset.'
      if(entry.equipment&&entry.equipment===existing.equipment)return entry.equipment+' is in use or within its 10-minute reset.'
      if(gap<0&&visit.provider===provider)return 'This provider already has a visit at that time.'
      if(gap<0&&visit.patient===patient)return 'This patient already has a visit at that time.'
    }
    return ''
  }
}
