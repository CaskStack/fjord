@props(['label', 'type' => 'checkbox', 'material' => null])
<label class="fj-choice">
    <input type="{{ $type === 'radio' ? 'radio' : 'checkbox' }}" @if ($type === 'switch') role="switch" @endif
        {{ $attributes->except('role')->merge(['data-fjord-material' => $material]) }}>
    {{ $label }}
</label>
