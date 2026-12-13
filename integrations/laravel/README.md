# Fjord for Blade and Livewire

The Composer package includes 14 anonymous Blade components for Laravel 13. Livewire 4 is optional. The components use the same CSS classes as the React package and forward HTML and Livewire attributes.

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

### Optional refraction

Install the glass package with `npm install https://caskstack.github.io/fjord/npm/glass.tgz`. Add this once in your Vite entry point to enhance current controls and controls added by Livewire. The browser determines support for SVG backdrop filters.

```js
import { observeLiquidGlass } from '@caskstack/fjord-glass'

const glass = observeLiquidGlass(document.body)
if (import.meta.hot) import.meta.hot.dispose(() => glass.destroy())
```

For a single static control use `mountLiquidGlass(element)` instead. Call the returned handle's `destroy()` when removing a mounted view.

## Livewire examples

In a Laravel 13 application with Livewire 4 installed, copy each pair you want to try.

| Sample | Application path |
| --- | --- |
| examples/DraftFilters.php | app/Livewire/DraftFilters.php |
| examples/livewire/draft-filters.blade.php | resources/views/livewire/draft-filters.blade.php |
| examples/SubjectCheck.php | app/Livewire/SubjectCheck.php |
| examples/livewire/subject-check.blade.php | resources/views/livewire/subject-check.blade.php |

Render `<livewire:draft-filters />` in your layout. Choose SMS and turn on Starred only to narrow the three example drafts to one. Search for Club to see the empty state. Clear filters restores the full set.

Render `<livewire:subject-check />` for the validation example. Submit a blank subject, a subject over 60 characters and a short subject. The example validates the input without persisting or sending it.

## Tests

From this directory run `composer install` and `composer test`. The Testbench suite renders Blade templates and checks control semantics, attribute forwarding, Livewire filtering and validation recovery.
