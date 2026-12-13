@props(['state' => 'idle', 'appearance' => 'aurora', 'size' => 64, 'label' => null])
@php
    $labels = [
        'idle' => 'Ready', 'thinking' => 'Thinking', 'searching' => 'Searching',
        'composing' => 'Composing', 'listening' => 'Listening', 'speaking' => 'Speaking',
        'success' => 'Completed', 'error' => 'Something went wrong',
    ];
    $state = isset($labels[$state]) ? $state : 'idle';
@endphp
<span {{ $attributes->merge(['role' => 'status']) }}>
    <span aria-hidden="true" class="fj-orb" data-state="{{ $state }}"
        data-appearance="{{ $appearance }}" style="--fj-orb-size: {{ max(1, (int) $size) }}px">
        <span class="fj-wave"></span>
    </span>
    <span>{{ $label ?? $labels[$state] }}</span>
</span>
