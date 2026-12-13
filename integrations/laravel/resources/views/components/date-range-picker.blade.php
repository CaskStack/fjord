@props([
    'id', 'label', 'description' => null, 'error' => null,
    'material' => null, 'startName' => 'start', 'endName' => 'end',
    'startLabel' => 'Start date', 'endLabel' => 'End date',
    'startError' => null, 'endError' => null,
    'startAttributes' => [], 'endAttributes' => [],
])
@php
    $shared = ['min', 'max', 'step', 'required', 'readonly', 'disabled'];
    $input = function ($specific) use ($shared, $attributes, $description, $error, $id) {
        $extra = (new Illuminate\View\ComponentAttributeBag())->merge($specific);
        $values = array_merge($attributes->only($shared)->getAttributes(), $extra->getAttributes());
        $values['aria-describedby'] = implode(' ', array_filter([
            $values['aria-describedby'] ?? null,
            filled($description) ? $id.'-description' : null,
            filled($error) ? $id.'-error' : null,
        ]));
        if (filled($error)) {
            $values['aria-invalid'] = 'true';
        }
        return (new Illuminate\View\ComponentAttributeBag($values))->except(['id', 'label', 'name', 'error', 'type']);
    };
@endphp
<fieldset id="{{ $id }}" {{ $attributes->except($shared)->class('fj-date-range')->merge(['data-fjord-material' => $material]) }}>
    <legend>{{ $label }}</legend>
    @if (filled($description))
        <span id="{{ $id }}-description">{{ $description }}</span>
    @endif
    <div class="fj-date-pair">
        <x-fjord::date-picker :id="$id.'-start'" :name="$startName" :label="$startLabel"
            :error="$startError" :attributes="$input($startAttributes)" />
        <x-fjord::date-picker :id="$id.'-end'" :name="$endName" :label="$endLabel"
            :error="$endError" :attributes="$input($endAttributes)" />
    </div>
    @if (filled($error))
        <span id="{{ $id }}-error" role="alert">{{ $error }}</span>
    @endif
</fieldset>
