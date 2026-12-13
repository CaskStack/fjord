<?php

namespace CaskStack\Fjord\Tests;

use App\Livewire\CampaignDashboard;
use CaskStack\Fjord\FjordServiceProvider;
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
