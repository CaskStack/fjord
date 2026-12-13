@props(['id', 'label', 'options', 'selected' => [], 'description' => null, 'error' => null, 'material' => null])
@php
    $values = array_map('strval', array_filter((array) $selected, 'is_scalar'));
    $descriptions = implode(' ', array_filter([
        $attributes->get('aria-describedby'),
        filled($description) ? $id.'-description' : null,
        filled($error) ? $id.'-error' : null,
    ]));
@endphp
<div class="fj-field">
    <label for="{{ $id }}">{{ $label }}</label>
    @if (filled($description))
        <span id="{{ $id }}-description">{{ $description }}</span>
    @endif
    <select id="{{ $id }}" multiple
        {{ $attributes->except(['aria-describedby', 'multiple', 'value'])->class('fj-input')->merge(['data-fjord-material' => $material]) }}
        @if ($descriptions !== '') aria-describedby="{{ $descriptions }}" @endif
        @if (filled($error) && !$attributes->has('aria-invalid')) aria-invalid="true" @endif
    >
        @foreach ($options as $option)
            <option value="{{ $option['value'] }}" @disabled($option['disabled'] ?? false)
                @selected(in_array((string) $option['value'], $values, true))>{{ $option['label'] }}</option>
        @endforeach
    </select>
    @if (filled($error))
        <span id="{{ $id }}-error" role="alert">{{ $error }}</span>
    @endif
</div>
