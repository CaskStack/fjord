<?php

namespace App\Livewire;

use Livewire\Component;

class CampaignDashboard extends Component
{
    private const REPORTS = [
        7 => [
            ['channel' => 'Email', 'delivered' => 900, 'clicks' => 72],
            ['channel' => 'SMS', 'delivered' => 300, 'clicks' => 48],
        ],
        30 => [
            ['channel' => 'Email', 'delivered' => 4000, 'clicks' => 550],
            ['channel' => 'SMS', 'delivered' => 1000, 'clicks' => 200],
        ],
    ];

    private const MATERIALS = ['crystal', 'glass', 'frosted', 'elevated', 'solid'];

    public string $material = 'glass';
    public bool $dark = false;
    public string $period = '7';
    public bool $showRate = true;
    public bool $showChannels = true;

    public function updatedMaterial(): void
    {
        if (!in_array($this->material, self::MATERIALS, true)) {
            $this->reset('material');
        }
    }

    public function updatedPeriod(): void
    {
        if (!isset(self::REPORTS[$this->period])) {
            $this->reset('period');
        }
    }

    public function render()
    {
        $rows = self::REPORTS[$this->period] ?? self::REPORTS[7];

        return view('livewire.campaign-dashboard', [
            'materials' => self::MATERIALS,
            'periods' => array_keys(self::REPORTS),
            'rows' => $rows,
            'delivered' => array_sum(array_column($rows, 'delivered')),
            'clicks' => array_sum(array_column($rows, 'clicks')),
        ]);
    }
}
