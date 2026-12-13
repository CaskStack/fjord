@props(['label', 'material' => null])
<label class="fj-field">
    {{ $label }}
    <x-fjord::glass-slider :material="$material" :attributes="$attributes" />
</label>
