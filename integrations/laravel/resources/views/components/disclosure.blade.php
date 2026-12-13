@props(['id', 'label', 'expanded' => false])
<div {{ $attributes }}>
    <button type="button" class="fj-button" data-variant="secondary" data-fj-disclosure="{{ $id }}">{{ $label }}</button>
    <div id="{{ $id }}" {{ $expanded ? '' : 'hidden' }}>{{ $slot }}</div>
</div>
