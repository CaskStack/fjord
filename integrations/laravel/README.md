# Fjord for Blade and Livewire

The Composer package includes four anonymous Blade components for Laravel 13. Livewire 4 is optional. The components use the same CSS classes as the React package and forward HTML and Livewire attributes.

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

## Livewire example

In a Laravel 13 application with Livewire 4 installed, copy the sample files to these locations and render `<livewire:subject-check />` in your layout.

| Sample | Application path |
| --- | --- |
| examples/SubjectCheck.php | app/Livewire/SubjectCheck.php |
| examples/livewire/subject-check.blade.php | resources/views/livewire/subject-check.blade.php |

Submit a blank subject, a subject over 60 characters and a short subject. The example validates the input without persisting or sending it.

## Tests

From this directory run `composer install` and `composer test`. The Testbench suite renders Blade templates and exercises a Livewire validation failure followed by a successful submission.
