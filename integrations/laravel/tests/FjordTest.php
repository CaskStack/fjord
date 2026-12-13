<?php

namespace CaskStack\Fjord\Tests;

use App\Livewire\SubjectCheck;
use CaskStack\Fjord\FjordServiceProvider;
use Illuminate\Support\Facades\Blade;
use Livewire\Livewire;
use Livewire\LivewireServiceProvider;
use Orchestra\Testbench\TestCase;

require_once __DIR__.'/../examples/SubjectCheck.php';

final class FjordTest extends TestCase
{
    protected function getPackageProviders($app): array
    {
        return [FjordServiceProvider::class, LivewireServiceProvider::class];
    }

    public function test_component_defaults_and_attribute_forwarding(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::card glass>
                <x-fjord::button variant="secondary" wire:click="save" class="extra">Save</x-fjord::button>
                <x-fjord::thinking-orb state="searching" appearance="glacier" />
            </x-fjord::card>
            BLADE);

        foreach (['fj-card fj-glass', 'type="button"', 'data-variant="secondary"', 'wire:click="save"',
            'fj-button extra', 'data-state="searching"', 'data-appearance="glacier"', 'Searching'] as $expected) {
            $this->assertStringContainsString($expected, $html);
        }
    }

    public function test_field_associates_and_escapes_validation_errors(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::text-field id="email" label="Email" type="email" aria-describedby="hint"
                description="Work address" :error="$message" />
            BLADE, ['message' => '<b>Invalid email</b>']);

        $this->assertStringContainsString('for="email"', $html);
        $this->assertStringContainsString('aria-describedby="hint email-description email-error"', $html);
        $this->assertStringContainsString('aria-invalid="true"', $html);
        $this->assertStringContainsString('&lt;b&gt;Invalid email&lt;/b&gt;', $html);
    }

    public function test_livewire_subject_validation_and_recovery(): void
    {
        $this->app["config"]->set("app.key", "base64:".base64_encode(random_bytes(32)));
        $this->app['view']->addLocation(__DIR__.'/../examples');

        Livewire::test(SubjectCheck::class)
            ->assertSeeHtml('data-fjord-material="glass"')
            ->assertSeeHtml('wire:model="subject"')
            ->call('check')->assertHasErrors(['subject' => 'required'])
            ->assertSeeHtml('id="subject-error"')
            ->set('subject', str_repeat('A', 61))
            ->call('check')->assertHasErrors(['subject' => 'max'])
            ->set('subject', 'Fjord update')
            ->call('check')->assertHasNoErrors()
            ->assertSee('Subject length looks good.')
            ->assertDontSeeHtml('id="subject-error"');
    }
}
