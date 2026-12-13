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

    public function test_menu_exposes_native_actions_until_mounted_and_keeps_glass_dropdown_separate(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::menu id="draft-7" :label="$name" class="custom" data-fjord-glass="clear"
                wire:key="draft-7" data-fj-menu="wrong" data-fj-disclosure="wrong">
                <a href="/drafts/7">Open</a>
                <button type="button" wire:click="copyDraft" disabled>Duplicate</button>
            </x-fjord::menu>
            <x-fjord::glass-dropdown label="Actions"><a href="/drafts">View drafts</a></x-fjord::glass-dropdown>
            BLADE, ['name' => 'Draft <7>']);
        foreach (['class="fj-glass-dropdown custom"', 'data-fjord-glass="clear"', 'wire:key="draft-7"',
            'type="button" class="fj-liquid" data-fj-menu="draft-7" hidden>Draft &lt;7&gt;',
            'id="draft-7" class="fj-liquid fj-glass-menu"', '<a href="/drafts/7">Open</a>',
            'wire:click="copyDraft" disabled', '<details data-fj-disclosure'] as $text) {
            $this->assertStringContainsString($text, $html);
        }
        $this->assertSame(1, substr_count($html, 'data-fj-menu='));
        $this->assertSame(1, substr_count($html, ' hidden'));
        $this->assertStringNotContainsString('wrong', $html);
        $this->assertStringNotContainsString('role="menu', $html);
    }

    public function test_native_drawer_uses_known_placements_and_keeps_the_dialog_controls(): void
    {
        foreach (['bottom', 'end', 'other'] as $side) {
            $html = Blade::render(<<<'BLADE'
                <x-fjord::dialog id="sheet" trigger="Review" title="Preview" :drawer="$side"
                    wire:ignore.self data-placement="wrong">Club preview</x-fjord::dialog>
                BLADE, compact('side'));
            $this->assertStringContainsString('data-fj-open="sheet"', $html);
            $this->assertStringContainsString('wire:ignore.self', $html);
            $this->assertStringContainsString('data-fj-close', $html);
            $this->assertStringNotContainsString('wrong', $html);
            if ($side === 'other') {
                $this->assertStringNotContainsString('fj-drawer', $html);
                $this->assertStringNotContainsString('data-placement=', $html);
            } else {
                $this->assertStringContainsString('fj-modal fj-pane fj-drawer', $html);
                $this->assertStringContainsString('data-placement="'.$side.'"', $html);
            }
        }
    }

    public function test_disclosure_and_dialog_forward_attributes_and_keep_button_semantics(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::disclosure id="notes" label="Delivery notes" wire:key="delivery">Local time</x-fjord::disclosure>
            <x-fjord::disclosure id="more" label="Summary" :expanded="true">Visible</x-fjord::disclosure>
            <x-fjord::dialog id="preview" title="Campaign preview" trigger="Open preview" close-label="Done"
                material="frosted" open aria-labelledby="other" class="wide">Spring release</x-fjord::dialog>
            BLADE);
        foreach (['wire:key="delivery"', 'data-fj-disclosure="notes"', 'id="notes" hidden', 'id="more"',
            'data-fj-open="preview"', 'aria-labelledby="preview-title"', 'id="preview-title">Campaign preview',
            'data-fj-close>Done', 'class="fj-modal fj-pane wide"'] as $text) {
            $this->assertStringContainsString($text, $html);
        }
        $this->assertSame(2, substr_count($html, 'data-fjord-material="frosted"'));
        $this->assertStringNotContainsString(' material=', $html);
        $this->assertSame(1, substr_count($html, 'hidden'));
        $this->assertSame(4, substr_count($html, 'type="button"'));
        $this->assertStringNotContainsString(' open', $html);
        $this->assertStringNotContainsString('other', $html);
    }
}
