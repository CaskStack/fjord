<?php

namespace CaskStack\Fjord\Tests;

use CaskStack\Fjord\FjordServiceProvider;
use Illuminate\Support\Facades\Blade;
use Orchestra\Testbench\TestCase;

final class NativeControlsTest extends TestCase
{
    protected function getPackageProviders($app): array
    {
        return [FjordServiceProvider::class];
    }

    public function test_tabs_pair_each_target_and_escape_plain_text(): void
    {
        $items = [
            ['label' => 'Summary', 'content' => 'Spring release'],
            ['label' => 'Audience & list', 'content' => '<Club>'],
        ];
        $html = Blade::render(<<<'BLADE'
            <x-fjord::tabs id="info" label="Campaign" :items="$items" class="report" />
            BLADE, compact('items'));
        foreach (['data-fj-tabs', 'class="fj-tabs report"', 'data-fj-tablist aria-label="Campaign"',
            'data-fj-tab="info-1">Summary', 'data-fj-tab="info-2">Audience &amp; list',
            'id="info-1" data-fj-panel>Spring release', 'id="info-2" data-fj-panel>&lt;Club&gt;'] as $text) {
            $this->assertStringContainsString($text, $html);
        }
        $this->assertStringNotContainsString('hidden', $html);
    }

    public function test_disclosure_and_dialog_forward_attributes_and_keep_button_semantics(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::disclosure id="notes" label="Delivery notes" wire:key="delivery">Local time</x-fjord::disclosure>
            <x-fjord::disclosure id="more" label="Summary" :expanded="true">Visible</x-fjord::disclosure>
            <x-fjord::dialog id="preview" title="Campaign preview" trigger="Open preview" close-label="Done"
                open aria-labelledby="other" class="wide">Spring release</x-fjord::dialog>
            BLADE);
        foreach (['wire:key="delivery"', 'data-fj-disclosure="notes"', 'id="notes" hidden', 'id="more"',
            'data-fj-open="preview"', 'aria-labelledby="preview-title"', 'id="preview-title">Campaign preview',
            'data-fj-close>Done', 'class="fj-modal wide"'] as $text) {
            $this->assertStringContainsString($text, $html);
        }
        $this->assertSame(1, substr_count($html, 'hidden'));
        $this->assertSame(4, substr_count($html, 'type="button"'));
        $this->assertStringNotContainsString(' open', $html);
        $this->assertStringNotContainsString('other', $html);
    }
}
