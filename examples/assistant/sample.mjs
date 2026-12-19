// Deliberately small fixture shared by both standalone hosts.
export const periods=['This week','Last week']
export const groups=['All','Email','SMS']
export function selection(period,group) {
  const weeks=periods.map((_,i)=>[
    {name:'Welcome series',group:'Email',amount:i?1640:1840,comparison:i?203:219},
    {name:'Pickup reminders',group:'SMS',amount:i?625:690,comparison:i?131:147},
    {name:'Club renewal',group:'SMS',amount:i?900:840,comparison:i?118:112},
  ].filter(row=>group==='All'||row.group===group))
  const index=periods.indexOf(period)
  const rows=weeks[index]
  return {period,group,other:weeks[1-index],report:{title:'Campaigns',measures:['Sent','Clicks'],rows}}
}
