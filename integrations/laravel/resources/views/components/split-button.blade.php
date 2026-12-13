@props(['id', 'label', 'menuLabel' => 'More actions', 'material' => null])
<div class="fj-split-button" role="group" aria-label="{{ $label }}" @if ($material) data-fjord-material="{{ $material }}" @endif>
    <x-fjord::button :attributes="$attributes">{{ $label }}</x-fjord::button>
    <x-fjord::menu :id="$id" :label="$menuLabel">{{ $slot }}</x-fjord::menu>
</div>
