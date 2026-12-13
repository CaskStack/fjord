<?php

namespace CaskStack\Fjord\Tests;

use App\Livewire\CampaignPipeline;
use CaskStack\Fjord\FjordServiceProvider;
use Livewire\Livewire;
use Livewire\LivewireServiceProvider;
use Orchestra\Testbench\TestCase;

require_once __DIR__.'/../examples/CampaignPipeline.php';

final class PipelineTest extends TestCase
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

    public function test_campaign_moves_only_between_neighbouring_stages(): void
    {
        Livewire::test(CampaignPipeline::class)
            ->assertSeeHtml('data-fjord-material="frosted"')
            ->assertSee('Current stage · Brief')
            ->assertSeeHtml('wire:model="destination"')
            ->assertDontSeeHtml('value="Review"')
            ->call('move')->assertHasErrors(['destination' => 'required'])
            ->set('destination', 'Review')->call('move')->assertHasErrors(['destination' => 'in'])
            ->assertSee('Choose the previous or next stage.')
            ->set('destination', 'Writing')->call('move')->assertHasNoErrors()
            ->assertSee('Current stage · Writing')->assertSet('destination', '')
            ->set('destination', 'Review')->call('move')->assertHasNoErrors()
            ->set('destination', 'Writing')->call('move')->assertHasNoErrors();

        Livewire::test(CampaignPipeline::class)->assertSet('stage', 1)->assertSet('version', 3);
    }

    public function test_stale_move_refreshes_the_session_snapshot(): void
    {
        $tab = Livewire::test(CampaignPipeline::class);
        session()->put('fjord.harvest', [2, 2]);
        $tab->set('destination', 'Writing')->call('move')
            ->assertHasErrors(['destination'])->assertSee('The campaign changed.')
            ->assertSet('stage', 2)->assertSet('version', 2);
    }
}
