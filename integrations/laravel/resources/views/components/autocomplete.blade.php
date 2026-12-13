@props(['id', 'options', 'floatingLabel' => false])
<x-fjord::text-field :id="$id" :floating-label="$floatingLabel" type="text" :list="$id.'-options'"
    :attributes="$attributes->except(['type', 'list'])" />
<datalist id="{{ $id }}-options">
    @foreach ($options as $option)
        <option value="{{ $option['value'] }}" @disabled($option['disabled'] ?? false)>{{ $option['label'] }}</option>
    @endforeach
</datalist>
