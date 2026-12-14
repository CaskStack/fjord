# Fjord for Blade and Livewire

The Composer package includes 34 anonymous Blade components for Laravel 13. Livewire 4 is optional. The components use the same CSS classes as the React package and forward HTML and Livewire attributes.

## Try a local checkout

With a Fjord checkout next to your Laravel project, run these commands in the Laravel project. The wildcard development constraint uses the local path repository until the package has a release.

```sh
composer config repositories.fjord path ../fjord/integrations/laravel
composer require 'caskstack/fjord-blade:*@dev'
mkdir -p public/fjord
cp ../fjord/packages/css/*.css public/fjord/
```

Add `<link rel="stylesheet" href="{{ asset('fjord/style.css') }}">` to your layout. Recopy all stylesheets after updating Fjord. Laravel discovers the service provider through Composer.

```blade
<x-fjord::card glass>
    <x-fjord::text-field id="contact" name="email" type="email" label="Email"
        description="Work address" :error="$errors->first('email')" />
    <x-fjord::button type="submit">Save</x-fjord::button>
    <x-fjord::button variant="secondary">Cancel</x-fjord::button>
    <x-fjord::thinking-orb state="idle" appearance="glacier" :size="48" />
</x-fjord::card>
```

Use a unique field ID for every input. Buttons default to `type="button"`. Orb states include idle, thinking, searching, composing, listening, speaking, success and error. Set `label` for a localized status.

## Materials

Wrap the page or just a panel in `<x-fjord::provider>`. The wrapper emits a div with the same attributes used by the HTML and React packages. Styling works without JavaScript.

```blade
<x-fjord::provider material="glass" theme="dark" background="brand"
    brand-color="#008473" style="padding: 2rem">
    <x-fjord::card material="frosted">
        <x-fjord::text-field id="subject" label="Subject" wire:model="subject" />
        <x-fjord::button material="crystal" wire:click="save">Save draft</x-fjord::button>
        <x-fjord::button material="solid" variant="secondary">Cancel</x-fjord::button>
    </x-fjord::card>
</x-fjord::provider>
```

- Set `material` to `crystal`, `glass`, `frosted`, `elevated` or `solid`. Cards, metrics, tables, buttons, text fields, native pickers, multi-selects, tabs, disclosures, dialogs, file inputs, menus and the glass components accept the prop individually. The nearest material setting applies. Existing `glass` cards still work.
- Choose `light` or `dark` with `theme`. Omit it to inherit the surrounding color scheme.
- Choose `aurora`, `glacier`, `midnight`, `arctic`, `fjord`, `sunset` or `brand` with `background`. The optional `brand-color` accepts a six-digit hex color beginning with `#` and sets `--fj-brand`.
- For an existing layout, put `data-fjord-material="glass"` on the body. Use the [glass designer](https://caskstack.github.io/fjord/docs/#glass-designer) to preview the result and adjust the finish.

## Standalone controls

The tabs, disclosure, menu and dialog share their browser behavior with the [Go templates](../../examples/laravel-go/README.md#standalone-controls). Copy the standalone ES module next to the CSS in your Laravel application.

```sh
cp ../fjord/packages/dom/index.js public/fjord/dom.js
cp ../fjord/packages/dom/morph.js public/fjord/morph.js
```

Load the module once in your layout. A single mount also enhances newly inserted controls. For a temporary subtree, retain the handle returned by `mountFjord(element)` and call its `destroy()` method before removing the subtree.

```blade
<script type="module">
    import { mountFjord } from "{{ asset('fjord/dom.js') }}"
    mountFjord(document)
</script>
```

Give each component a unique ID without whitespace. Tabs derive panel IDs by appending the one-based position to the supplied ID. All panels are visible until JavaScript initializes. Use `:expanded="true"` on a disclosure to start it open.

```blade
@php
    $items = [
        ['label' => 'Summary', 'content' => 'Spring release'],
        ['label' => 'Audience', 'content' => 'Club members'],
    ];
@endphp
<x-fjord::tabs id="campaign" label="Campaign" :items="$items" />
<x-fjord::disclosure id="notes" label="Delivery notes">
    Times use the winery time zone.
</x-fjord::disclosure>
<x-fjord::dialog id="preview" title="Campaign preview" trigger="Open preview" material="frosted" drawer="bottom">
    <p>Join us for the spring release.</p>
</x-fjord::dialog>
```

Use `drawer="bottom"` for a bottom sheet or `drawer="end"` for a side panel. Omit `drawer` for a centered modal. All three use the same native dialog, close button and Escape behavior. The material applies to both the opener and the dialog.

### Action menus

Use the same standalone module above. Give each menu a unique panel ID and put ordinary buttons or links in the slot. Without the module the actions remain visible and the trigger stays hidden. After mounting, the trigger opens the menu, arrow keys move between enabled actions and Escape returns focus to the trigger. Native links and form submissions keep their usual behavior.

```blade
<form action="/drafts" method="get">
    <x-fjord::menu id="draft-actions" label="Drafts" material="frosted">
        <button type="submit" name="channel" value="SMS">SMS drafts</button>
        <a href="/drafts">All drafts</a>
    </x-fjord::menu>
</form>
```

Set `type="button"` on actions that should only run a local or Livewire handler. The component forwards `class`, `wire:key` and material attributes to the wrapper. Use stable IDs in loops. For an existing `<x-fjord::glass-dropdown>`, continue using the native disclosure and optional Blade helper described below. Each implementation manages its own triggers.

### Forms and split actions

The form below submits with or without the standalone module. Replace the preview route with your own. Give each split button a unique menu ID. Its `type`, `name`, `value` and Livewire attributes go to the primary button. The secondary trigger opens the slotted actions when enhanced. With scripting off the secondary actions remain visible.

```blade
<x-fjord::provider material="glass" background="fjord">
    <form method="get" action="/preview">
        <x-fjord::text-field id="headline" name="headline" label="Headline" floating-label />
        <x-fjord::text-field id="copies" name="copies" label="Copies" type="number"
            min="1" max="10" step="1" value="1" />
        <x-fjord::choice type="switch" name="featured" label="Featured badge" value="1" />
        <x-fjord::slider name="size" label="Headline size" min="14" max="28" value="18" />
        <x-fjord::split-button id="preview-options" label="Preview" menu-label="Other previews"
            type="submit" name="mode" value="desktop" material="frosted">
            <button type="submit" name="mode" value="mobile">Mobile preview</button>
            <a href="/preview">Reset</a>
        </x-fjord::split-button>
    </form>
</x-fjord::provider>
```

Use `floating-label` on a text field or autocomplete. A real label stays associated with the input. The number field uses the browser's native stepper. Choices default to checkboxes and also support `type="radio"` or `type="switch"`. Give related radios the same name and wrap them in a fieldset with a legend. Validate submitted field types, ranges and step sizes on the server.

## Attachments and choices

Use these native controls with a standard form or Livewire. Give each control a unique ID. The autocomplete uses a datalist of suggestions. A browser can accept any text, so validate the submitted value against the choices allowed for this user. In a multi-select, use a name ending in `[]` so PHP receives every selected value.

```blade
@php
    $senders = [
        ['value' => 'club', 'label' => 'Wine club'],
        ['value' => 'events', 'label' => 'Tasting room events'],
    ];
    $audiences = [
        ['value' => 'members', 'label' => 'Members'],
        ['value' => 'visitors', 'label' => 'Visitors'],
        ['value' => 'archived', 'label' => 'Archived', 'disabled' => true],
    ];
@endphp
<form method="post" enctype="multipart/form-data" action="{{ route('drafts.store') }}">
    @csrf
    <x-fjord::autocomplete id="sender" name="sender" label="Sender" required
        :options="$senders" :value="old('sender')" :error="$errors->first('sender')" />
    <x-fjord::multi-select id="audiences" name="audiences[]" label="Audiences" required
        :options="$audiences" :selected="old('audiences', [])" size="3"
        description="Use Ctrl or Command on a desktop to select multiple groups."
        :error="$errors->first('audiences') ?: $errors->first('audiences.*')" />
    <x-fjord::file-upload id="attachments" name="attachments[]" label="Attachments" multiple
        accept=".pdf,.png,.jpg,.jpeg" description="Up to three PDFs or images, 5 MiB each."
        :error="$errors->first('attachments') ?: $errors->first('attachments.*')" />
    <x-fjord::button type="submit">Save draft</x-fjord::button>
</form>
```

Point the action at your application's route. The file input never sets a previously selected path. The picker only filters the choices it displays, so check file type, count and size in the receiving action before storage. For the example values, use these Laravel validation rules.

```php
$validated = $request->validate([
    'sender' => ['required', 'string', 'in:club,events'],
    'audiences' => ['required', 'array', 'min:1'],
    'audiences.*' => ['string', 'distinct', 'in:members,visitors'],
    'attachments' => ['sometimes', 'array', 'max:3'],
    'attachments.*' => ['file', 'mimes:pdf,png,jpg,jpeg', 'max:5120'],
]);
```

Livewire users can pass `wire:model` directly to each control. Bind a multi-select to an array and omit `selected` when Livewire owns the state. File inputs require the `WithFileUploads` trait on the owning Livewire component. The application handles storage and access permissions.

## Metrics and tables

Set a finish on the provider or override it on a metric or table. The metric renders a description list with an optional comparison slot. The table uses the caption to label the scroll region. Supply the native table headings and rows in the slot. Wrapper attributes include `wire:key`, `class` and `id`.

```blade
<x-fjord::provider material="glass" background="aurora">
    <x-fjord::metric-card label="Click rate" value="15%">Last 30 days</x-fjord::metric-card>
    <x-fjord::table caption="Channel breakdown" material="frosted">
        <thead><tr><th scope="col">Channel</th><th scope="col">Delivered</th></tr></thead>
        <tbody><tr><th scope="row">Email</th><td>4,000</td></tr></tbody>
    </x-fjord::table>
</x-fjord::provider>
```

## Local dates and times

Use a unique `id` and a visible `label` on each picker. Pickers inherit the provider finish. Apply `material="solid"` on the range to keep both fields opaque, or set `material` directly on an individual date or time input. Dates use `YYYY-MM-DD` and times use `HH:mm` for minute precision. These strings represent local calendar and clock values. The application chooses a time zone when converting them to an instant. Native `step` uses days for dates and seconds for times.

```blade
<x-fjord::date-picker id="pickup" label="Pickup date" name="pickup" required
    :value="old('pickup')" :error="$errors->first('pickup')" />
<x-fjord::time-picker id="arrival" label="Arrival time" name="arrival"
    min="09:00" max="17:00" step="900" :error="$errors->first('arrival')" />
<x-fjord::date-range-picker id="visit" label="Visit dates" required
    start-name="checkin" end-name="checkout" start-label="Check in" end-label="Check out"
    :start-attributes="['value' => old('checkin')]" :end-attributes="['value' => old('checkout')]"
    :start-error="$errors->first('checkin')" :end-error="$errors->first('checkout')" />
```

The range defaults to input names `start` and `end`. It forwards `min`, `max`, `step`, `required`, `disabled` and `readonly` to both inputs. Use `description` and `error` for shared feedback. Set input-specific attributes such as `:start-attributes="['wire:model.live' => 'start']"` for Livewire updates. Set HTML attribute names in your template.

Validate dates, ordering and any timing constraints on the server. The range fields accept the same start and end date. For the example above, use `required|date_format:Y-m-d` for check-in and `required|date_format:Y-m-d|after_or_equal:checkin` for check-out. The ScheduleCheck example also validates quarter-hour times.

## Individual liquid glass controls

Each control renders native HTML. The shared stylesheet provides the glass material, keyboard focus styles and contrast fallbacks. Use a varied backdrop with legible foreground colors. No scene canvas or React runtime is required.

```blade
<form method="get">
    <label>Search <x-fjord::glass-input type="search" name="q" /></label>
    <label>Channel
        <x-fjord::glass-select name="channel">
            <option>Email</option>
            <option>SMS</option>
        </x-fjord::glass-select>
    </label>
    <label><x-fjord::glass-checkbox name="archived" /> Include archived</label>
    <label><x-fjord::glass-switch name="starred" /> Starred only</label>
    <label>Spacing <x-fjord::glass-slider name="spacing" min="8" max="32" value="16" /></label>
    <x-fjord::glass-button-group aria-label="View">
        <button type="submit" name="view" value="grid">Grid</button>
        <button type="submit" name="view" value="list">List</button>
    </x-fjord::glass-button-group>
    <x-fjord::glass-button type="submit">Apply</x-fjord::glass-button>
    <x-fjord::glass-icon-button type="reset" label="Reset filters">
        <span aria-hidden="true">↺</span>
    </x-fjord::glass-icon-button>
</form>
<x-fjord::glass-badge role="status">Draft</x-fjord::glass-badge>
<label>Notes <x-fjord::glass-textarea name="notes" rows="3" :value="old('notes')" /></label>
```

Use a visible label or an accessible name for every field. Give icon buttons a `label` or `aria-label`. For segmented controls with persistent selection, keep `aria-pressed` on the selected button in sync with your application. Textareas accept a `value` or default slot content. When Livewire owns the content, use `wire:model` alone.

### Scoped glass materials

Set `data-fjord-glass` on a wrapper or directly on a control. Clear lets more of the backdrop show through. Frosted increases blur and tint. Use `default` to reset a nested preset. The material is separate from the light, dark or high-contrast theme.

```blade
<div data-fjord-glass="clear">
    <x-fjord::glass-button>Preview</x-fjord::glass-button>
    <label>Subject
        <x-fjord::glass-input name="subject" data-fjord-glass="frosted" />
    </label>
</div>
```

The [glass designer](https://caskstack.github.io/fjord/docs/#glass-designer) lets you adjust `--fj-glass-blur`, `--fj-glass-saturation`, `--fj-glass-tint` and `--fj-glass-rim`. Scope the exported CSS to your own wrapper and check label contrast against the actual backdrop.

### Navigation, actions and notifications

Copy the small Blade helper and its styles into your Vite project. These files use native HTML controls and work independently of the optional refraction renderer.

```sh
cp vendor/caskstack/fjord-blade/resources/js/actions.js resources/js/fjord-actions.js
cp vendor/caskstack/fjord-blade/resources/actions.css resources/css/fjord-actions.css
```

Import both from your application entry point once. The helper delegates events so controls added by Livewire work without reinstalling listeners.

```js
import '../css/fjord-actions.css'
import { installGlassActions } from './fjord-actions.js'

const actions = installGlassActions()
if (import.meta.hot) import.meta.hot.dispose(() => actions.destroy())
```

```blade
<x-fjord::glass-dock label="Campaigns">
    <a href="/drafts" aria-current="page">Drafts</a>
    <a href="/reports">Reports</a>
</x-fjord::glass-dock>

<x-fjord::glass-dropdown label="Actions">
    <button type="button" commandfor="review" command="show-modal">Review draft</button>
    <a href="/drafts">All drafts</a>
</x-fjord::glass-dropdown>

<x-fjord::glass-dialog id="review" title="Review draft" close-label="Close review" wire:ignore.self>
    <p>Make sure the subject and message are ready.</p>
    <button type="button" commandfor="review" command="close">Done</button>
</x-fjord::glass-dialog>

<x-fjord::glass-toast tone="success">Draft saved</x-fjord::glass-toast>
```

Give each dialog a unique ID. Place it outside the disclosure. Use direct child links and buttons inside the dropdown. Tab follows document order, arrow keys move between actions, and Escape closes the disclosure and returns focus. The browser manages modal focus. For a Livewire dialog, `wire:ignore.self` protects the native open state while its contents update.

Toast tones are `info`, `success` and `error`. Only errors use an urgent alert. The helper dismisses a toast locally. When server state determines visibility, clear the notification in your application as well.

### Optional refraction

Install the glass package with `npm install https://caskstack.github.io/fjord/npm/glass.tgz`. Add this once in your Vite entry point to enhance current controls and controls added by Livewire. The browser determines support for SVG backdrop filters.

```js
import { observeLiquidGlass, observeHighlights } from '@caskstack/fjord-glass'

const glass = observeLiquidGlass(document.body)
const controls = observeHighlights(document.body)
if (import.meta.hot) import.meta.hot.dispose(() => {
  controls.destroy()
  glass.destroy()
})
```

Wrap standard controls in a section with `data-fjord-material="glass"` for directional pressure, switch dragging and pointer lighting. The same observer covers new controls after a Livewire update.

For a single static control use `mountLiquidGlass(element)` instead. Call the returned handle's `destroy()` when removing a mounted view.

## Livewire examples

In a Laravel 13 application with Livewire 4 installed, copy each pair you want to try.

| Sample | Application path |
| --- | --- |
| examples/CampaignDashboard.php | app/Livewire/CampaignDashboard.php |
| examples/livewire/campaign-dashboard.blade.php | resources/views/livewire/campaign-dashboard.blade.php |
| examples/CampaignPipeline.php | app/Livewire/CampaignPipeline.php |
| examples/livewire/campaign-pipeline.blade.php | resources/views/livewire/campaign-pipeline.blade.php |
| examples/ScheduleCheck.php | app/Livewire/ScheduleCheck.php |
| examples/livewire/schedule-check.blade.php | resources/views/livewire/schedule-check.blade.php |
| examples/DraftFilters.php | app/Livewire/DraftFilters.php |
| examples/livewire/draft-filters.blade.php | resources/views/livewire/draft-filters.blade.php |
| examples/SubjectCheck.php | app/Livewire/SubjectCheck.php |
| examples/livewire/subject-check.blade.php | resources/views/livewire/subject-check.blade.php |

Render `<livewire:campaign-dashboard />` to compare the last 7 and 30 days of sample traffic. The live summary totals Email and SMS deliveries and clicks. The click rate divides total clicks by total deliveries. Toggle either widget independently. Pick a material or toggle dark mode without resetting the current reporting period or hidden widgets. Reloading restores the default period and both widgets. The [Laravel Go dashboard](../../examples/laravel-go/README.md#campaign-analytics) has matching data and controls.

Render `<livewire:campaign-pipeline />` to move a sample campaign from Brief through Writing to Review and back. The glass select offers adjacent stages. Livewire validates every move and stores the stage and version in the session. Reopen a stale tab and submit to see the current stage and a conflict message. Production systems should authorize moves and check versions atomically in shared storage. The [Laravel Go version](../../examples/laravel-go/README.md#campaign-handoffs) follows the same flow.

Render `<livewire:schedule-check />` to check an inclusive date range and local start time. The frosted form scopes both native date inputs and the local time field. It validates without storing or dispatching a campaign.

Render `<livewire:draft-filters />` in your layout. With the standalone module loaded, open Quick filters and choose Starred SMS to narrow three drafts to one. Search for Club to see the empty state. Clear filters restores the full set. Without the standalone module both Livewire actions appear directly on the page.

Render `<livewire:subject-check />` for the validation example. Submit a blank subject, a subject over 60 characters and a short subject. The example validates the input without persisting or sending it.

## Tests

From this directory run `composer install` and `composer test`. The Testbench suite renders Blade templates and checks control semantics, attribute forwarding, Livewire filtering and validation recovery.

## Composer release check

After installing dependencies, run `composer release:check` in this directory. This validates the manifest, runs the test suite and creates `release/fjord-blade.tar`. The check compares each packaged view, the provider, the license, the README and the manifest to the local files. It rejects unexpected top-level paths such as dependencies or tests. Keep the CSS and DOM assets at the same revision as the package. This command does not publish to Packagist.
