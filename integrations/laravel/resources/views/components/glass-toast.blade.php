@props(['tone' => 'info', 'dismissLabel' => 'Dismiss notification'])
@php
    $symbols = ['info' => 'i', 'success' => '✓', 'error' => '!'];
    $tone = isset($symbols[$tone]) ? $tone : 'info';
@endphp
<div data-tone="{{ $tone }}" {{ $attributes->class('fj-liquid fj-glass-toast') }}>
    <span aria-hidden="true">{{ $symbols[$tone] }}</span>
    <div role="{{ $tone === 'error' ? 'alert' : 'status' }}" aria-atomic="true">{{ $slot }}</div>
    <button type="button" aria-label="{{ $dismissLabel }}" data-fj-dismiss>×</button>
</div>
