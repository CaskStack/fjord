@props(['id', 'title', 'trigger', 'closeLabel' => 'Close', 'material' => null, 'drawer' => null])
@php
    $placement = in_array($drawer, ['end', 'bottom'], true) ? $drawer : null;
@endphp
<button type="button" class="fj-button" data-fj-open="{{ $id }}"
    @if ($material) data-fjord-material="{{ $material }}" @endif>{{ $trigger }}</button>
<dialog id="{{ $id }}" aria-labelledby="{{ $id }}-title"
    {{ $attributes->except(['aria-labelledby', 'open', 'data-placement'])
        ->class(['fj-modal fj-pane', 'fj-drawer' => $placement !== null])
        ->merge(['data-fjord-material' => $material, 'data-placement' => $placement]) }}>
    <h2 id="{{ $id }}-title">{{ $title }}</h2>
    {{ $slot }}
    <button type="button" class="fj-button" data-variant="secondary" data-fj-close>{{ $closeLabel }}</button>
</dialog>
