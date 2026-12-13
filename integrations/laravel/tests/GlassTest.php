<?php

namespace CaskStack\Fjord\Tests;

use App\Livewire\DraftFilters;
use CaskStack\Fjord\FjordServiceProvider;
use Illuminate\Support\Facades\Blade;
use Livewire\Livewire;
use Livewire\LivewireServiceProvider;
use Orchestra\Testbench\TestCase;

require_once __DIR__.'/../examples/DraftFilters.php';

final class GlassTest extends TestCase
{
    protected function getPackageProviders($app): array
    {
        return [FjordServiceProvider::class, LivewireServiceProvider::class];
    }

    public function test_glass_actions_forward_classes_and_accessible_names(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::glass-button-group aria-label="Layout">
                <button type="button" aria-pressed="true">Grid</button>
                <button type="button" aria-pressed="false">List</button>
            </x-fjord::glass-button-group>
            <x-fjord::glass-button type="submit" wire:loading.attr="disabled" class="extra">Save</x-fjord::glass-button>
            <x-fjord::glass-icon-button :label="$label" wire:click="star">
                <span aria-hidden="true">★</span>
            </x-fjord::glass-icon-button>
            <x-fjord::glass-badge role="status">Saved</x-fjord::glass-badge>
            BLADE, ['label' => 'Star "June"']);

        foreach (['fj-liquid fj-liquid-group', 'role="group"', 'aria-label="Layout"', 'aria-pressed="true"',
            'type="submit"', 'wire:loading.attr="disabled"', 'class="fj-liquid extra"', 'type="button"',
            'fj-liquid fj-liquid-icon', 'aria-label="Star &quot;June&quot;"', 'wire:click="star"',
            'fj-liquid fj-liquid-badge', 'role="status"', 'Saved'] as $expected) {
            $this->assertStringContainsString($expected, $html);
        }
    }

    public function test_glass_form_controls_keep_native_semantics(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::glass-input name="subject" aria-label="Subject" />
            <x-fjord::glass-input name="q" type="search" aria-label="Search" />
            <x-fjord::glass-textarea name="notes" rows="3" aria-label="Notes" :value="$notes" />
            <x-fjord::glass-textarea name="body" wire:model="body" aria-label="Body">Draft text</x-fjord::glass-textarea>
            <x-fjord::glass-select name="channel" aria-label="Channel">
                <option value="sms">SMS</option>
            </x-fjord::glass-select>
            <x-fjord::glass-checkbox type="radio" name="save" checked aria-label="Save" />
            <x-fjord::glass-switch role="button" wire:model.live="starred" aria-label="Starred" />
            <x-fjord::glass-slider type="text" min="8" max="32" value="16" aria-label="Spacing" />
            BLADE, ['notes' => '<b>Notes</b>']);

        $this->assertSame(8, substr_count($html, 'class="fj-liquid"'));
        $this->assertSame(2, substr_count($html, 'type="checkbox"'));
        $this->assertSame(1, substr_count($html, 'role="switch"'));
        $this->assertSame(1, substr_count($html, 'type="text"'));
        $this->assertStringNotContainsString('role="button"', $html);
        $this->assertStringNotContainsString('type="radio"', $html);
        $this->assertStringContainsString('rows="3"', $html);
        $this->assertStringContainsString('>&lt;b&gt;Notes&lt;/b&gt;</textarea>', $html);
        $this->assertStringContainsString('>Draft text</textarea>', $html);
        $this->assertStringContainsString('wire:model="body"', $html);
        foreach (['type="search"', '<option value="sms">SMS</option>', 'checked', 'wire:model.live="starred"',
            'type="range"', 'min="8"', 'max="32"', 'value="16"'] as $expected) {
            $this->assertStringContainsString($expected, $html);
        }
    }

    public function test_livewire_draft_filters_combine_and_reset(): void
    {
        $this->app['config']->set('app.key', 'base64:'.base64_encode(random_bytes(32)));
        $this->app['view']->addLocation(__DIR__.'/../examples');

        Livewire::test(DraftFilters::class)
            ->assertSee('3 matching')
            ->assertSeeHtml('wire:model.live.debounce.250ms="query"')
            ->assertSeeHtml('wire:click="clearFilters"')
            ->assertSeeHtml('data-fjord-material="frosted"')
            ->assertSeeHtml('data-fj-menu="draft-actions-')
            ->assertSeeHtml('wire:click="starredSms"')
            ->set('channel', 'SMS')->assertSee('2 matching')->assertDontSee('Harvest weekend')
            ->set('starred', true)->assertSee('1 matching')->assertSee('Pickup reminder')
            ->set('query', 'CLUB')->assertSee('No matching drafts')
            ->set('starred', false)->assertSee('Club tasting')
            ->call('starredSms')->assertSet('query', '')->assertSet('channel', 'SMS')->assertSet('starred', true)
            ->assertSee('1 matching')->assertSee('Pickup reminder')->assertDontSee('Club tasting')
            ->call('clearFilters')->assertSee('3 matching')->assertSee('Harvest weekend');
    }
}
