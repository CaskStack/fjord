<x-fjord::provider material="frosted" background="fjord" style="padding:1rem">
    <form wire:submit="check" class="fj-card" style="display:grid;gap:1rem">
        <x-fjord::date-range-picker :id="'schedule-window-'.$this->getId()" label="Campaign dates" required
            description="Both dates are included."
            :start-attributes="['wire:model' => 'start']" :end-attributes="['wire:model' => 'end']"
            :start-error="$errors->first('start')" :end-error="$errors->first('end')" />
        <x-fjord::time-picker :id="'schedule-time-'.$this->getId()" name="time" label="Local start time"
            step="900" required wire:model="time" :error="$errors->first('time')" />
        <x-fjord::button type="submit" wire:loading.attr="disabled">Check schedule</x-fjord::button>
        @if ($checked)
            <span role="status" wire:dirty.remove>Schedule is valid.</span>
        @endif
    </form>
</x-fjord::provider>
