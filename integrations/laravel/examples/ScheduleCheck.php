<?php

namespace App\Livewire;

use Livewire\Component;

class ScheduleCheck extends Component
{
    public string $start = '';
    public string $end = '';
    public string $time = '';
    public bool $checked = false;

    public function check(): void
    {
        $this->checked = false;
        $this->validate([
            'start' => ['required', 'date_format:Y-m-d'],
            'end' => ['required', 'date_format:Y-m-d', 'after_or_equal:start'],
            'time' => ['required', 'date_format:H:i', 'regex:/:(00|15|30|45)$/'],
        ], [
            'end.after_or_equal' => 'End date must be on or after the start date.',
            'time.regex' => 'Choose a time in 15-minute increments.',
        ]);
        $this->checked = true;
    }

    public function render()
    {
        return view('livewire.schedule-check');
    }
}
