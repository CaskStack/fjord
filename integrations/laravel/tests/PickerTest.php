<?php

namespace CaskStack\Fjord\Tests;

use App\Livewire\ScheduleCheck;
use CaskStack\Fjord\FjordServiceProvider;
use Illuminate\Support\Facades\Blade;
use Livewire\Livewire;
use Livewire\LivewireServiceProvider;
use Orchestra\Testbench\TestCase;

require_once __DIR__.'/../examples/ScheduleCheck.php';

final class PickerTest extends TestCase
{
    protected function getPackageProviders($app): array
    {
        return [FjordServiceProvider::class, LivewireServiceProvider::class];
    }

    public function test_date_and_time_preserve_local_values_labels_and_native_constraints(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::date-picker id="ship" label="Ship date" name="ship" type="text"
                min="2028-01-01" max="2028-12-31" value="2028-02-29" required
                aria-describedby="terms" description="Local day" error="Invalid date" />
            <x-fjord::time-picker id="cutoff" label="Cutoff" name="cutoff" value="09:15"
                min="09:00" max="18:00" step="900" wire:model.blur="cutoff" />
            BLADE);
        foreach (['for="ship">Ship date</label>', 'name="ship"', 'type="date"', 'value="2028-02-29"',
            'min="2028-01-01"', 'max="2028-12-31"', 'required', 'aria-invalid="true"',
            'aria-describedby="terms ship-description ship-error"', 'role="alert">Invalid date',
            'for="cutoff">Cutoff</label>', 'type="time"', 'min="09:00"', 'max="18:00"',
            'value="09:15"', 'step="900"', 'wire:model.blur="cutoff"'] as $expected) {
            $this->assertStringContainsString($expected, $html);
        }
        $this->assertStringNotContainsString('type="text"', $html);
    }

    public function test_date_range_has_distinct_fields_and_combines_help_and_errors(): void
    {
        $html = Blade::render(<<<'BLADE'
            <x-fjord::date-range-picker id="period" label="Travel dates" class="compact"
                min="2028-01-01" max="2028-12-31" step="2" required
                start-name="arrival" end-name="departure" start-label="Arrival" end-label="Departure"
                description="Local dates" error="Invalid window" end-error="Too early"
                :start-attributes="['value' => '2028-02-01', 'title' => 'Bed & breakfast']"
                :end-attributes="['aria-describedby' => 'terms', 'wire:model.live' => 'departure']" />
            BLADE);
        foreach (['<legend>Travel dates</legend>', 'fj-date-range compact', 'id="period-start"', 'name="arrival"',
            'title="Bed &amp; breakfast"', 'name="departure"', 'for="period-end">Departure</label>', 'value="2028-02-01"',
            'wire:model.live="departure"', 'aria-describedby="terms period-description period-error period-end-error"',
            'id="period-error" role="alert">Invalid window', 'id="period-end-error" role="alert">Too early'] as $expected) {
            $this->assertStringContainsString($expected, $html);
        }
        foreach (['type="date"', 'min="2028-01-01"', 'max="2028-12-31"', 'step="2"', 'aria-invalid="true"', 'fj-field fj-picker'] as $twice) {
            $this->assertSame(2, substr_count($html, $twice));
        }
    }

    public function test_livewire_checks_real_local_dates_order_and_quarter_hours(): void
    {
        $this->app['config']->set('app.key', 'base64:'.base64_encode(random_bytes(32)));
        $this->app['view']->addLocation(__DIR__.'/../examples');

        Livewire::test(ScheduleCheck::class)
            ->assertSeeHtml('data-fjord-material="frosted"')
            ->assertSeeHtml('data-fjord-background="fjord"')
            ->assertSeeHtml('wire:model="start"')
            ->assertSeeHtml('wire:model="end"')
            ->call('check')->assertHasErrors(['start', 'end', 'time'])
            ->set('start', '2027-02-29')->set('end', '2028-02-28')->set('time', '24:15')
            ->call('check')->assertHasErrors(['start' => 'date_format', 'time' => 'date_format'])
            ->set('start', '2028-02-29')->set('time', '12:03')
            ->call('check')->assertHasErrors(['end' => 'after_or_equal', 'time' => 'regex'])
            ->assertSee('End date must be on or after the start date.')
            ->assertSee('Choose a time in 15-minute increments.')
            ->set('end', '2028-02-29')->set('time', '12:15')
            ->call('check')->assertHasNoErrors()->assertSee('Schedule is valid.');
    }
}
