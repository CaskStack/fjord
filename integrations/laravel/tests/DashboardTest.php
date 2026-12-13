<?php

namespace CaskStack\Fjord\Tests;

use App\Livewire\CampaignDashboard;
use CaskStack\Fjord\FjordServiceProvider;
use Illuminate\Support\Facades\Blade;
use Livewire\Livewire;
use Livewire\LivewireServiceProvider;
use Orchestra\Testbench\TestCase;

require_once __DIR__.'/../examples/CampaignDashboard.php';

final class DashboardTest extends TestCase
{
    protected function getPackageProviders($app): array
    {
        return [FjordServiceProvider::class, LivewireServiceProvider::class];
    }

    protected function setUp(): void
    {
        parent::setUp();
        $this->app['config']->set('app.key', 'base64:'.base64_encode(random_bytes(32)));
        $this->app['view']->addLocation(__DIR__.'/../examples');
    }

    public function test_dashboard_materials_do_not_reset_period_or_widget_choices(): void
    {
        Livewire::test(CampaignDashboard::class)
            ->assertSeeHtml('data-fjord-material="glass"')
            ->assertSeeHtml('data-fjord-mode="light"')
            ->assertSeeHtml('wire:model.live="material"')
            ->assertSeeHtml('wire:model.live="dark"')
            ->set('period', '30')
            ->set('showRate', false)
            ->set('material', 'frosted')
            ->set('dark', true)
            ->assertSeeHtml('data-fjord-material="frosted"')
            ->assertSeeHtml('data-fjord-mode="dark"')
            ->assertDontSeeHtml('<dt>Click rate</dt>')
            ->set('material', 'unrecognized')
            ->assertSet('material', 'glass')
            ->assertSet('period', '30')
            ->assertSet('showRate', false)
            ->assertSeeHtml('<td>4,000</td>');
    }

    public function test_metric_and_table_forward_attributes_and_escape_labels(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::metric-card label="Count" :value="123" wire:key="count" material="crystal">Last week</x-fjord::metric-card>
            <x-fjord::table :caption="'Email & SMS'" material="solid" wire:key="channels">
                <tbody><tr><td>Email</td></tr></tbody>
            </x-fjord::table>
            BLADE);

        foreach (['<dt>Count</dt>', '<dd>123</dd>', 'Last week', 'wire:key="count"', 'data-fjord-material="crystal"',
            'data-fjord-material="solid"', 'role="region"', 'tabindex="0"', 'wire:key="channels"',
            '<tbody><tr><td>Email</td></tr></tbody>', 'fj-table-scroll fj-pane'] as $attribute) {
            $this->assertStringContainsString($attribute, $html);
        }
        $this->assertSame(2, substr_count($html, 'Email &amp; SMS'));
    }

    public function test_campaign_period_updates_channel_totals_and_click_rate(): void
    {
        Livewire::test(CampaignDashboard::class)
            ->assertSeeHtml('wire:model.live="period"')
            ->assertSeeHtml('role="status"')
            ->assertSee('Last 7 days · 1,200 delivered · 120 clicks')
            ->assertSee('10%')
            ->assertSeeHtml('<th scope="row">Email</th>')
            ->set('period', '30')
            ->assertSee('Last 30 days · 5,000 delivered · 750 clicks')
            ->assertSee('15%')
            ->assertSeeHtml('<td>4,000</td>')
            ->set('period', '999')
            ->assertSet('period', '7')
            ->assertSee('Last 7 days · 1,200 delivered · 120 clicks');
    }

    public function test_widgets_can_be_hidden_independently_without_losing_the_summary(): void
    {
        Livewire::test(CampaignDashboard::class)
            ->assertSeeHtml('wire:model.live="showChannels"')
            ->assertSeeHtml('wire:model.live="showRate"')
            ->set('showChannels', false)
            ->assertDontSeeHtml('<caption>Channel breakdown</caption>')
            ->assertSee('10%')
            ->set('showRate', false)
            ->set('period', '30')
            ->assertDontSee('15%')
            ->assertSee('Last 30 days · 5,000 delivered · 750 clicks')
            ->set('showChannels', true)
            ->assertSeeHtml('<caption>Channel breakdown</caption>')
            ->assertSeeHtml('<td>550</td>');
    }
}
