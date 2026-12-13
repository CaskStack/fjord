<?php

namespace CaskStack\Fjord\Tests;

use CaskStack\Fjord\FjordServiceProvider;
use Illuminate\Support\Facades\Blade;
use Orchestra\Testbench\TestCase;

final class MaterialTest extends TestCase
{
    protected function getPackageProviders($app): array
    {
        return [FjordServiceProvider::class];
    }

    public function test_provider_scopes_material_and_preserves_overrides_and_livewire_attributes(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::provider material="glass" theme="dark" background="brand" brand-color="#21Cb9F" style="padding:2rem" class="shell">
                <x-fjord::card material="frosted">
                    <x-fjord::text-field id="subject" label="Subject" wire:model="subject" />
                    <x-fjord::button material="crystal" wire:click="save">Save draft</x-fjord::button>
                    <x-fjord::glass-switch material="solid" aria-label="Enabled" />
                    <x-fjord::menu material="elevated" id="more"><a href="/">Home</a></x-fjord::menu>
                </x-fjord::card>
            </x-fjord::provider>
            BLADE);

        foreach (['class="shell"', 'data-fjord-mode="dark"', 'data-fjord-background="brand"', '--fj-brand: #21Cb9F',
            'padding:2rem', 'wire:model="subject"', 'wire:click="save"', 'role="switch"'] as $attribute) {
            $this->assertStringContainsString($attribute, $html);
        }
        foreach (['crystal', 'glass', 'frosted', 'elevated', 'solid'] as $material) {
            $this->assertStringContainsString('data-fjord-material="'.$material.'"', $html);
        }
        $this->assertSame(5, substr_count($html, 'data-fjord-material='));
        $this->assertStringNotContainsString(' material=', $html);
    }

    public function test_materials_preserve_legacy_glass_and_explicit_html_overrides(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::card glass>
                <x-fjord::text-field id="contact" label="Email" material="frosted" type="email" />
                <x-fjord::glass-button data-fjord-material="solid">Open</x-fjord::glass-button>
            </x-fjord::card>
            BLADE);
        $this->assertStringContainsString('class="fj-card fj-glass"', $html);
        $this->assertMatchesRegularExpression('/<input [^>]*data-fjord-material="frosted"/', $html);
        $this->assertStringContainsString('data-fjord-material="solid"', $html);
        $this->assertSame(2, substr_count($html, 'data-fjord-material='));
    }

    public function test_provider_ignores_invalid_brand_colors(): void
    {
        $html = Blade::render('<x-fjord::provider :brand-color="$color">Draft</x-fjord::provider>', [
            'color' => '#123456; color:red',
        ]);
        $this->assertStringNotContainsString('--fj-brand', $html);
        $this->assertStringNotContainsString('color:red', $html);
    }
}
