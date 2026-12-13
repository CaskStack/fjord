@props(['tone' => 'info', 'dismissLabel' => 'Dismiss notification', 'material' => null])
@php
    $symbols = ['info' => 'i', 'success' => '✓', 'error' => '!'];
    $tone = isset($symbols[$tone]) ? $tone : 'info';
@endphp
<div data-tone="{{ $tone }}" {{ $attributes->class('fj-liquid fj-glass-toast')->merge(['data-fjord-material' => $material]) }}>
    <span aria-hidden="true">{{ $symbols[$tone] }}</span>
    <div role="{{ $tone === 'error' ? 'alert' : 'status' }}" aria-atomic="true">{{ $slot }}</div>
    <button type="button" aria-label="{{ $dismissLabel }}" data-fj-dismiss>×</button>
</div>
