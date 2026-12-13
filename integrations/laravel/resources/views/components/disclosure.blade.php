@props(['id', 'label', 'expanded' => false, 'material' => null])
<div {{ $attributes->merge(['data-fjord-material' => $material]) }}>
    <button type="button" class="fj-button" data-variant="secondary" data-fj-disclosure="{{ $id }}">{{ $label }}</button>
    <div id="{{ $id }}" {{ $expanded ? '' : 'hidden' }}>{{ $slot }}</div>
</div>
