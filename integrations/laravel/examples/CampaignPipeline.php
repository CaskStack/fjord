<?php

namespace App\Livewire;

use Illuminate\Validation\Rule;
use Livewire\Attributes\Locked;
use Livewire\Component;

class CampaignPipeline extends Component
{
    private const STAGES = ['Brief', 'Writing', 'Review'];
    private const KEY = 'fjord.harvest';

    #[Locked]
    public int $stage = 0;

    #[Locked]
    public int $version = 0;

    public string $destination = '';

    public function mount(): void
    {
        $this->readStage();
    }

    private function readStage(): void
    {
        [$this->stage, $this->version] = session(self::KEY, [0, 0]);
    }

    private function destinations(): array
    {
        return array_filter(self::STAGES, fn ($index) => abs($index - $this->stage) === 1, ARRAY_FILTER_USE_KEY);
    }

    public function move(): void
    {
        $expected = $this->version;
        $this->readStage();
        if ($expected !== $this->version) {
            $this->destination = '';
            $this->addError('destination', 'The campaign changed. Check the current stage and try again.');
            return;
        }

        $this->validate([
            'destination' => ['required', Rule::in($this->destinations())],
        ], ['destination.in' => 'Choose the previous or next stage.']);

        $this->stage = array_search($this->destination, self::STAGES, true);
        $this->version++;
        session()->put(self::KEY, [$this->stage, $this->version]);
        $this->destination = '';
    }

    public function render()
    {
        return view('livewire.campaign-pipeline', [
            'stages' => self::STAGES,
            'destinations' => $this->destinations(),
        ]);
    }
}
