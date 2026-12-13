@props(['label' => 'Navigation'])
<nav {{ $attributes->class('fj-liquid fj-glass-dock')->merge(['aria-label' => $label]) }}>
    {{ $slot }}
</nav>
