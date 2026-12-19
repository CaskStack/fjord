// Each snippet uses only its named Fjord export and native HTML elements.
function section(group, entries) {
  return entries.map(([name, description, props, code]) => ({ name, group, description, props, code }))
}

export const reference = [
  ...section('Materials', [
    ['FjordProvider', 'Set a shared surface, color mode and background for a section or an entire app.',
      'material accepts crystal, glass, frosted, elevated or solid. Set theme to light or dark, or inherit the current mode. Choose aurora, glacier, midnight, arctic, fjord, sunset or brand as the background. For brand, supply brandColor. This wrapper renders a div and forwards native attributes.',
      `<FjordProvider material="glass" theme="dark" background="aurora">
  <section className="fj-card">
    <button className="fj-button" type="button" data-fjord-material="solid">Save draft</button>
  </section>
</FjordProvider>`],
    ['AmbientBackground', 'Fill a section with a slow mesh gradient, film grain or fluted glass behind the content.',
      'shader accepts mesh, grain or fluted. colors takes three to five CSS colors, deepest first. speed scales the drift and 0 holds a still frame. maxPixelRatio caps canvas resolution and defaults to 1.5. Place it first inside a positioned parent that sets isolation: isolate. It is hidden from assistive technology and ignores the pointer. It draws one still frame under reduced motion, data-fjord-motion none or reduced and solid material, pauses offscreen or in a hidden tab, and shows a CSS gradient without WebGL2. Forced colors and the contrast preset remove it.',
      `<section style={{ position: 'relative', isolation: 'isolate' }}>
  <AmbientBackground shader="mesh" colors={['#0a1339', '#304694', '#2ce0ce', '#8456ff']} />
  <h2>Quarterly review</h2>
</section>`],
  ]),
  ...section('Forms', [
    ['Slider', 'Adjust a value on a native range input.',
      'Supply label and optional name, min, max and step. Use defaultValue for a starting point or value and onChange for a controlled number.',
      '<Slider label="Brightness" name="brightness" defaultValue={65} material="glass" />'],
    ['RangeSlider', 'Choose lower and upper limits with two keyboard-accessible thumbs.',
      'Use names for the two submitted fields. Pass a pair to defaultValue or control both limits with value and onChange.',
      '<RangeSlider label="Price" names={["low","high"]} min={0} max={100} defaultValue={[20,80]} />'],
    ['Stepper', 'Enter a number directly or adjust it with the increment and decrement buttons.',
      'Give the field a label and set min, max and step. Use name for form submission. onChange receives a number.',
      '<Stepper label="Seats" name="seats" min={1} max={12} defaultValue={2} />'],
    ['SplitButton', 'Pair a primary action with a menu of alternatives.',
      'Set label and onClick for the main action, menuLabel for the menu trigger and items for its choices.',
      `<SplitButton label="Save" onClick={save} menuLabel="More save options"
  items={[{label: "Save a copy", onSelect: duplicate}]} />`],
    ['RichTextEditor', 'Format a message with bold, italic, underline and lists.',
      'Use value with onChange or defaultValue for formatted HTML. name adds a hidden form input. Pasted content is plain text. The server must validate and sanitize submitted content.',
      '<RichTextEditor label="Message" name="message" defaultValue="<p>Welcome</p>" />'],
    ['Autocomplete', 'Filter choices and select one result with the keyboard or pointer.',
      'Provide label and options with value and label. name submits the selected option value. onChange receives a string or an empty string when cleared.',
      `<Autocomplete label="Sender" name="sender" options={[
  { value: 'club', label: 'Club team' },
  { value: 'events', label: 'Events team' },
]} />`],
    ['MultiSelect', 'Search a list and remove selected values individually.',
      'Use value or defaultValue with an array of option values. onChange receives an array. name creates one form entry per selection.',
      `<MultiSelect label="Audience" name="groups[]" options={[
  { value: 'members', label: 'Members' },
  { value: 'guests', label: 'Guests' },
]} />`],
    ['FileUpload', 'Choose or drop files and review them before upload.',
      'Use multiple, accept, maxFiles and maxSize in bytes. Use a multipart form or provide onUpload(files, { signal, onProgress }) for custom transport. Validate files again on your server.',
      '<FileUpload label="Attachments" name="attachments[]" multiple accept="image/png,application/pdf" maxFiles={3} maxSize={5242880} />'],
    ['DatePicker', 'Choose a calendar date using the native date control.',
      'Set label and name. Use YYYY-MM-DD for value, defaultValue, min and max. The native change event exposes the local date in target.value.',
      '<DatePicker label="Release date" name="release" min="2027-01-01" required />'],
    ['TimePicker', 'Choose a local time without converting to UTC.',
      'Provide a label. Use HH:mm for defaultValue or value. The native step is measured in seconds. Set error for server feedback.',
      '<TimePicker label="Send time" name="send_time" defaultValue="09:30" step={900} />'],
    ['DateRangePicker', 'Select a start and end date with an ordering check.',
      'Use label for the legend and startName and endName for submission. Pass a value or defaultValue with start and end strings. onChange receives the new pair.',
      '<DateRangePicker label="Report dates" defaultValue={{ start: "2027-01-01", end: "2027-01-31" }} />'],
    ['Button', 'Trigger an action or submit a form. The default type prevents accidental submission.',
      'variant accepts primary or secondary. type defaults to button. Set material to override the surrounding finish. Native button props pass through.',
      '<Button type="submit">Save draft</Button>'],
    ['IconButton', 'Name an action that uses only a symbol or icon.',
      'label supplies the accessible name. variant defaults to secondary. Pass the icon as children.',
      '<IconButton label="Print" onClick={() => window.print()}>⎙</IconButton>'],
    ['ButtonGroup', 'Give related actions a shared accessible name.',
      'label names the group. Supply native or Fjord buttons as children.',
      `<ButtonGroup label="Draft actions">
  <button type="submit">Save</button>
  <button type="reset">Reset</button>
</ButtonGroup>`],
    ['Field', 'Arrange a custom control, visible label and supporting text.',
      'Accepts native div props. Connect the label and control using matching htmlFor and id values.',
      `<Field>
  <label htmlFor="guests">Guests</label>
  <input id="guests" type="number" min={1} />
</Field>`],
    ['Label', 'Associate a visible name with a form control.',
      'htmlFor points to the input id. You can also nest the input inside the label.',
      '<Label>Pickup date <input type="date" name="pickup" /></Label>'],
    ['TextField', 'Collect one line of text with linked help and validation feedback.',
      'label is required. Set floatingLabel to move the label above the value on focus. type supports text, number, search, email, url, tel and password. description adds help. error marks the input invalid. material applies to the input.',
      `<TextField floatingLabel label="Reply address" name="reply" type="email"
  description="Replies go to this inbox." required />`],
    ['Textarea', 'Collect a multiline message with an associated label and optional error.',
      'Pass label, description, error and native textarea props. Use defaultValue for initial content.',
      '<Textarea label="Message" name="message" rows={5} maxLength={600} />'],
    ['Checkbox', 'Let a user opt into an independent choice.',
      'label names the checkbox. Use defaultChecked for an initial choice or checked and onChange to control it.',
      '<Checkbox label="Include archived drafts" name="archived" />'],
    ['RadioGroup', 'Present mutually exclusive choices under a shared legend.',
      'Provide label, name and options with unique string values. onValueChange receives the selected value. An option can be disabled.',
      `<RadioGroup label="Channel" name="channel" defaultValue="email"
  options={[
    { label: 'Email', value: 'email' },
    { label: 'SMS', value: 'sms' }
  ]} />`],
    ['Switch', 'Express an on or off setting with a labeled native checkbox.',
      'Use label and native checkbox props. Read event.currentTarget.checked in onChange.',
      '<Switch label="Show previews" name="previews" defaultChecked />'],
    ['Select', 'Offer a compact native choice list with built-in field feedback.',
      'label names the control. Pass option elements as children and use description or error for feedback.',
      `<Select label="Audience" name="audience">
  <option value="club">Club members</option>
  <option value="all">All subscribers</option>
</Select>`],
  ]),
  ...section('Liquid glass', [
    ['GlassRail', 'Stack glass navigation links that wrap on smaller screens.',
      'Set current to a matching href. Each item needs a label and href and supports an optional decorative icon.',
      '<GlassRail label="Campaigns" current="#dashboard" items={[{label:"Report",href:"#dashboard"},{label:"Planner",href:"#planner"}]} />'],
    ['GlassFloatingPanel', 'Open an anchored glass panel without blocking the page.',
      'Use label to name the dialog and trigger for button content. Set align to start or end. Escape closes the panel and restores focus.',
      '<GlassFloatingPanel label="Report guide" trigger="Help"><p>Choose a period.</p></GlassFloatingPanel>'],
    ['GlassSegmentedControl', 'Select one workspace view with a glass switcher.',
      'Supply options with unique values. Pass value and onChange for a controlled selection. Native radios support arrow keys.',
      '<GlassSegmentedControl label="View" defaultValue="board" options={[{value:"board", label:"Board"}, {value:"list", label:"List"}]} />'],
    ['GlassRadioGroup', 'Choose one form value from individual glass controls.',
      'Set name for form submission. Supports required, disabled, defaultValue and controlled value with onChange.',
      '<GlassRadioGroup label="Channel" name="channel" required options={[{value:"email", label:"Email"}, {value:"sms", label:"SMS"}]} />'],
    ['GlassButton', 'Place a translucent action over a varied background.',
      'Set material to override the surrounding finish. Native button props pass through. type defaults to button. Use aria-pressed for a toggle action.',
      '<GlassButton type="submit">Save draft</GlassButton>'],
    ['GlassButtonGroup', 'Combine related buttons in a shared glass surface.',
      'Supply aria-label and child buttons. For persistent choices, keep aria-pressed in sync with selection.',
      `<GlassButtonGroup aria-label="Message actions">
  <button type="submit">Save</button>
  <button type="reset">Reset</button>
</GlassButtonGroup>`],
    ['GlassInput', 'Give a native text or search input a refractive edge.',
      'Use native input props, including type, name and onChange. Supply a visible label or aria-label.',
      `<GlassInput type="search" name="query"
  aria-label="Search drafts" placeholder="Search drafts" />`],
    ['GlassSelect', 'Choose an option with a glass field and the browser’s native picker.',
      'Accepts native select props and option children. Use a label or aria-label.',
      `<GlassSelect aria-label="Inbox width" defaultValue="phone">
  <option value="phone">Phone</option>
  <option value="wide">Wide</option>
</GlassSelect>`],
    ['GlassSlider', 'Adjust a numeric setting on a glass range track.',
      'Set min, max and step. Read event.currentTarget.valueAsNumber in onChange.',
      `<label>Spacing
  <GlassSlider min={8} max={32} step={2} defaultValue={18} />
</label>`],
    ['GlassSwitch', 'Show a binary setting with a sliding glass switch.',
      'Uses a checkbox with the switch role. Supply checked and onChange or set defaultChecked.',
      '<label><GlassSwitch name="dark" /> Dark inbox</label>'],
    ['GlassCheckbox', 'Include a single selectable option in a glass form.',
      'Accepts native checkbox props. Wrap it in a label or connect a label with htmlFor.',
      '<label><GlassCheckbox name="starred" /> Star this draft</label>'],
    ['GlassTextarea', 'Write a longer message inside a rounded glass field.',
      'Use native textarea props such as rows, maxLength and defaultValue. Supply an accessible name.',
      '<GlassTextarea aria-label="Message" name="body" rows={4} maxLength={600} />'],
    ['GlassBadge', 'Mark a category or short status with a glass pill.',
      'Accepts native span props. Pass a brief text label as children.',
      '<GlassBadge>Scheduled</GlassBadge>'],
    ['GlassIconButton', 'Fit a named icon action into a compact glass button.',
      'aria-label is required. Supply an icon as children. Set material to override the surrounding finish. Native button props pass through.',
      `<GlassIconButton aria-label="Print draft" onClick={() => window.print()}>
  <span aria-hidden="true">⎙</span>
</GlassIconButton>`],
    ['GlassTabs', 'Switch glass panels with arrow keys, Home and End while preserving edits.',
      'Provide label and items with label, content and optional disabled. Use defaultIndex or control the index with index and onChange.',
      `<GlassTabs label="Campaign" items={[
  { label: 'Edit', content: <textarea aria-label="Message" /> },
  { label: 'Review', content: <p>Check the audience.</p> }
]} />`],
  ]),
  ...section('Navigation', [
    ['CommandCenter', 'Prioritize commands for the active selection or view.',
      'A command with contexts appears when any entry matches activeContexts. Omit contexts for global actions. Use shortcut on only one palette per page.',
      '<CommandCenter activeContexts={["report"]} items={[{id:"print", label:"Print report", contexts:["report"], onSelect:()=>window.print()}]} />'],
    ['TreeView', 'Navigate nested choices with arrow keys and typeahead.',
      'Use unique IDs across the tree. Control selection with value and onChange and disclosure with expanded and onExpandedChange. Enter or Space selects.',
      '<TreeView label="Regions" defaultExpanded={["west"]} items={[{id:"west", label:"West", children:[{id:"ca", label:"California"}]}]} />'],
    ['GlassNav', 'Place navigation links in a translucent navigation landmark.',
      'label names the landmark and defaults to Primary. Pass links or controls as children.',
      `<GlassNav label="Campaigns">
  <a href="/drafts">Drafts</a>
  <a href="/reports">Reports</a>
</GlassNav>`],
    ['FloatingToolbar', 'Keep actions near the bottom of a scrolling region.',
      'Set label and pass links or buttons. Place the toolbar after the scrollable content.',
      `<FloatingToolbar label="Draft actions">
  <button type="submit">Save</button>
  <a href="#top">Back to top</a>
</FloatingToolbar>`],
    ['CommandPalette', 'Search actions by label and keywords, then activate a result with Enter.',
      'Each item needs id, label and onSelect. Add keywords for synonyms. Set rankMatches to prioritize labels over keywords. Enable shortcut on one palette for Ctrl or Command + K.',
      `<CommandPalette shortcut items={[{
  id: 'print', label: 'Print draft',
  keywords: ['paper'], onSelect: () => window.print()
}]} />`],
    ['AppShell', 'Arrange a header, optional sidebar and content with a skip link.',
      'header and sidebar accept React nodes. mainAs defaults to main. Use div when nested inside an existing main landmark.',
      `<AppShell header={<strong>North Coast</strong>}
  sidebar={<a href="/drafts">Drafts</a>}>
  <h1>Campaigns</h1>
</AppShell>`],
    ['Navbar', 'Group primary links in a named navigation landmark.',
      'label defaults to Primary. Add aria-current to the active link.',
      `<Navbar label="Main">
  <a href="/" aria-current="page">Home</a>
  <a href="/reports">Reports</a>
</Navbar>`],
    ['Sidebar', 'Present vertical navigation for a workspace.',
      'label defaults to Workspace. Pass links as children.',
      `<Sidebar label="Library">
  <a href="/drafts">Drafts</a>
  <a href="/archive">Archive</a>
</Sidebar>`],
    ['Breadcrumb', 'Show a path to the current page.',
      'Each item has a label and optional href. The last item marks the current page.',
      `<Breadcrumb items={[
  { label: 'Campaigns', href: '/campaigns' },
  { label: 'Winter release' }
]} />`],
    ['Tabs', 'Switch related panels with the keyboard while keeping their contents mounted.',
      'Pass items with label and content. defaultIndex starts at zero. onSelect receives the newly selected index.',
      `<Tabs label="Reports" items={[
  { label: 'Email', content: <p>240 deliveries</p> },
  { label: 'SMS', content: <p>80 deliveries</p> }
]} />`],
    ['Pagination', 'Move through a one-based sequence with Previous and Next buttons.',
      'Provide page, totalPages and onPageChange. Update the page in your application when the callback receives a new number.',
      `<Pagination page={1} totalPages={4}
  onPageChange={page => window.location.assign('?page=' + page)} />`],
    ['Menu', 'Reveal a small list of links or buttons. Escape returns focus to the trigger.',
      'label is the visible disclosure text. Children retain native keyboard behavior.',
      `<Menu label="Account">
  <a href="/profile">Profile</a>
  <a href="/settings">Settings</a>
</Menu>`],
    ['PageHeader', 'Introduce a page with a heading and optional actions.',
      'title renders an h1. description and actions accept React nodes.',
      `<PageHeader title="Campaigns" description="Upcoming releases"
  actions={<a href="/new">New draft</a>} />`],
    ['Toolbar', 'Let users move between actions with arrow keys, Home and End.',
      'Hold a button and pull toward its neighbor. Nearby glass buttons join during pressure. Use fusion={false} to keep them separate. Links retain their own behavior.',
      `<Toolbar label="Editing">
  <button type="submit">Save</button>
  <button type="reset">Reset</button>
</Toolbar>`],
  ]),
  ...section('Surfaces', [
    ['DashboardBuilder', 'Reorder, hide or widen individual dashboard widgets.',
      'Use unique widget IDs. Array order sets position. Set defaultLayout or provide layout and onLayoutChange for persistence. Choose Customize to drag or use move buttons.',
      '<DashboardBuilder label="Performance" widgets={[{id:"totals",title:"Delivered",content:<strong>1,200</strong>},{id:"clicks",title:"Clicks",content:<strong>120</strong>}]} />'],
    ['SplitPane', 'Resize and collapse a panel next to its content.',
      'Use defaultSize or controlled size and onSizeChange. Width is a percentage from 15 to 85, or zero for collapsed. Narrow layouts stack.',
      '<SplitPane label="Filters" primary={<p>Regions</p>} secondary={<p>Audience</p>} />'],
    ['Popover', 'Reveal contextual help next to its trigger, with an inline fallback.',
      'trigger sets the button text. Pass the help content as children. Set tooltip for a short hint on hover or focus. Escape dismisses it.',
      `<Popover trigger="What is reach?">
  <p>Reach counts unique recipients.</p>
</Popover>`],
    ['Card', 'Group related content in a padded surface.',
      'Choose a material or keep the original glass boolean for a translucent background. Native div props pass through.',
      '<Card glass><h2>Audience</h2><p>120 members</p></Card>'],
    ['Dialog', 'Open a native modal with a heading and built-in close action.',
      'trigger supplies the button content. title names the dialog. Pass the body as children.',
      `<Dialog trigger="Preview" title="Message preview">
  <p>Join us on Saturday.</p>
</Dialog>`],
    ['Drawer', 'Slide a panel in from the trailing edge or raise a sheet from the bottom of the screen.',
      'Provide trigger content, a title and children. The panel includes a Close button. Set placement="bottom" for a bottom sheet.',
      `<Drawer trigger="Guide" title="Writing tips">
  <p>Keep your subject short.</p>
</Drawer>`],
    ['Accordion', 'Organize several native disclosures under one group.',
      'Each item requires a label for the summary and content for the body.',
      `<Accordion items={[
  { label: 'Drafts', content: 'Unsent messages' },
  { label: 'Archive', content: 'Past campaigns' }
]} />`],
    ['Collapsible', 'Hide optional details behind a single expandable summary.',
      'label is the summary. Set defaultOpen to start expanded.',
      `<Collapsible label="Delivery notes" defaultOpen>
  <p>All times are local.</p>
</Collapsible>`],
    ['EmptyState', 'Explain a missing result and suggest a useful next action.',
      'Provide a title and optional description and actions.',
      `<EmptyState title="No drafts yet"
  description="Create a message to get started."
  actions={<a href="/new">New draft</a>} />`],
    ['Separator', 'Mark a boundary between related sections or controls.',
      'orientation defaults to horizontal. Use vertical between side-by-side controls.',
      '<Separator orientation="vertical" />'],
  ]),
  ...section('Feedback', [
    ['AssistantChat', 'Offer suggested questions and cancellable replies with a thinking orb.',
      'Provide respond(message, {signal,history,update}) returning a Promise of plain text. Pass signal to your request. Call update({status,partial}) to show tool progress and streamed text. History contains completed turns. Pass voice with a state and optional amplitude to animate the orb. Enter sends, Shift+Enter inserts a line and Escape stops.',
      '<AssistantChat label="Assistant" suggestions={["Help"]} respond={async message => "You asked about " + message} />'],
    ['NotificationCenter', 'Review updates, filter unread messages and dismiss items.',
      'Provide unique IDs, title and optional detail and read fields. Use items and onChange to persist the updated list.',
      '<NotificationCenter label="Updates" defaultItems={[{id:"1",title:"Review requested"}]} />'],
    ['ActivityPanel', 'Show review progress, intermediate results and explicit approval for a job.',
      'job is an ActivityJob or null. Provide onCancel and onApprove. onStart, busy and error are optional. Your application updates the job.',
      `<ActivityPanel job={{
  id: 'review', revision: 2, version: 1,
  state: 'running', progress: 35, results: ['Length checked']
}}
  onCancel={() => console.log('Cancel requested')}
  onApprove={() => console.log('Approval requested')} />`],
    ['AgentRun', 'Show one agent run as a transcript of text, reasoning, tool calls, plans and approvals.',
      'parts is an ordered array. Each part has a stable id and a type of user, text, reasoning, tool, steps or approval. state drives the status line and orb. onApprove and onDeny receive the approval part id. onStop shows Stop while the agent works and Escape also stops. onRetry shows Retry after an error or a stop. usage adds a context meter. The log follows new output until the reader scrolls up.',
      `<AgentRun label="Research agent" state="waiting"
  usage={{ used: 48200, limit: 200000 }}
  parts={[
    { type: 'user', id: 'u1', text: 'Email the June summary to the club.' },
    { type: 'reasoning', id: 'r1', seconds: 4, text: 'I need June orders, then a draft.' },
    { type: 'tool', id: 't1', name: 'search_orders', state: 'done',
      summary: 'June 2026', input: { month: '2026-06' }, output: { orders: 412 } },
    { type: 'text', id: 'm1', text: 'June had 412 orders. The draft is ready.' },
    { type: 'approval', id: 'a1', title: 'Send this email?', tool: 'send_email',
      input: { to: 'club@example.com', subject: 'June summary' } },
  ]}
  onApprove={id => console.log('Approved ' + id)}
  onDeny={id => console.log('Denied ' + id)} />`],
    ['AgentStatus', 'Say what an agent is doing in one line with a matching orb.',
      'state accepts idle, thinking, searching, calling, writing, waiting, done, error or stopped. label replaces the default text. detail adds secondary text such as elapsed time. appearance accepts aurora, glacier, plasma or nebula. The label shimmers while the agent works unless motion is reduced.',
      '<AgentStatus state="searching" label="Searching drafts" detail="12s" />'],
    ['StreamingText', 'Fade in newly received text without animating what is already shown.',
      'Pass the full text received so far and set streaming while more is expected. The element sets aria-busy while streaming. Text is rendered as plain text with line breaks preserved.',
      '<StreamingText text="June had 412 orders, up 8% on May." streaming />'],
    ['Reasoning', 'Disclose a model’s reasoning while it streams and collapse it afterwards.',
      'Set streaming to open the panel and animate the label. When streaming ends the panel closes unless the reader opened or closed it. seconds sets the closed label, such as Thought for 4 seconds. label overrides it. defaultOpen keeps it open.',
      `<Reasoning seconds={4} defaultOpen>
  The request needs June orders first, then a short draft.
</Reasoning>`],
    ['ToolCall', 'Show one tool invocation, its state and its arguments and result.',
      'state accepts pending, running, done, error or denied. summary is a short description beside the name. input and output accept a string or any JSON value and appear when the row is expanded. error adds an alert. Without input, output or error the row does not expand.',
      `<ToolCall name="search_orders" state="done" summary="June 2026"
  input={{ month: '2026-06' }} output={{ orders: 412 }} defaultOpen />`],
    ['ToolApproval', 'Ask a person to allow or deny an action before an agent runs it.',
      'title is the question. tool and input show exactly what will run. Provide onApprove and onDeny. onAlways adds an Always allow choice. Set state to approved or denied to replace the buttons with the outcome. busy disables the buttons while your request is pending. Enforce the decision on the server.',
      `<ToolApproval title="Send this email?" tool="send_email"
  input={{ to: 'club@example.com', subject: 'June summary' }}
  onApprove={() => console.log('Approved')}
  onDeny={() => console.log('Denied')} />`],
    ['AgentSteps', 'List the steps of a plan and mark the one in progress.',
      'steps have a unique id, a title, an optional detail and a state of pending, active, done, error or skipped. label names the plan. The header counts completed steps.',
      `<AgentSteps label="Plan" steps={[
  { id: '1', title: 'Find June orders', state: 'done' },
  { id: '2', title: 'Draft the summary', state: 'active', detail: 'Writing' },
  { id: '3', title: 'Send for approval', state: 'pending' },
]} />`],
    ['ContextMeter', 'Show how much of a model’s context window a conversation has used.',
      'used and limit are token counts. label names the meter for assistive technology and defaults to Context. The ring turns amber at 80% and red at 95%.',
      '<ContextMeter used={168000} limit={200000} />'],
    ['ThinkingOrb', 'Communicate an assistant’s current activity through motion and a spoken status.',
      'appearance accepts dots, aurora, glacier, plasma or nebula. state selects the activity. size is in pixels. amplitude ranges from 0 to 1. label overrides the announcement.',
      `<ThinkingOrb appearance="dots" state="searching"
  size={64} label="Searching drafts" />`],
    ['Spinner', 'Announce a pending operation with an indeterminate indicator.',
      'label names the operation for screen readers and defaults to Loading.',
      '<Spinner label="Loading campaigns" />'],
    ['Skeleton', 'Reserve space for pending content without announcing a placeholder.',
      'Accepts span props such as className and style. Announce loading separately when needed.',
      '<Skeleton style={{ width: "12rem", height: "1rem" }} />'],
    ['Progress', 'Show how much of an operation has finished.',
      'label names the progress bar. max defaults to 100. Omit value for indeterminate progress.',
      '<Progress label="Importing contacts" value={72} />'],
    ['Badge', 'Identify a category or state in a compact inline label.',
      'tone accepts neutral, success or danger. Pass the visible label as children.',
      '<Badge tone="success">Approved</Badge>'],
    ['Alert', 'Announce an update or call attention to an error.',
      'tone accepts neutral, success or danger. Danger uses the alert role. Other tones use status.',
      '<Alert tone="danger">Enter a subject before saving.</Alert>'],
    ['Avatar', 'Show a person’s photo with initials as the fallback.',
      'name provides the accessible label and initials. src is an optional image URL.',
      '<Avatar name="Alex Reed" />'],
  ]),
  ...section('Data and scheduling', [
    ['DonutChart', 'Inspect the share of each category with a selectable legend and data table.',
      'Supply nonnegative values and unique labels. Selection is a zero-based index. Use selected with onSelect or provide defaultSelected.',
      '<DonutChart label="Clicks" data={[{label:"Email",value:72},{label:"SMS",value:48}]} />'],
    ['TrendChart', 'Compare multiple series at a selected point in time.',
      'Supply one value per label in each series. Selection defaults to the last point. Pass selected and onSelect to synchronize charts.',
      '<TrendChart label="Clicks" labels={["Mon","Tue","Wed"]} series={[{label:"Email",values:[8,11,7]},{label:"SMS",values:[5,3,6]}]} />'],
    ['KanbanBoard', 'Move cards between stages and reorder them within a column.',
      'Use unique column and card IDs. Array order sets position. Use cards and onChange to persist moves. Enable selectable for title buttons. Pass selectedId and onSelectionChange to control the selection, using null to clear it. Every drag action has a select or button alternative.',
      '<KanbanBoard selectable label="Campaigns" columns={[{id:"draft",title:"Draft"},{id:"ready",title:"Ready"}]} defaultCards={[{id:"1",title:"Club newsletter",columnId:"draft"}]} />'],
    ['VirtualGrid', 'Browse large local datasets with fixed-height rows and sortable columns.',
      'Supply stable row IDs and column keys. Set height, rowHeight and overscan to tune rendering. Use single-line, noninteractive cells. Arrow keys move the active cell. Enter sorts a heading.',
      '<VirtualGrid label="Members" columns={[{key:"id",label:"Member"}]} rows={Array.from({length:10000},(_,i) => ({id:i+1}))} />'],
    ['Table', 'Place native table markup inside a keyboard-focusable scrolling region.',
      'caption names the table and its region. Pass native table sections as children.',
      `<Table caption="Delivery totals">
  <tbody>
    <tr><th scope="row">Email</th><td>240</td></tr>
  </tbody>
</Table>`],
    ['DataTable', 'Search, sort, page and select rows by stable ID.',
      'Supply caption, rows with unique ids and columns with key and label. Use filterable on individual columns. Enable columnVisibility, multiSort and selectAllMatching for advanced controls. Shift adds sort keys. onSelectionChange receives IDs.',
      `<DataTable caption="Drafts" selectable selectAllMatching columnVisibility
  pageSize={5} pageSizeOptions={[5,10,20]} multiSort
  rows={[{ id: 1, name: 'Winter' }, { id: 2, name: 'Spring' }]}
  columns={[{ key: 'name', label: 'Campaign', sortable: true, filterable: true }]} />`],
    ['Calendar', 'Select a local date in a month or week grid with keyboard navigation.',
      'Use defaultValue or value with onChange. Dates use YYYY-MM-DD. counts maps dates to event totals. view defaults to month.',
      `<Calendar view="week" defaultValue="2026-12-14"
  counts={{ '2026-12-14': 2 }} />`],
    ['Scheduler', 'Add, edit or reschedule events in day, week, month and agenda views.',
      'Set defaultView to day for hourly slots or agenda for a grouped list. defaultAgendaRange accepts 7, 30 or all. Use defaultEvents for local edits or events with onEventsChange to persist changes. Give each event a unique id, title, local YYYY-MM-DD date and HH:mm time.',
      `<Scheduler defaultDate="2026-12-14" defaultView="agenda"
  defaultEvents={[{
    id: 'club', title: 'Club tasting',
    date: '2026-12-14', time: '15:00'
  }]} />`],
    ['MetricCard', 'Highlight a single measure with an optional comparison.',
      'label names the measure. value accepts a React node. change is a numeric percentage, so 4.5 displays as +4.5%. comparison adds context.',
      `<MetricCard label="Subscribers" value="1,840"
  change={4.5} comparison="since last month" />`],
    ['LineChart', 'Plot an ordered series with keyboard-readable points and a data table.',
      'Provide title and data in display order. Each point has a label and finite numeric value. description and formatValue are optional.',
      `<LineChart title="Daily opens" data={[
  { label: 'Mon', value: 42 },
  { label: 'Tue', value: 64 },
  { label: 'Wed', value: 58 }
]} />`],
    ['BarChart', 'Compare categories on a shared zero baseline with a matching data table.',
      'Provide title and data with a label and finite value per bar. formatValue controls the displayed units.',
      `<BarChart title="Click rate" formatValue={n => n + '%'}
  data={[
    { label: 'Email', value: 6 },
    { label: 'SMS', value: 14 }
  ]} />`],
  ]),
  ...section('Forms', [
    ['HoldButton', 'Confirm a destructive action by pressing and holding, with a fill that shows the time left.',
      'onConfirm runs after holdMs (default 1000). Releasing early cancels. Enter and Space hold too. A click without a press, as assistive technology sends, arms the button and a second activation confirms. Set holdMs to 0 for an ordinary button. tone="danger" uses the danger color. Without motion the fill appears at once.',
      '<HoldButton tone="danger" onConfirm={() => console.log("Deleted")}>Hold to delete</HoldButton>'],
    ['SlideToConfirm', 'Confirm by dragging a thumb to the end of a track.',
      'label names the slider. onConfirm runs once at the end. Arrow keys and Page Up or Page Down move the thumb, End or Enter confirm at once and Escape resets. Completion is announced with confirmedLabel. A short drag springs back.',
      '<SlideToConfirm label="Slide to send" onConfirm={() => console.log("Sent")} />'],
  ]),
  ...section('Feedback', [
    ['RollingNumber', 'Roll each digit to a new value in tabular numerals.',
      'Pass value and optional Intl.NumberFormat format and locales. Screen readers hear the plain value through a polite live region; set live="off" for values that change constantly. Under reduced motion the digits swap at once.',
      '<RollingNumber value={1280} format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} />'],
    ['playFjordSound', 'Play a short synthesized tick for a user action, only where sound is switched on.',
      'Call it from an event handler with the event target and a kind: tick, on, off, confirm or cancel. It stays silent unless the target or an ancestor has data-fjord-sound="on", never autoplays and needs no audio files. Switch, HoldButton and SlideToConfirm already call it.',
      '<div data-fjord-sound="on"><button className="fj-button" type="button" onClick={event => playFjordSound(event.currentTarget, "confirm")}>Play confirm sound</button></div>'],
  ]),
]

export const additions = [
  {name:'GlassDock', description:'Move between destinations using ordinary links in a compact glass navigation bar.',
    props:'label names the navigation landmark. Give each item a label and href. Set current to the active href. Optional icons are decorative.',
    code:'<GlassDock label="Sections" current="#drafts" items={[\n  { label: "Drafts", href: "#drafts" },\n  { label: "Reports", href: "#reports" }\n]} />'},
  {name:'GlassDropdown', description:'Open Actions with a keyboard, pointer or touch. Watch the menu grow from the button, then choose Rename draft. Escape folds the dialog back into Actions.',
    props:'label names the trigger. Supply items with label, onSelect and optional disabled. Enable contextMenu to support right-click and Shift+F10 on the trigger. Arrow keys move through available actions. Escape closes the menu.',
    code:'<GlassDropdown contextMenu label="Actions" items={[\n  { label: "Rename", onSelect: () => setOpen(true) },\n  { label: "Archive", onSelect: archive }\n]} />'},
  {name:'GlassDialog', description:'Choose Actions, then Rename draft. Press Escape to fold the dialog back into Actions. Focus returns immediately.',
    props:'Provide open, title, onClose and children. Use onClose to update application state after dismissal.',
    code:'<GlassDialog open={open} title="Rename draft" onClose={() => setOpen(false)}>\n  <form onSubmit={save}>\n    <label>Name <input name="title" required /></label>\n    <button type="submit">Save</button>\n  </form>\n</GlassDialog>'},
  {name:'GlassToast', description:'Announce a result without moving focus away from the current task.',
    props:'message and onDismiss are required. tone accepts info, success or error. Notifications persist until dismissed unless you set duration in milliseconds.',
    code:'{saved && <GlassToast message="Draft saved" tone="success"\n  onDismiss={() => setSaved(false)} />}'}]
const charts = {
  name:'Chart', group:'Data and scheduling', package:'@caskstack/fjord-charts',
  description:'Visualize series with the optional Fjord Charts package. Choose area, stacked-area, sparkline, grouped-bar, stacked-bar, combo, heatmap, gauge, scatter, bubble, funnel, waterfall, treemap, sankey or radar.',
  props:'Pass a config with a kind, title, labels and series. Each series needs a name and one finite numeric value per label. Use the same units across series when comparing totals. Set finish to glow for shaded bars and a soft halo, which forced colors and the contrast preset omit. brush adds From and To range sliders to area, stacked-area, sparkline, bar and combo charts. A series pattern of hatch or dots fills without relying on colour. Motion stops under reduced motion.',
  code:`<Chart config={{
  kind: 'stacked-area',
  title: 'Visits by channel',
  labels: ['Mon', 'Tue', 'Wed', 'Thu'],
  series: [
    {name: 'Email', values: [23, 34, 29, 44]},
    {name: 'Social', values: [11, 14, 21, 18]}
  ]
}} />`,
}
const periods = {
  name:'PeriodSwitcher', group:'Data and scheduling', package:'@caskstack/fjord-charts',
  description:'Switch one chart between periods such as 7, 30 and 90 days. Charts of the same kind ease to the new values, and the headline figures update with an announcement.',
  props:'label names the radio group. Supply periods with an id, label, chart config and optional stats of label, value and change. Use value and onChange to control the selection, or defaultValue to let the switcher keep it. finish, material, brush and syncGroup pass through to the chart. Arrow keys move between periods. Motion stops under reduced motion.',
  code:`<PeriodSwitcher label="Period" defaultValue="week" periods={[
  {id: 'week', label: '7 days', stats: [{label: 'Orders', value: '174', change: '+6%'}],
    config: {kind: 'area', title: 'Orders this week', labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      series: [{name: 'Orders', values: [18, 14, 21, 20, 31, 39, 31]}]}},
  {id: 'month', label: '30 days', stats: [{label: 'Orders', value: '742', change: '+11%'}],
    config: {kind: 'area', title: 'Orders this month', labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
      series: [{name: 'Orders', values: [174, 186, 183, 199]}]}}
]} />`,
}
const workspace = [
  {name:'DataGrid',description:'Edit, group, sort and filter large tables with pinned columns, saved views and virtual rows and columns.',
    props:'Supply rows with distinct IDs and stable column keys. Use onEdit to commit changes. For remote data, supply server.page, pageSize, total and onQuery. The actions callback receives the filtered, sorted selection and ordered columns.',
    code:'<DataGrid label="Orders" columns={[{key:"name",label:"Channel",frozen:true},{key:"orders",label:"Orders",aggregate:"sum"}]} rows={[{id:1,name:"Online",orders:64}]} />'},
  {name:'GridActions',description:'Export a grid selection to Excel or CSV and chart a numeric column.',
    props:'Pass rows and columns from DataGrid actions. Remote exports cover the loaded page. Chart previews use the first 100 rows and measures with finite values throughout the selection.',
    code:'<GridActions title="Sales" columns={[{key:"count",label:"Orders"}]} rows={[{id:1,count:64}]} />'},
  {name:'WorkspaceShell',description:'Navigate an application with a collapsible sidebar, mobile drawer, breadcrumbs and nested links.',
    props:'Set current to the active href. Provide onNavigate for client-side routing and mainAs="div" inside an existing main landmark.',
    code:'<WorkspaceShell label="Cellar" items={[{label:"Orders",href:"/orders"}]} current="/orders"><h1>Orders</h1></WorkspaceShell>'},
  {name:'AnalyticsDashboard',description:'Build and edit a dashboard of metrics, linked charts and saved widget layouts.',
    props:'Pass distinct labels and named series of matching length. Use rangeControls={false} for parent filters. Widgets accept patterns, glow and brush. A unique storageKey remembers layout by account and report on this device.',
    code:'<AnalyticsDashboard label="Sales" labels={["Jan","Feb"]} series={[{name:"Orders",values:[20,30]}]} />'},
  {name:'SmartForm',description:'Validate a multi-step form with conditional fields, asynchronous rules and accessible error recovery.',
    props:'Use when to conditionally include fields. Validators receive a value, all values and an AbortSignal. Return field errors or a general _form error on submission.',
    code:'<SmartForm label="Contact" steps={[{title:"Sign up",fields:[{name:"email",type:"email",label:"Email",required:true}]}]} onSubmit={() => {}} />'},
].map(item=>({...item,group:'Application workspace',package:'@caskstack/fjord-workspace'}))
export const components = [...additions.map(item => ({ ...item, group:'Liquid glass' })), ...reference, charts, periods, ...workspace]
