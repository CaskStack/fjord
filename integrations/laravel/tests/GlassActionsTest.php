<?php

namespace CaskStack\Fjord\Tests;

use CaskStack\Fjord\FjordServiceProvider;
use Illuminate\Support\Facades\Blade;
use Orchestra\Testbench\TestCase;

final class GlassActionsTest extends TestCase
{
    protected function getPackageProviders($app): array
    {
        return [FjordServiceProvider::class];
    }

    public function test_navigation_and_actions_forward_attributes_and_escape_labels(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::glass-dock :label="$name" class="custom">
                <a href="#drafts" aria-current="location">Drafts</a>
            </x-fjord::glass-dock>
            <x-fjord::glass-dropdown :label="$name" wire:key="actions">
                <button type="button" commandfor="review" command="show-modal">Review</button>
            </x-fjord::glass-dropdown>
            <x-fjord::glass-dialog id="review" :title="$name" close-label="Cancel">
                <button type="button" wire:click="approve">Approve</button>
            </x-fjord::glass-dialog>
            BLADE, ['name' => 'Review <June>']);

        foreach (['fj-liquid fj-glass-dock custom', 'aria-label="Review &lt;June&gt;"', 'aria-current="location"',
            'data-fj-disclosure', 'wire:key="actions"', '<summary class="fj-liquid">Review &lt;June&gt;</summary>',
            'command="show-modal"', '<dialog id="review"', 'aria-labelledby="review-title"',
            '<h2 id="review-title">Review &lt;June&gt;</h2>', 'commandfor="review" command="close"',
            'aria-label="Cancel"', 'wire:click="approve"'] as $expected) {
            $this->assertStringContainsString($expected, $html);
        }
    }

    public function test_notifications_have_polite_and_urgent_announcements(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::glass-toast tone="success">Saved</x-fjord::glass-toast>
            <x-fjord::glass-toast tone="error" dismiss-label="Dismiss error">Try again</x-fjord::glass-toast>
            <x-fjord::glass-toast tone="other">Ready</x-fjord::glass-toast>
            BLADE);
        $this->assertStringContainsString('data-tone="info"', $html);
        $this->assertStringContainsString('data-tone="success"', $html);
        $this->assertStringContainsString('role="alert" aria-atomic="true">Try again', $html);
        $this->assertStringContainsString('aria-label="Dismiss error"', $html);
        $this->assertSame(2, substr_count($html, 'role="status"'));
        $this->assertSame(3, substr_count($html, 'data-fj-dismiss'));
    }
}
