<x-fjord::provider material="glass" background="glacier" style="padding:1rem">
    <x-fjord::card>
        <form wire:submit="check" style="display:grid;gap:1rem">
            <x-fjord::text-field
                id="subject"
                label="Email subject"
                description="Up to 60 characters"
                wire:model="subject"
                :error="$errors->first('subject')"
            />
            <x-fjord::button type="submit" wire:loading.attr="disabled">Check subject</x-fjord::button>
            <x-fjord::thinking-orb wire:loading wire:target="check" state="thinking" label="Checking subject" />
            @if ($checked)
                <x-fjord::thinking-orb wire:loading.remove wire:dirty.remove state="success" label="Subject length looks good." />
            @endif
        </form>
    </x-fjord::card>
</x-fjord::provider>
