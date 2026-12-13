<?php

namespace App\Livewire;

use Livewire\Component;

class SubjectCheck extends Component
{
    public string $subject = '';
    public bool $checked = false;

    public function check(): void
    {
        $this->checked = false;
        $this->validate(['subject' => 'required|string|max:60']);
        $this->checked = true;
    }

    public function render()
    {
        return view('livewire.subject-check');
    }
}
