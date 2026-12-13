<x-fjord::provider material="frosted" background="fjord" style="padding:1rem">
    <form class="fj-card" wire:submit="move" style="display:grid;gap:1rem">
        <h2>Harvest weekend</h2>
        <ol>
            @foreach ($stages as $index => $name)
                <li @if ($stage === $index) aria-current="step" @endif>
                    {{ $name }} @if ($stage === $index) <strong>· Current</strong> @endif
                </li>
            @endforeach
        </ol>
        <label for="stage-{{ $this->getId() }}">Move to</label>
        <x-fjord::glass-select id="stage-{{ $this->getId() }}" wire:key="destination-{{ $this->getId() }}-{{ $version }}"
            name="destination" wire:model="destination" required wire:loading.attr="disabled"
            :aria-invalid="$errors->has('destination') ? 'true' : 'false'"
            :aria-describedby="$errors->has('destination') ? 'error-'.$this->getId() : null">
            <option value="" disabled>Choose a stage</option>
            @foreach ($destinations as $name)
                <option value="{{ $name }}">{{ $name }}</option>
            @endforeach
        </x-fjord::glass-select>
        @error('destination')
            <span id="error-{{ $this->getId() }}" role="alert">{{ $message }}</span>
        @enderror
        <x-fjord::glass-button type="submit" wire:loading.attr="disabled">Move campaign</x-fjord::glass-button>
        <x-fjord::glass-badge role="status">Current stage · {{ $stages[$stage] }}</x-fjord::glass-badge>
    </form>
</x-fjord::provider>
