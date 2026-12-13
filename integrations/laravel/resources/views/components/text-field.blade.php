@props(['id', 'label', 'description' => null, 'error' => null, 'material' => null])
@php
    $descriptions = implode(' ', array_filter([
        $attributes->get('aria-describedby'),
        filled($description) ? $id.'-description' : null,
        filled($error) ? $id.'-error' : null,
    ]));
@endphp
<div @class(['fj-field', 'fj-picker' => in_array($attributes->get('type'), ['date', 'time'], true)])>
    <label for="{{ $id }}">{{ $label }}</label>
    @if (filled($description))
        <span id="{{ $id }}-description">{{ $description }}</span>
    @endif
    <input id="{{ $id }}"
        {{ $attributes->except('aria-describedby')->class('fj-input')->merge(['data-fjord-material' => $material, 'type' => 'text']) }}
        @if ($descriptions !== '') aria-describedby="{{ $descriptions }}" @endif
        @if (filled($error) && !$attributes->has('aria-invalid')) aria-invalid="true" @endif
    >
    @if (filled($error))
        <span id="{{ $id }}-error" role="alert">{{ $error }}</span>
    @endif
</div>
