import {useState} from 'react'
import {SmartForm} from '@caskstack/fjord-workspace'

const steps = [
  {title:'Contact details',fields:[
    {name:'email',label:'Email',type:'email',required:true,
      description:'Try member@example.com to simulate an existing member.',
      validate:async (email, _, signal)=>{
        await new Promise(resolve=>setTimeout(resolve,200))
        if (!signal.aborted && email.toLowerCase()==='member@example.com') return 'This member is already registered.'
      }},
    {name:'confirm',label:'Confirm email',type:'email',required:true,
      validate:(value,values)=>value!==values.email?'Email addresses must match.':undefined},
  ]},
  {title:'Club preferences',fields:[
    {name:'delivery',label:'Delivery method',type:'select',required:true,
      options:[{label:'Collect in person',value:'pickup'},{label:'Ship to me',value:'ship'}]},
    {name:'address',label:'Delivery address',type:'textarea',required:true,
      when:values=>values.delivery==='ship'},
    {name:'events',label:'Include local events',type:'checkbox'},
  ]},
]

export default function FormsDemo() {
  const [saved,setSaved] = useState(false)
  return <section aria-label="Club signup example">
    <h2>Wine club signup</h2>
    <p>Enter sample details to preview a wine club registration. The example runs locally and saves nothing.</p>
    {saved ? <>
      <p role="status">Registration preview complete.</p>
      <button type="button" className="fj-button" onClick={()=>setSaved(false)}>Start again</button>
    </> : <SmartForm label="Wine club signup" steps={steps} submitLabel="Preview registration"
      onSubmit={()=>setSaved(true)}/>}
  </section>
}
