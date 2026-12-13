@props(['id', 'label', 'items', 'material' => null])
<div data-fj-tabs {{ $attributes->except(['data-fj-tabs'])->class('fj-tabs')->merge(['data-fjord-material' => $material]) }}>
    <div data-fj-tablist aria-label="{{ $label }}">
        @foreach ($items as $item)
            <button type="button" data-fj-tab="{{ $id }}-{{ $loop->iteration }}">{{ $item['label'] }}</button>
        @endforeach
    </div>
    @foreach ($items as $item)
        <section id="{{ $id }}-{{ $loop->iteration }}" data-fj-panel>{{ $item['content'] }}</section>
    @endforeach
</div>
