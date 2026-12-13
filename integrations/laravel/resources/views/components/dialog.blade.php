@props(['id', 'title', 'trigger', 'closeLabel' => 'Close'])
<button type="button" class="fj-button" data-fj-open="{{ $id }}">{{ $trigger }}</button>
<dialog id="{{ $id }}" aria-labelledby="{{ $id }}-title" {{ $attributes->except(['aria-labelledby', 'open'])->class('fj-modal') }}>
    <h2 id="{{ $id }}-title">{{ $title }}</h2>
    {{ $slot }}
    <button type="button" class="fj-button" data-variant="secondary" data-fj-close>{{ $closeLabel }}</button>
</dialog>
