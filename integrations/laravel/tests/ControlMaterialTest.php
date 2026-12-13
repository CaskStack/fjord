<?php

namespace CaskStack\Fjord\Tests;

use CaskStack\Fjord\FjordServiceProvider;
use Illuminate\Support\Facades\Blade;
use Orchestra\Testbench\TestCase;

final class ControlMaterialTest extends TestCase
{
    protected function getPackageProviders($app): array
    {
        return [FjordServiceProvider::class];
    }

    public function test_fields_accept_floating_labels_without_losing_input_attributes(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::text-field id="title" label="Subject" floating-label wire:model="subject" material="glass" />
            <x-fjord::text-field id="seats" label="Seats" type="number" min="1" max="20" step="1" placeholder="2" floating-label />
            <x-fjord::date-picker id="when" label="When" material="crystal" floating-label />
            <x-fjord::autocomplete id="reply" label="Sender" material="solid" :options="[]" floating-label />
            BLADE);

        $this->assertSame(3, substr_count($html, 'fj-floating-label'));
        $this->assertSame(2, substr_count($html, 'placeholder=" "'));
        foreach (['placeholder="2"', 'min="1"', 'type="number"', 'max="20"', 'step="1"',
            'wire:model="subject"', 'data-fjord-material="glass"', 'data-fjord-material="crystal"',
            'data-fjord-material="solid"', 'list="reply-options"', 'fj-field fj-picker'] as $attr) {
            $this->assertStringContainsString($attr, $html);
        }
        $this->assertStringNotContainsString(' floating-label', $html);
    }

    public function test_materials_apply_to_native_groups_and_fields(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::multi-select id="channels" label="Channels" material="glass" :options="[]" />
            <x-fjord::tabs id="view" label="View" :items="[]" material="elevated" />
            <x-fjord::disclosure id="details" label="Details" material="solid">Read me</x-fjord::disclosure>
            <x-fjord::date-range-picker id="window" label="Window" material="frosted" />
            BLADE);
        foreach (['glass', 'elevated', 'solid', 'frosted'] as $material) {
            $this->assertStringContainsString('data-fjord-material="'.$material.'"', $html);
        }
        $this->assertStringNotContainsString(' material=', $html);
    }

    public function test_choices_and_slider_preserve_form_semantics_and_livewire_bindings(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::choice type="switch" label="Paused" material="crystal" wire:model.live="paused" checked />
            <x-fjord::choice type="radio" name="channel" value="email" label="Email" disabled />
            <x-fjord::choice name="archive" label="Archive" />
            <x-fjord::slider name="size" min="14" max="28" label="Font size" material="solid" value="18" />
            BLADE);
        $this->assertSame(2, substr_count($html, 'type="checkbox"'));
        foreach (['role="switch"', 'data-fjord-material="crystal"', 'wire:model.live="paused"', 'checked',
            'type="radio"', 'name="channel"', 'disabled', 'value="email"', 'type="range"', 'name="size"',
            'min="14"', 'max="28"', 'data-fjord-material="solid"', 'Font size'] as $attr) {
            $this->assertStringContainsString($attr, $html);
        }
    }

    public function test_split_button_keeps_primary_and_secondary_actions_independent(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::split-button id="formats" label="Save" menu-label="Save &amp; export"
                    type="submit" name="save" value="draft" material="glass" wire:click="save">
                <a href="/export">Export</a>
            </x-fjord::split-button>
            BLADE);
        foreach (['class="fj-split-button"', 'role="group"', 'aria-label="Save"', 'type="submit"', 'name="save"',
            'value="draft"', 'wire:click="save"', 'data-fjord-material="glass"', 'type="button"',
            'data-fj-menu="formats" hidden', 'id="formats"', 'href="/export"'] as $attr) {
            $this->assertStringContainsString($attr, $html);
        }
        $this->assertSame(1, substr_count($html, 'wire:click'));
    }
}
