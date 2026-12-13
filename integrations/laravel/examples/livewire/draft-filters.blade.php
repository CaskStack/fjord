<x-fjord::provider material="glass" background="glacier" style="padding:1rem">
    <section class="fj-card" aria-label="Campaign drafts" style="display:grid;gap:1rem">
        <label>Search drafts
            <x-fjord::glass-input type="search" wire:model.live.debounce.250ms="query" />
        </label>
        <label>Channel
            <x-fjord::glass-select wire:model.live="channel">
                <option value="">All channels</option>
                <option>Email</option>
                <option>SMS</option>
            </x-fjord::glass-select>
        </label>
        <label><x-fjord::glass-switch wire:model.live="starred" /> Starred only</label>
        <x-fjord::menu :id="'draft-actions-'.$this->getId()" label="Quick filters" material="frosted">
            <button type="button" wire:click="starredSms">Starred SMS</button>
            <button type="button" wire:click="clearFilters">Clear filters</button>
        </x-fjord::menu>
        <x-fjord::glass-badge role="status">{{ $drafts->count() }} matching</x-fjord::glass-badge>
        <ul>
            @forelse ($drafts as $id => $draft)
                <li wire:key="draft-{{ $id }}">{{ $draft['title'] }}</li>
            @empty
                <li>No matching drafts</li>
            @endforelse
        </ul>
    </section>
</x-fjord::provider>
