<?php

namespace App\Livewire;

use Livewire\Component;

class DraftFilters extends Component
{
    public string $query = '';
    public string $channel = '';
    public bool $starred = false;

    public function clearFilters(): void
    {
        $this->reset('query', 'channel', 'starred');
    }

    public function starredSms(): void
    {
        $this->query = '';
        $this->channel = 'SMS';
        $this->starred = true;
    }

    public function render()
    {
        $drafts = collect([
            ['title' => 'Harvest weekend', 'channel' => 'Email', 'starred' => true],
            ['title' => 'Club tasting', 'channel' => 'SMS', 'starred' => false],
            ['title' => 'Pickup reminder', 'channel' => 'SMS', 'starred' => true],
        ])->filter(fn ($draft) =>
            str_contains(strtolower($draft['title']), strtolower(trim($this->query)))
            && ($this->channel === '' || $this->channel === $draft['channel'])
            && (!$this->starred || $draft['starred'])
        );

        return view('livewire.draft-filters', compact('drafts'));
    }
}
