import {FjordProvider, Navbar} from '@caskstack/fjord-react'

export const workspaces = {
  dashboard:'Dashboard', schedule:'Calendar', planner:'Planner', workflow:'Workflow', composer:'Composer'
}

export default function Workspace({page,appearance,onChange,children}) {
  const {material, background} = appearance
  function picker(label,key,values) {
    return <label>{label}
      <select className="fj-input" value={appearance[key]}
        onChange={event=>onChange({...appearance,[key]:event.target.value})}>
        {values.map(name=><option key={name} value={name.toLowerCase()}>{name}</option>)}
      </select>
    </label>
  }
  return <FjordProvider className="workspace-demo" material={material} background={background}>
    <div className="workspace-tools">
      <Navbar label="Campaign views">
        {Object.entries(workspaces).map(([key,label])=>
          <a key={key} href={'#'+key} aria-current={page===key?'page':undefined}>{label}</a>)}
      </Navbar>
      <div className="workspace-pickers">
        {picker('Finish','material',['Crystal','Glass','Frosted','Elevated','Solid'])}
        {picker('Backdrop','background',['Aurora','Glacier','Arctic','Fjord','Sunset','Midnight'])}
      </div>
    </div>
    {children}
  </FjordProvider>
}
